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

let selectedMedia = null;

function getApiBase() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

const copy = {
  es: {
    pageTitle: 'Dividir Video o Audio | Herramientas SynorCloud',
    back: '← Volver a Herramientas',
    eyebrow: '// Herramienta · Divisor de Video y Audio',
    title: 'Dividir Video o Audio en Partes',
    subtitle: 'Corta grabaciones largas, podcasts o clases en fragmentos exactos por duración (ej. 25 min) o en un número fijo de partes.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Banner Superior Responsive (728×90 / Horizontal)',
    adLeftHint: 'Banner Izquierdo (160×600 Skyscraper)',
    adRightHint: 'Banner Derecho (300×250 / 300×600)',
    adBottomHint: 'Banner Inferior Responsive (Multiplex / Horizontal)',
    dropLabel: 'Selecciona o arrastra un archivo de video o audio',
    dropHint: 'MP4, MOV, MKV, WEBM, MP3, WAV o M4A (máx. 4 GB)',
    modeLabel: '¿Cómo quieres dividirlo?',
    modeMinutes: 'Por duración (minutos por parte)',
    modeParts: 'Por cantidad de partes iguales',
    valueLabelMin: 'Minutos por parte',
    valueLabelParts: 'Número de partes',
    splitBtn: 'Dividir archivo ahora',
    uploading: 'Subiendo archivo al servidor...',
    splitting: 'Dividiendo archivo en partes...',
    completed: '✓ Archivo dividido correctamente',
    noFile: 'Selecciona primero un archivo de video o audio.',
    noServer: 'El servidor de procesamiento no está disponible en este momento.',
    doneTitle: 'Partes listas para descargar',
    downloadPart: 'Descargar',
    goTranscribeBtn: 'Ir a Transcribir →',
    sideCardTitle: '¿Tu audio pasa de 30 minutos?',
    sideCardText: 'Divídelo en partes de 25 minutos para transcribirlo gratis sin cuenta, o regístrate para subir hasta 50 minutos directo.',
    sideCardCta: 'Crear cuenta gratis',
    guideTitle: '¿Cuándo conviene dividir un video o audio?',
    guide1Title: '1. Enviar por WhatsApp o correo',
    guide1Text: 'Supera los límites de peso de mensajería cortando grabaciones largas en fragmentos manejables sin perder calidad.',
    guide2Title: '2. Procesar reuniones extensas',
    guide2Text: 'Divide sesiones de 1 o 2 horas en segmentos de 25 minutos para transcribirlas por partes fácilmente.',
    guide3Title: '3. Corte rápido sin pérdida',
    guide3Text: 'Mantiene el formato original del archivo para generar las partes en cuestión de segundos.',
    faqTitle: 'Preguntas frecuentes',
    faq1Q: '¿Puedo elegir el tamaño exacto de cada parte?',
    faq1A: 'Sí, puedes dividir por duración en minutos (ej. cada 10, 15 o 25 min) o en un número fijo de partes iguales.',
    faq2Q: '¿Cuánto tiempo están disponibles las partes para descargar?',
    faq2A: 'Los fragmentos permanecen listos durante 30 minutos y luego se eliminan automáticamente por privacidad.',
  },
  en: {
    pageTitle: 'Split Video or Audio | SynorCloud Tools',
    back: '← Back to Tools',
    eyebrow: '// Tool · Video & Audio Splitter',
    title: 'Split Video or Audio into Parts',
    subtitle: 'Cut long recordings, podcasts, or lectures into exact chunks by duration (e.g. 25 min) or into a fixed number of equal parts.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Top Responsive Banner (728×90 / Leaderboard)',
    adLeftHint: 'Left Skyscraper (160×600)',
    adRightHint: 'Right Sidebar Ad (300×250 / 300×600)',
    adBottomHint: 'Bottom Responsive Banner (Multiplex / Horizontal)',
    dropLabel: 'Choose or drag a video or audio file',
    dropHint: 'MP4, MOV, MKV, WEBM, MP3, WAV or M4A (max 4 GB)',
    modeLabel: 'How do you want to split it?',
    modeMinutes: 'By duration (minutes per part)',
    modeParts: 'By number of equal parts',
    valueLabelMin: 'Minutes per part',
    valueLabelParts: 'Number of parts',
    splitBtn: 'Split file now',
    uploading: 'Uploading file to server...',
    splitting: 'Splitting file into parts...',
    completed: '✓ File split successfully',
    noFile: 'Please select a video or audio file first.',
    noServer: 'The processing server is currently unavailable.',
    doneTitle: 'Parts ready to download',
    downloadPart: 'Download',
    goTranscribeBtn: 'Go to Transcriber →',
    sideCardTitle: 'Audio longer than 30 minutes?',
    sideCardText: 'Split it into 25-minute chunks to transcribe free as a guest, or sign up to upload up to 50 minutes directly.',
    sideCardCta: 'Create free account',
    guideTitle: 'When should you split a video or audio file?',
    guide1Title: '1. Share via WhatsApp or email',
    guide1Text: 'Bypass messaging size limits by cutting long recordings into manageable clips without losing quality.',
    guide2Title: '2. Process long meetings',
    guide2Text: 'Split 1–2 hour sessions into 25-minute chunks to transcribe them effortlessly step by step.',
    guide3Title: '3. Fast, lossless splitting',
    guide3Text: 'Preserves the original media format so your parts are ready to download in seconds.',
    faqTitle: 'Frequently asked questions',
    faq1Q: 'Can I choose the exact length of each part?',
    faq1A: 'Yes, you can split by duration in minutes (e.g. 10, 15, or 25 min) or into a fixed number of equal parts.',
    faq2Q: 'How long are the split parts available to download?',
    faq2A: 'Segments remain available for 30 minutes and are then automatically deleted for privacy.',
  },
};

function renderPageShell() {
  return `
    <main class="relative z-10 pt-28 pb-20 lg:pt-32 lg:pb-24 tech-grid min-h-screen">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        <div class="max-w-4xl">
          <a href="./herramientas.html" data-sp-i18n="back" class="inline-flex items-center gap-2 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors mb-3">
            ← Volver a Herramientas
          </a>
          <span data-sp-i18n="eyebrow" class="block font-mono text-xs font-medium tracking-widest text-emerald-400 uppercase">// Herramienta · Divisor de Video y Audio</span>
          <h1 data-sp-i18n="title" class="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white mt-2 tracking-tight">
            Dividir Video o Audio en Partes
          </h1>
          <p data-sp-i18n="subtitle" class="text-slate-300/90 mt-3 text-base sm:text-lg leading-relaxed">
            Corta grabaciones largas, podcasts o clases en fragmentos exactos por duración (ej. 25 min) o en un número fijo de partes.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          <!-- Centro: Divisor -->
          <div class="lg:col-span-8 space-y-6">
            <section class="rounded-2xl bg-obsidian-800 border border-emerald-500/30 p-5 sm:p-7 shadow-emerald-subtle space-y-5">
              <label for="sp-file-input" id="sp-dropzone" class="flex flex-col items-center justify-center p-7 rounded-xl border-2 border-dashed border-emerald-500/35 bg-obsidian-900/80 hover:bg-obsidian-900 hover:border-emerald-400 transition-all cursor-pointer text-center">
                <svg class="w-9 h-9 text-emerald-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"/>
                </svg>
                <span data-sp-i18n="dropLabel" class="text-sm font-medium text-white">Selecciona o arrastra un archivo de video o audio</span>
                <span data-sp-i18n="dropHint" class="font-mono text-[11px] text-slate-400 mt-1">MP4, MOV, MKV, WEBM, MP3, WAV o M4A (máx. 4 GB)</span>
                <span id="sp-selected-file" class="hidden mt-2 font-mono text-xs text-emerald-300"></span>
                <input id="sp-file-input" type="file" accept="video/*,audio/*" class="hidden" />
              </label>

              <!-- Opciones de Corte -->
              <div class="grid sm:grid-cols-2 gap-4 p-4 rounded-xl bg-obsidian-900/90 border border-white/10">
                <div>
                  <label data-sp-i18n="modeLabel" class="block text-xs font-medium text-slate-300 mb-1.5">¿Cómo quieres dividirlo?</label>
                  <select id="sp-mode" class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-800 border border-white/10 focus:border-emerald-400 focus:outline-none text-xs sm:text-sm text-white">
                    <option value="minutes" data-sp-i18n="modeMinutes">Por duración (minutos por parte)</option>
                    <option value="parts" data-sp-i18n="modeParts">Por cantidad de partes iguales</option>
                  </select>
                </div>
                <div>
                  <label id="sp-value-label" data-sp-i18n="valueLabelMin" class="block text-xs font-medium text-slate-300 mb-1.5">Minutos por parte</label>
                  <input type="number" id="sp-value" min="1" max="180" value="25"
                         class="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-800 border border-white/10 focus:border-emerald-400 focus:outline-none text-sm text-white" />
                </div>
              </div>

              <div class="flex flex-wrap items-center justify-between gap-3">
                <p id="sp-status" class="font-mono text-xs text-slate-400"></p>
                <button type="button" id="sp-split-btn" class="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all shadow-emerald-subtle cursor-pointer" data-sp-i18n="splitBtn">
                  Dividir archivo ahora
                </button>
              </div>

              <!-- Barra de Progreso -->
              <div id="sp-progress-box" class="hidden p-4 rounded-xl bg-obsidian-900 border border-emerald-500/30 space-y-2.5">
                <div class="flex items-center justify-between gap-2 text-xs font-mono">
                  <span id="sp-progress-stage" class="text-emerald-300">Subiendo archivo...</span>
                  <span id="sp-progress-pct" class="text-white font-bold">0%</span>
                </div>
                <div class="w-full h-2 rounded-full bg-obsidian-950 overflow-hidden border border-white/10">
                  <div id="sp-progress-bar" class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style="width: 0%"></div>
                </div>
              </div>

              <!-- Lista de Partes Descargables -->
              <div id="sp-result-box" class="hidden p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <h3 data-sp-i18n="doneTitle" class="font-display font-bold text-base text-white">Partes listas para descargar</h3>
                  <a href="./transcripciones.html" class="font-mono text-xs text-emerald-300 hover:text-emerald-200 underline" data-sp-i18n="goTranscribeBtn">
                    Ir a Transcribir →
                  </a>
                </div>
                <div id="sp-parts-list" class="space-y-2"></div>
              </div>
            </section>

            <!-- Guía y FAQ (Contenido de valor SEO / AdSense) -->
            <section class="rounded-2xl bg-obsidian-800/70 border border-white/10 p-6 sm:p-8 space-y-6">
              <h2 data-sp-i18n="guideTitle" class="font-display font-bold text-xl sm:text-2xl text-white"></h2>
              <div class="grid sm:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-sp-i18n="guide1Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-sp-i18n="guide1Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-sp-i18n="guide2Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-sp-i18n="guide2Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-sp-i18n="guide3Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-sp-i18n="guide3Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
              </div>
              <div class="pt-4 border-t border-white/[0.08] space-y-3">
                <h3 data-sp-i18n="faqTitle" class="font-display font-bold text-base text-white"></h3>
                <div class="grid sm:grid-cols-2 gap-4">
                  <div class="p-4 rounded-xl bg-obsidian-900/60 border border-white/[0.06] space-y-1">
                    <p data-sp-i18n="faq1Q" class="text-xs font-semibold text-white"></p>
                    <p data-sp-i18n="faq1A" class="text-xs text-slate-400 leading-relaxed"></p>
                  </div>
                  <div class="p-4 rounded-xl bg-obsidian-900/60 border border-white/[0.06] space-y-1">
                    <p data-sp-i18n="faq2Q" class="text-xs font-semibold text-white"></p>
                    <p data-sp-i18n="faq2A" class="text-xs text-slate-400 leading-relaxed"></p>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Columna Lateral CTA -->
          <aside class="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div class="rounded-2xl bg-gradient-to-br from-obsidian-800 to-emerald-950/30 border border-emerald-500/30 p-6 space-y-3">
              <h3 data-sp-i18n="sideCardTitle" class="font-display font-bold text-lg text-white"></h3>
              <p data-sp-i18n="sideCardText" class="text-xs sm:text-sm text-slate-300 leading-relaxed"></p>
              <button type="button" onclick="openAuthModal('register')" data-sp-i18n="sideCardCta" class="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all cursor-pointer">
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
  document.querySelectorAll('[data-sp-i18n]').forEach((el) => {
    const key = el.getAttribute('data-sp-i18n');
    if (t[key] !== undefined) el.textContent = t[key];
  });
}

function updateProgressBar(stageText, pct) {
  const box = document.getElementById('sp-progress-box');
  const stageEl = document.getElementById('sp-progress-stage');
  const pctEl = document.getElementById('sp-progress-pct');
  const barEl = document.getElementById('sp-progress-bar');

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

function initSplitter() {
  const fileInput = document.getElementById('sp-file-input');
  const dropzone = document.getElementById('sp-dropzone');
  const selectedFileEl = document.getElementById('sp-selected-file');
  const modeSelect = document.getElementById('sp-mode');
  const valueInput = document.getElementById('sp-value');
  const valueLabel = document.getElementById('sp-value-label');
  const splitBtn = document.getElementById('sp-split-btn');
  const statusEl = document.getElementById('sp-status');
  const resultBox = document.getElementById('sp-result-box');
  const partsListEl = document.getElementById('sp-parts-list');

  modeSelect?.addEventListener('change', () => {
    const t = copy[getCurrentLang()] || copy.es;
    if (modeSelect.value === 'parts') {
      if (valueLabel) valueLabel.textContent = t.valueLabelParts;
      if (valueInput) {
        valueInput.max = '12';
        valueInput.value = '2';
      }
    } else {
      if (valueLabel) valueLabel.textContent = t.valueLabelMin;
      if (valueInput) {
        valueInput.max = '180';
        valueInput.value = '25';
      }
    }
  });

  const setMedia = (file) => {
    selectedMedia = file || null;
    if (selectedMedia && selectedFileEl) {
      const mb = (selectedMedia.size / (1024 * 1024)).toFixed(2);
      selectedFileEl.textContent = `${selectedMedia.name} (${mb} MB)`;
      selectedFileEl.classList.remove('hidden');
    }
  };

  fileInput?.addEventListener('change', () => setMedia(fileInput.files?.[0]));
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
    setMedia(e.dataTransfer?.files?.[0]);
  });

  splitBtn?.addEventListener('click', async () => {
    const t = copy[getCurrentLang()] || copy.es;
    if (!selectedMedia) {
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

    splitBtn.disabled = true;
    splitBtn.classList.add('opacity-60');
    resultBox?.classList.add('hidden');
    statusEl.textContent = '';

    try {
      const startRes = await uploadMediaFile({
        apiBase,
        fileOrBlob: selectedMedia,
        filename: selectedMedia.name,
        fieldName: 'media',
        endpoint: '/api/split-media',
        extraFields: {
          mode: modeSelect?.value || 'minutes',
          value: valueInput?.value || '25',
        },
        onUploadProgress: (uploadPct) => {
          updateProgressBar(t.uploading, Math.round(uploadPct * 0.5));
        },
      });

      const jobId = startRes.jobId;

      while (true) {
        await new Promise((r) => setTimeout(r, 700));
        const pollRes = await fetch(`${apiBase}/api/split-media/jobs/${encodeURIComponent(jobId)}`);
        const job = await pollRes.json();

        if (!pollRes.ok || job.status === 'failed') {
          throw new Error(job.errorMessage || job.error || 'Error');
        }

        if (job.status === 'completed') {
          updateProgressBar(t.completed, 100);
          if (partsListEl) {
            partsListEl.innerHTML = job.parts
              .map((part) => {
                const mb = ((part.sizeBytes || 0) / (1024 * 1024)).toFixed(2);
                const dlUrl = `${apiBase}/api/split-media/jobs/${encodeURIComponent(jobId)}/download/${part.index}`;
                return `
                  <div class="p-3 rounded-xl bg-obsidian-900 border border-white/10 flex items-center justify-between gap-3">
                    <div class="min-w-0">
                      <p class="font-mono text-xs text-white truncate">${part.filename}</p>
                      <p class="font-mono text-[10px] text-slate-400">${mb} MB</p>
                    </div>
                    <a href="${dlUrl}" download="${part.filename}" class="shrink-0 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-xs transition-all">
                      ${t.downloadPart}
                    </a>
                  </div>
                `;
              })
              .join('');
          }
          resultBox?.classList.remove('hidden');
          break;
        }

        const mappedExt = 50 + Math.round(((job.progress || 0) * 50) / 100);
        updateProgressBar(t.splitting, Math.min(99, mappedExt));
      }
    } catch (err) {
      statusEl.textContent = err.message;
      statusEl.className = 'font-mono text-xs text-rose-300';
    } finally {
      splitBtn.disabled = false;
      splitBtn.classList.remove('opacity-60');
    }
  });
}

function mountSplitterPage() {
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
  initSplitter();
  applyTexts(getCurrentLang());

  window.addEventListener('synor:langchange', (e) => {
    applyTexts(e.detail?.lang || getCurrentLang());
  });
}

mountSplitterPage();
