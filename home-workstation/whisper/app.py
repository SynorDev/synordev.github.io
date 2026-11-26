import os
import site
import sys
import tempfile
import threading
import uuid
import wave
from pathlib import Path
import numpy as np
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from dotenv import load_dotenv


def _register_nvidia_dlls():
    """Adds pip-installed NVIDIA CUDA/cuDNN bin directories to Windows DLL search path."""
    if sys.platform != "win32":
        return
    for sp in site.getsitepackages():
        nvidia_dir = Path(sp) / "nvidia"
        if not nvidia_dir.exists():
            continue
        for bin_dir in nvidia_dir.glob("*/bin"):
            if bin_dir.is_dir():
                os.add_dll_directory(str(bin_dir))
                os.environ["PATH"] = f"{bin_dir}{os.pathsep}{os.environ.get('PATH', '')}"


_register_nvidia_dlls()
from faster_whisper import WhisperModel  # noqa: E402

load_dotenv()

PORT = int(os.getenv("PORT", "5000"))
WORKER_API_KEY = os.getenv("WORKER_API_KEY", "").strip()
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "medium")
WHISPER_DEVICE = os.getenv("WHISPER_DEVICE", "cuda")
WHISPER_COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8_float16")
WHISPER_BEAM_SIZE = int(os.getenv("WHISPER_BEAM_SIZE", "5"))

app = FastAPI(title="SynorCloud Whisper GPU Worker", version="1.1.0")

print(
    f"[Whisper Worker] Loading model='{WHISPER_MODEL}' device='{WHISPER_DEVICE}' compute_type='{WHISPER_COMPUTE_TYPE}'..."
)
model = WhisperModel(
    WHISPER_MODEL,
    device=WHISPER_DEVICE,
    compute_type=WHISPER_COMPUTE_TYPE,
)
print("[Whisper Worker] Model ready.")

# In-memory job store for real-time segment progress
jobs: dict[str, dict] = {}
jobs_lock = threading.Lock()


def load_wav_as_float32(wav_path: str):
    """Reads 16kHz mono PCM16 WAV directly via stdlib wave + numpy (bypasses PyAV)."""
    with wave.open(wav_path, "rb") as wf:
        channels = wf.getnchannels()
        sample_rate = wf.getframerate()
        sampwidth = wf.getsampwidth()
        frames = wf.readframes(wf.getnframes())

    if sampwidth != 2:
        return None

    audio = np.frombuffer(frames, dtype=np.int16).astype(np.float32) / 32768.0
    if channels > 1:
        audio = audio.reshape(-1, channels).mean(axis=1)
    if sample_rate != 16000:
        return None
    return audio


def _run_transcription_job(job_id: str, tmp_path: str, suffix: str, language: str):
    try:
        audio_input = tmp_path
        if suffix.lower() == ".wav":
            pcm = load_wav_as_float32(tmp_path)
            if pcm is not None:
                audio_input = pcm

        lang_code = (language or "es").strip()[:2]
        segments, info = model.transcribe(
            audio_input,
            language=lang_code,
            beam_size=WHISPER_BEAM_SIZE,
            vad_filter=True,
        )

        total_duration = info.duration if info.duration and info.duration > 0 else 1.0
        lines = []
        for seg in segments:
            text = seg.text.strip()
            if text:
                lines.append(text)
            pct = min(99, max(5, int((seg.end / total_duration) * 100)))
            with jobs_lock:
                if job_id in jobs:
                    jobs[job_id]["progress"] = pct

        with jobs_lock:
            if job_id in jobs:
                jobs[job_id]["status"] = "completed"
                jobs[job_id]["progress"] = 100
                jobs[job_id]["language"] = info.language
                jobs[job_id]["duration"] = round(info.duration, 2)
                jobs[job_id]["text"] = "\n".join(lines)
    except Exception as exc:
        with jobs_lock:
            if job_id in jobs:
                jobs[job_id]["status"] = "failed"
                jobs[job_id]["error"] = str(exc)
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


@app.get("/health")
def health():
    return {
        "ok": True,
        "service": "synorcloud-whisper-worker",
        "model": WHISPER_MODEL,
        "device": WHISPER_DEVICE,
        "compute_type": WHISPER_COMPUTE_TYPE,
    }


@app.post("/transcribe-async")
async def transcribe_async(
    audio: UploadFile = File(...),
    language: str = Form("es"),
    x_worker_key: str | None = Header(default=None),
):
    if WORKER_API_KEY and x_worker_key != WORKER_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid X-Worker-Key")

    suffix = os.path.splitext(audio.filename or "audio.wav")[1] or ".wav"
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
        tmp_path = tmp.name
        content = await audio.read()
        tmp.write(content)

    job_id = f"wjob-{uuid.uuid4().hex[:12]}"
    with jobs_lock:
        jobs[job_id] = {
            "id": job_id,
            "status": "transcribing",
            "progress": 5,
            "text": "",
            "error": "",
        }

    thread = threading.Thread(
        target=_run_transcription_job,
        args=(job_id, tmp_path, suffix, language),
        daemon=True,
    )
    thread.start()

    return {"ok": True, "jobId": job_id}


@app.get("/jobs/{job_id}")
def get_job(job_id: str, x_worker_key: str | None = Header(default=None)):
    if WORKER_API_KEY and x_worker_key != WORKER_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid X-Worker-Key")

    with jobs_lock:
        job = jobs.get(job_id)
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        return dict(job)


@app.post("/transcribe")
async def transcribe_sync(
    audio: UploadFile = File(...),
    language: str = Form("es"),
    x_worker_key: str | None = Header(default=None),
):
    if WORKER_API_KEY and x_worker_key != WORKER_API_KEY:
        raise HTTPException(status_code=401, detail="Invalid X-Worker-Key")

    suffix = os.path.splitext(audio.filename or "audio.wav")[1] or ".wav"
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp_path = tmp.name
            content = await audio.read()
            tmp.write(content)

        audio_input = tmp_path
        if suffix.lower() == ".wav":
            pcm = load_wav_as_float32(tmp_path)
            if pcm is not None:
                audio_input = pcm

        lang_code = (language or "es").strip()[:2]
        segments, info = model.transcribe(
            audio_input,
            language=lang_code,
            beam_size=WHISPER_BEAM_SIZE,
            vad_filter=True,
        )
        lines = [seg.text.strip() for seg in segments if seg.text.strip()]
        return {
            "ok": True,
            "language": info.language,
            "duration": round(info.duration, 2),
            "text": "\n".join(lines),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=PORT, reload=False)
