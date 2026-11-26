# SynorCloud Whisper GPU Worker (RTX 3050 / GTX 1060 6GB VRAM)

Microservicio independiente en Python (`FastAPI` + `faster-whisper`) optimizado para GPUs NVIDIA de **6 GB – 8 GB VRAM**.

## Arquitectura
```text
[Frontend Web] -> [home-server (FFmpeg -> WAV 16kHz)] -> [whisper-worker (GPU NVIDIA)]
```

## 1. Requisitos en el Workstation (RTX 3050 o GTX 1060 6GB)
- **Python 3.10 o 3.11** (recomendado)
- **Drivers NVIDIA** actualizados
- **CUDA Toolkit / cuDNN** (o instalar las librerías CUDA de NVIDIA vía `pip` dentro del entorno virtual, ver abajo)

## 2. Instalación paso a paso

```powershell
cd home-workstation\whisper
python -m venv .venv
.venv\Scripts\activate
pip install --upgrade pip
pip install -r requirements.txt
```

### Soporte CUDA en Windows (sin instalar cuDNN manual si usas pip):
Si `faster-whisper` pide `cublas64_12.dll` o `cudnn64_9.dll`, instálalos directo en el `.venv`:
```powershell
pip install nvidia-cublas-cu12 nvidia-cudnn-cu12
```

## 3. Configuración recomendada según tu GPU

Copia `.env.example` a `.env`:
```powershell
copy .env.example .env
```

- **Local (RTX 3050)**:
  - `WHISPER_MODEL=medium` (o `large-v3-turbo`)
  - `WHISPER_DEVICE=cuda`
  - `WHISPER_COMPUTE_TYPE=float16` (o `int8_float16`)
- **Workstation destino (GTX 1060 6GB VRAM)**:
  - `WHISPER_MODEL=medium` (usa ~2.2 GB VRAM con `int8_float16`, deja margen seguro en 6 GB)
  - `WHISPER_DEVICE=cuda`
  - `WHISPER_COMPUTE_TYPE=int8_float16`

## 4. Ejecutar el Worker
```powershell
python app.py
```
El worker escuchará en `http://0.0.0.0:5000`.
Puedes verificar que cargó la GPU entrando a: `http://localhost:5000/health`

## 5. Conectar con `home-server`
En `home-server/.env`:
```env
WHISPER_WORKER_URL=http://IP_DEL_WORKSTATION:5000
WHISPER_WORKER_KEY=synor_whisper_worker_2026
```
(Si ambos corren en el mismo PC para pruebas: `http://localhost:5000`).
