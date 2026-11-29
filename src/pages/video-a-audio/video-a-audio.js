import '../../styles/main.css';
import '../../styles/animations.css';

import * as CursorGlow from '../../components/CursorGlow/CursorGlow.js';
import * as Header from '../../components/Header/Header.js';
import * as Footer from '../../components/Footer/Footer.js';
import * as Modals from '../../components/Modals/Modals.js';
import * as WhatsAppButton from '../../components/WhatsAppButton/WhatsAppButton.js';

import { setLanguage, initLanguage, getCurrentLang } from '../../utils/i18nManager.js';
import { registerLazyModalHandlers } from '../../utils/lazyModals.js';
import { uploadMediaFile } from '../../utils/chunkedUpload.js';

let selectedVideo = null;
let activeExtractJobId = null;

function getApiBase() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

const copy = {
  es: {
    pageTitle: 'Video a Audio | Herramientas SynorCloud',
    back: '← Volver a Herramientas',
    eyebrow: '// Herramienta · Video a Audio',
    title: 'Extractor de Audio desde Video',
    subtitle: 'Separa el audio de cualquier grabación de reunión (MP4, MOV, MKV, WEBM) en un archivo .MP3 liviano, listo para transcribir.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Banner Superior Responsive (728×90 / Horizontal)',
    adLeftHint: 'Banner Izquierdo (160×600 Skyscraper)',
    adRightHint: 'Banner Derecho (300×250 / 300×600)',
    adBottomHint: 'Banner Inferior Responsive (Multiplex / Horizontal)',
    dropLabel: 'Selecciona o arrastra un archivo de video',
    dropHint: 'MP4, MOV, MKV, WEBM o AVI (máx. 4 GB)',
    extractBtn: 'Extraer audio (.MP3)',
    uploading: 'Subiendo video al servidor...',
    extracting: 'Extrayendo pista de audio...',
    completed: '✓ Audio extraído correctamente',
    noFile: 'Selecciona primero un archivo de video.',
    noServer: 'El servidor de procesamiento no está disponible en este momento.',
    doneTitle: 'Audio extraído correctamente',
    doneSubtitle: 'Archivo .MP3 liviano listo. Puedes descargarlo y subirlo al Transcriptor de Reuniones.',
    downloadBtn: 'Descargar .MP3',
    goTranscribeBtn: 'Ir a Transcribir →',
    sideCardTitle: '¿Prefieres subir video directo?',
    sideCardText: 'Crea una cuenta gratuita para subir video directo al Transcriptor (hasta 50 min) sin pasos intermedios.',
    sideCardCta: 'Crear cuenta gratis',
    guideTitle: '¿Por qué separar el audio de un video?',
    guide1Title: '1. Archivos hasta 90% más livianos',
    guide1Text: 'Una grabación de reunión de 1 GB en video suele ocupar menos de 50 MB en MP3, facilitando su envío y respaldo.',
    guide2Title: '2. Ideal para transcribir o escuchar',
    guide2Text: 'Convierte clases, webinars o grabaciones de Meet/Zoom en audio limpio listo para escuchar en cualquier dispositivo.',
    guide3Title: '3. Sin consumir recursos de tu PC',
    guide3Text: 'El procesamiento se realiza de forma eficiente en nuestro servidor sin ralentizar navegadores ni equipos antiguos.',
    faqTitle: 'Preguntas frecuentes',
    faq1Q: '¿Qué formatos de video son compatibles?',
    faq1A: 'Puedes subir archivos MP4, MOV, MKV, WEBM y AVI de hasta 4 GB.',
    faq2Q: '¿Se almacena mi video después de convertirlo?',
    faq2A: 'No. El video original se elimina automáticamente al terminar la extracción y el MP3 se borra tras descargarlo.',
  },
  en: {
    pageTitle: 'Video to Audio | SynorCloud Tools',
    back: '← Back to Tools',
    eyebrow: '// Tool · Video to Audio',
    title: 'Video Audio Extractor',
    subtitle: 'Extract clean audio from any meeting recording (MP4, MOV, MKV, WEBM) into a lightweight .MP3 ready for transcription.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Top Responsive Banner (728×90 / Leaderboard)',
    adLeftHint: 'Left Skyscraper (160×600)',
    adRightHint: 'Right Sidebar Ad (300×250 / 300×600)',
    adBottomHint: 'Bottom Responsive Banner (Multiplex / Horizontal)',
    dropLabel: 'Choose or drag a video file',
    dropHint: 'MP4, MOV, MKV, WEBM or AVI (max 4 GB)',
    extractBtn: 'Extract audio (.MP3)',
    uploading: 'Uploading video to server...',
    extracting: 'Extracting audio track...',
    completed: '✓ Audio extracted successfully',
    noFile: 'Please select a video file first.',
    noServer: 'The processing server is currently unavailable.',
    doneTitle: 'Audio extracted successfully',
    doneSubtitle: 'Lightweight .MP3 ready. Download it and upload it to the Meeting Transcriber.',
    downloadBtn: 'Download .MP3',
    goTranscribeBtn: 'Go to Transcriber →',
    sideCardTitle: 'Prefer direct video upload?',
    sideCardText: 'Create a free account to upload video directly to the Transcriber (up to 50 min) with no extra steps.',
    sideCardCta: 'Create free account',
    guideTitle: 'Why extract audio from a video?',
    guide1Title: '1. Up to 90% smaller files',
    guide1Text: 'A 1 GB meeting video typically shrinks to under 50 MB in MP3, making sharing and archiving effortless.',
    guide2Title: '2. Ready for transcripts or playback',
    guide2Text: 'Turn lectures, webinars, or Meet/Zoom recordings into clean audio playable on any device.',
    guide3Title: '3. Zero strain on your device',
    guide3Text: 'Processing runs efficiently on our server without slowing down older laptops or mobile browsers.',
    faqTitle: 'Frequently asked questions',
    faq1Q: 'Which video formats are supported?',
    faq1A: 'You can upload MP4, MOV, MKV, WEBM, and AVI files up to 4 GB.',
    faq2Q: 'Is my video stored after conversion?',
    faq2A: 'No. The source video is deleted right after extraction and the MP3 is removed once downloaded.',
  },
};

function renderPageShell() {
  return `
    <main class="relative z-10 pt-28 pb-20 lg:pt-32 lg:pb-24 tech-grid min-h-screen">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        <div class="max-w-4xl">
          <a href="./herramientas.html" data-va-i18n="back" class="inline-flex items-center gap-2 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors mb-3">
            ← Volver a Herramientas
          </a>
          <span data-va-i18n="eyebrow" class="block font-mono text-xs font-medium tracking-widest text-emerald-400 uppercase">// Herramienta · Video a Audio</span>
          <h1 data-va-i18n="title" class="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white mt-2 tracking-tight">
            Extractor de Audio desde Video
          </h1>
          <p data-va-i18n="subtitle" class="text-slate-300/90 mt-3 text-base sm:text-lg leading-relaxed">
            Separa el audio de cualquier grabación de reunión (MP4, MOV, MKV, WEBM) en un archivo .MP3 liviano, listo para transcribir.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          <!-- Centro: Extractor -->
          <div class="lg:col-span-8 space-y-6">
            <section class="rounded-2xl bg-obsidian-800 border border-emerald-500/30 p-5 sm:p-7 shadow-emerald-subtle space-y-5">
              <label for="va-file-input" id="va-dropzone" class="flex flex-col items-center justify-center p-8 rounded-xl border-2 border-dashed border-emerald-500/35 bg-obsidian-900/80 hover:bg-obsidian-900 hover:border-emerald-400 transition-all cursor-pointer text-center">
                <svg class="w-9 h-9 text-emerald-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                </svg>
                <span data-va-i18n="dropLabel" class="text-sm font-medium text-white">Selecciona o arrastra un archivo de video</span>
                <span data-va-i18n="dropHint" class="font-mono text-[11px] text-slate-400 mt-1">MP4, MOV, MKV, WEBM o AVI (máx. 4 GB)</span>
                <span id="va-selected-file" class="hidden mt-2 font-mono text-xs text-emerald-300"></span>
                <input id="va-file-input" type="file" accept="video/*" class="hidden" />
              </label>

              <div class="flex flex-wrap items-center justify-between gap-3">
                <p id="va-status" class="font-mono text-xs text-slate-400"></p>
                <button type="button" id="va-extract-btn" class="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all shadow-emerald-subtle cursor-pointer" data-va-i18n="extractBtn">
                  Extraer audio (.MP3)
                </button>
              </div>

              <!-- Barra de Progreso (Subida + Extracción) -->
              <div id="va-progress-box" class="hidden p-4 rounded-xl bg-obsidian-900 border border-emerald-500/30 space-y-2.5">
                <div class="flex items-center justify-between gap-2 text-xs font-mono">
                  <span id="va-progress-stage" class="text-emerald-300">Subiendo video...</span>
                  <span id="va-progress-pct" class="text-white font-bold">0%</span>
                </div>
                <div class="w-full h-2 rounded-full bg-obsidian-950 overflow-hidden border border-white/10">
                  <div id="va-progress-bar" class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style="width: 0%"></div>
                </div>
              </div>

              <!-- Resultado descargable -->
              <div id="va-result-box" class="hidden p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div class="space-y-1">
                  <h3 data-va-i18n="doneTitle" class="font-display font-bold text-base text-white">Audio extraído correctamente</h3>
                  <p data-va-i18n="doneSubtitle" class="text-xs text-slate-300"></p>
                  <p id="va-result-name" class="font-mono text-[11px] text-emerald-300"></p>
                </div>
                <div class="flex flex-wrap gap-2 shrink-0">
                  <a id="va-download-link" href="#" download="audio.mp3" class="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all" data-va-i18n="downloadBtn">
                    Descargar .MP3
                  </a>
                  <a href="./transcripciones.html" class="px-4 py-2.5 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-white/10 text-emerald-300 text-xs sm:text-sm font-medium transition-all" data-va-i18n="goTranscribeBtn">
                    Ir a Transcribir →
                  </a>
                </div>
              </div>
            </section>

            <!-- Guía y FAQ (Contenido de valor SEO / AdSense) -->
            <section class="rounded-2xl bg-obsidian-800/70 border border-white/10 p-6 sm:p-8 space-y-6">
              <h2 data-va-i18n="guideTitle" class="font-display font-bold text-xl sm:text-2xl text-white"></h2>
              <div class="grid sm:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-va-i18n="guide1Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-va-i18n="guide1Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-va-i18n="guide2Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-va-i18n="guide2Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-va-i18n="guide3Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-va-i18n="guide3Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
              </div>
              <div class="pt-4 border-t border-white/[0.08] space-y-3">
                <h3 data-va-i18n="faqTitle" class="font-display font-bold text-base text-white"></h3>
                <div class="grid sm:grid-cols-2 gap-4">
                  <div class="p-4 rounded-xl bg-obsidian-900/60 border border-white/[0.06] space-y-1">
                    <p data-va-i18n="faq1Q" class="text-xs font-semibold text-white"></p>
                    <p data-va-i18n="faq1A" class="text-xs text-slate-400 leading-relaxed"></p>
                  </div>
                  <div class="p-4 rounded-xl bg-obsidian-900/60 border border-white/[0.06] space-y-1">
                    <p data-va-i18n="faq2Q" class="text-xs font-semibold text-white"></p>
                    <p data-va-i18n="faq2A" class="text-xs text-slate-400 leading-relaxed"></p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Columna Lateral CTA -->
          <aside class="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div class="rounded-2xl bg-gradient-to-br from-obsidian-800 to-emerald-950/30 border border-emerald-500/30 p-6 space-y-3">
              <h3 data-va-i18n="sideCardTitle" class="font-display font-bold text-lg text-white"></h3>
              <p data-va-i18n="sideCardText" class="text-xs sm:text-sm text-slate-300 leading-relaxed"></p>
              <button type="button" onclick="openAuthModal('register')" data-va-i18n="sideCardCta" class="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all cursor-pointer">
                Crear cuenta gratis
              </button>
              <p class="text-[11px] font-mono text-slate-400 pt-1 text-center">
                Soporte: <a href="mailto:info@synorcloud.online" class="text-emerald-400 hover:text-emerald-300 underline">info@synorcloud.online</a>
              </p>
            </div>
          </aside>

        </div>

      </div>
    </main>
  `;
}

function applyTexts(lang = getCurrentLang()) {
  const t = copy[lang] || copy.es;
  document.title = t.pageTitle;
  document.querySelectorAll('[data-va-i18n]').forEach((el) => {
    const key = el.getAttribute('data-va-i18n');
    if (t[key] !== undefined) el.textContent = t[key];
  });
}

function updateProgressBar(stageText, pct) {
  const box = document.getElementById('va-progress-box');
  const stageEl = document.getElementById('va-progress-stage');
  const pctEl = document.getElementById('va-progress-pct');
  const barEl = document.getElementById('va-progress-bar');

  box?.classList.remove('hidden');
  if (stageEl) stageEl.textContent = stageText;
  if (pctEl) pctEl.textContent = `${pct}%`;
  if (barEl) barEl.style.width = `${pct}%`;
}

function uploadWithProgress(url, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && typeof onProgress === 'function') {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = () => {
      try {
        const json = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) resolve(json);
        else reject(new Error(json.message || json.error || `HTTP ${xhr.status}`));
      } catch {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.send(formData);
  });
}

function initExtractor() {
  const fileInput = document.getElementById('va-file-input');
  const dropzone = document.getElementById('va-dropzone');
  const selectedFileEl = document.getElementById('va-selected-file');
  const extractBtn = document.getElementById('va-extract-btn');
  const statusEl = document.getElementById('va-status');
  const resultBox = document.getElementById('va-result-box');
  const resultName = document.getElementById('va-result-name');
  const downloadLink = document.getElementById('va-download-link');

  const setVideo = (file) => {
    selectedVideo = file || null;
    if (selectedVideo && selectedFileEl) {
      const mb = (selectedVideo.size / (1024 * 1024)).toFixed(2);
      selectedFileEl.textContent = `${selectedVideo.name} (${mb} MB)`;
      selectedFileEl.classList.remove('hidden');
    }
  };

  fileInput?.addEventListener('change', () => setVideo(fileInput.files?.[0]));
  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('border-emerald-400', 'bg-emerald-950/20');
  });
  dropzone?.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-emerald-400', 'bg-emerald-950/20');
  });
  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('border-emerald-400', 'bg-emerald-950/20');
    setVideo(e.dataTransfer?.files?.[0]);
  });

  extractBtn?.addEventListener('click', async () => {
    const t = copy[getCurrentLang()] || copy.es;
    if (!selectedVideo) {
      statusEl.textContent = t.noFile;
      statusEl.className = 'font-mono text-xs text-amber-300';
      return;
    }

    const apiBase = getApiBase();
    if (!apiBase) {
      statusEl.textContent = t.noServer;
      statusEl.className = 'font-mono text-xs text-amber-300';
      return;
    }

    extractBtn.disabled = true;
    extractBtn.classList.add('opacity-60');
    resultBox?.classList.add('hidden');
    statusEl.textContent = '';

    try {
      // 1. Subida con progreso real (0% - 50%, por fragmentos si supera 40 MB)
      const startRes = await uploadMediaFile({
        apiBase,
        fileOrBlob: selectedVideo,
        filename: selectedVideo.name,
        fieldName: 'video',
        endpoint: '/api/extract-audio',
        onUploadProgress: (uploadPct) => {
          const mapped = Math.round(uploadPct * 0.5);
          updateProgressBar(t.uploading, mapped);
        },
      });

      activeExtractJobId = startRes.jobId;

      // 2. Extracción con progreso real de FFmpeg (50% - 100%)
      while (true) {
        await new Promise((r) => setTimeout(r, 700));
        const pollRes = await fetch(`${apiBase}/api/extract-audio/jobs/${encodeURIComponent(activeExtractJobId)}`);
        const job = await pollRes.json();

        if (!pollRes.ok || job.status === 'failed') {
          throw new Error(job.errorMessage || job.error || 'Error');
        }

        if (job.status === 'completed') {
          updateProgressBar(t.completed, 100);
          if (downloadLink) {
            downloadLink.href = `${apiBase}/api/extract-audio/jobs/${encodeURIComponent(activeExtractJobId)}/download`;
            downloadLink.download = job.filename || 'audio.mp3';
          }
          if (resultName) {
            const mb = ((job.sizeBytes || 0) / (1024 * 1024)).toFixed(2);
            resultName.textContent = `${job.filename} (${mb} MB)`;
          }
          resultBox?.classList.remove('hidden');
          break;
        }

        const mappedExt = 50 + Math.round(((job.progress || 0) * 50) / 100);
        updateProgressBar(t.extracting, Math.min(99, mappedExt));
      }
    } catch (err) {
      statusEl.textContent = err.message;
      statusEl.className = 'font-mono text-xs text-rose-300';
    } finally {
      extractBtn.disabled = false;
      extractBtn.classList.remove('opacity-60');
    }
  });
}

function mountVideoToAudioPage() {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  appRoot.innerHTML = [
    CursorGlow.render(),
    Header.render(),
    renderPageShell(),
    Footer.render(),
    Modals.render(),
    WhatsAppButton.render(),
  ].join('\n');

  CursorGlow.init();
  Header.init();
  Modals.init();

  Object.assign(window, {
    setLanguage,
    openProductModal: Modals.openProductModal,
    closeProductModal: Modals.closeProductModal,
    openDiagnosticModal: Modals.openDiagnosticModal,
    closeDiagnosticModal: Modals.closeDiagnosticModal,
    openLegalModal: Modals.openLegalModal,
    closeLegalModal: Modals.closeLegalModal,
    openNewsModal: Modals.openNewsModal,
    closeNewsModal: Modals.closeNewsModal,
  });

  registerLazyModalHandlers();
  initLanguage();
  initExtractor();
  applyTexts(getCurrentLang());

  window.addEventListener('synor:langchange', (e) => {
    applyTexts(e.detail?.lang || getCurrentLang());
  });
}

mountVideoToAudioPage();
