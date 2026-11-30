import '../../styles/main.css';
import '../../styles/animations.css';

import * as CursorGlow from '../../components/CursorGlow/CursorGlow.js';
import * as Header from '../../components/Header/Header.js';
import * as Footer from '../../components/Footer/Footer.js';
import * as Modals from '../../components/Modals/Modals.js';
import * as WhatsAppButton from '../../components/WhatsAppButton/WhatsAppButton.js';

import { setLanguage, initLanguage, getCurrentLang } from '../../utils/i18nManager.js';
import { registerLazyModalHandlers } from '../../utils/lazyModals.js';
import { getAuthToken, getCurrentUser } from '../../utils/authManager.js';
import { uploadMediaFile } from '../../utils/chunkedUpload.js';
import { markdownToCleanHtml, markdownToPlainText, exportExecutivePdf, exportCleanTranscriptDoc, exportExecutiveDoc } from '../../utils/executiveFormatter.js';

const ACTIVE_JOB_KEY = 'synor_active_transcribe_job';

let selectedFile = null;
let lastTranscriptText = '';
let activePollTimer = null;
let mediaRecorder = null;
let mediaStream = null;
let audioContext = null;
let analyser = null;
let animationFrameId = null;
let timerInterval = null;
let recordSeconds = 0;
let audioChunks = [];
let isRecording = false;

function getApiBase() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

const copy = {
  es: {
    pageTitle: 'Transcripciones de Reuniones | SynorCloud',
    back: '← Volver a Herramientas',
    eyebrow: '// Herramienta · Transcripciones de Reuniones',
    title: 'Transcripciones de Reuniones con IA',
    subtitle: 'Sube una grabación de video o audio, o graba desde tu micrófono para procesar la reunión y descargar tu archivo de transcripción.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Banner Superior Responsive (728×90 / Horizontal)',
    adLeftHint: 'Banner Izquierdo (160×600 Skyscraper)',
    adRightHint: 'Banner Derecho (300×250 / 300×600)',
    adBottomHint: 'Banner Inferior Responsive (Multiplex / Horizontal)',
    tabUpload: '1. Subir Video / Audio',
    tabMic: '2. Grabar con Micrófono',
    uploadLabel: 'Selecciona o arrastra un archivo de video o audio',
    uploadHint: 'MP4, MOV, MKV, WEBM, MP3, WAV o M4A (máx. 250 MB)',
    uploadBtn: 'Procesar y generar transcripción',
    uploadNoServer: 'El servidor de procesamiento no está disponible en este momento.',
    uploadNoFile: 'Selecciona primero un archivo de video o audio.',
    micStartBtn: 'Activar micrófono y grabar',
    micStopBtn: 'Detener y procesar',
    micIdle: 'Micrófono en espera (solo se mostrará la onda de audio al grabar)',
    micRequesting: 'Solicitando permiso de micrófono...',
    micRecording: 'Grabando audio... (la transcripción se generará al detener)',
    micDenied: 'Permiso de micrófono denegado o dispositivo no disponible.',
    stageQueued: 'En cola de procesamiento',
    stageExtracting: 'Preparando y optimizando audio...',
    stageTranscribing: 'Generando transcripción...',
    stageCompleted: '✓ Transcripción completada y lista para descargar.',
    stageFailed: 'Ocurrió un error al procesar el archivo.',
    resultReadyTitle: 'Archivo de transcripción listo',
    resultReadySubtitle: 'Procesado correctamente. Descarga tu archivo para revisarlo o darle formato ejecutivo.',
    downloadBtn: 'Descargar .TXT',
    newJobBtn: 'Nueva transcripción',
    guideTitle: '¿Cómo funciona el proceso?',
    guide1Title: '1. Captura de audio o video',
    guide1Text: 'Sube grabaciones completas o graba en vivo viendo solo la onda de audio sin distracciones en pantalla.',
    guide2Title: '2. Extracción y transcripción',
    guide2Text: 'El sistema optimiza el audio automáticamente y genera la transcripción completa con alta precisión.',
    guide3Title: '3. Listo para formato ejecutivo',
    guide3Text: 'Descarga el archivo resultante listo para revisión o generación de minutas ejecutivas y tareas.',
    sideCardTitle: '¿Necesitas actas ejecutivas automáticas con IA?',
    sideCardText: 'Conectamos tus reuniones con agentes de IA en NEXUS SYNOR para generar acuerdos y tareas al instante.',
    sideCardCta: 'Hablar con un asesor',
  },
  en: {
    pageTitle: 'Meeting Transcriptions | SynorCloud',
    back: '← Back to Tools',
    eyebrow: '// Tool · Meeting Transcriptions',
    title: 'AI Meeting Transcriptions',
    subtitle: 'Upload a video or audio recording, or record via microphone to process the meeting and download your transcript file.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Top Responsive Banner (728×90 / Leaderboard)',
    adLeftHint: 'Left Skyscraper (160×600)',
    adRightHint: 'Right Sidebar Ad (300×250 / 300×600)',
    adBottomHint: 'Bottom Responsive Banner (Multiplex / Horizontal)',
    tabUpload: '1. Upload Video / Audio',
    tabMic: '2. Record with Microphone',
    uploadLabel: 'Choose or drag a video or audio file',
    uploadHint: 'MP4, MOV, MKV, WEBM, MP3, WAV or M4A (max 250 MB)',
    uploadBtn: 'Process & generate transcript',
    uploadNoServer: 'The processing server is currently unavailable.',
    uploadNoFile: 'Please select a video or audio file first.',
    micStartBtn: 'Enable mic & record',
    micStopBtn: 'Stop & process',
    micIdle: 'Microphone ready (only the live audio waveform is shown while recording)',
    micRequesting: 'Requesting microphone permission...',
    micRecording: 'Recording audio... (transcription runs when you stop)',
    micDenied: 'Microphone permission denied or no mic available.',
    stageQueued: 'In processing queue',
    stageExtracting: 'Preparing and optimizing audio...',
    stageTranscribing: 'Generating transcript...',
    stageCompleted: '✓ Transcription completed and ready to download.',
    stageFailed: 'An error occurred while processing the file.',
    resultReadyTitle: 'Transcript file ready',
    resultReadySubtitle: 'Processed successfully. Download your file to review or apply executive formatting.',
    downloadBtn: 'Download .TXT',
    newJobBtn: 'New transcription',
    guideTitle: 'How the process works',
    guide1Title: '1. Audio or video capture',
    guide1Text: 'Upload full recordings or record live viewing only the audio waveform without on-screen distractions.',
    guide2Title: '2. Extraction & transcription',
    guide2Text: 'The system automatically optimizes the audio and generates a high-accuracy transcript.',
    guide3Title: '3. Ready for executive format',
    guide3Text: 'Download the resulting file ready for review or generating executive minutes and action items.',
    sideCardTitle: 'Need automated AI executive minutes?',
    sideCardText: 'We connect your meetings with AI agents in NEXUS SYNOR to generate action items automatically.',
    sideCardCta: 'Talk to an advisor',
  },
};

function renderPageShell() {
  return `
    <main class="relative z-10 pt-28 pb-20 lg:pt-32 lg:pb-24 tech-grid min-h-screen">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        <div class="max-w-4xl">
          <a href="./herramientas.html" data-tool-i18n="back" class="inline-flex items-center gap-2 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors mb-3">
            ← Volver a Herramientas
          </a>
          <span data-tool-i18n="eyebrow" class="block font-mono text-xs font-medium tracking-widest text-emerald-400 uppercase">// Herramienta · Transcripciones de Reuniones</span>
          <h1 data-tool-i18n="title" class="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white mt-2 tracking-tight">
            Transcripciones de Reuniones con IA
          </h1>
          <p data-tool-i18n="subtitle" class="text-slate-300/90 mt-3 text-base sm:text-lg leading-relaxed">
            Sube una grabación de video o audio, o graba desde tu micrófono para procesar la reunión y descargar tu archivo de transcripción.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          <!-- Columna Central -->
          <div class="lg:col-span-8 space-y-8">
            <section class="rounded-2xl bg-obsidian-800 border border-emerald-500/30 p-5 sm:p-7 shadow-emerald-subtle space-y-5">

              <!-- Indicador de Plan (Invitado vs Registrado) -->
              <div id="tr-plan-banner" class="p-3.5 rounded-xl bg-obsidian-900/90 border border-white/10 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2"></div>

              <!-- Selector de Modo (PRIMERO Subir archivo, DESPUÉS Micrófono) -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 p-1.5 rounded-xl bg-obsidian-900 border border-white/10">
                <button type="button" id="mode-tab-upload" class="py-2.5 px-4 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-500 text-obsidian-950 transition-all cursor-pointer" data-tool-i18n="tabUpload">
                  1. Subir Video / Audio
                </button>
                <button type="button" id="mode-tab-mic" class="py-2.5 px-4 rounded-lg text-xs sm:text-sm font-medium text-slate-300 hover:text-white transition-all cursor-pointer" data-tool-i18n="tabMic">
                  2. Grabar con Micrófono
                </button>
              </div>

              <!-- Panel 1: Subir Video / Audio -->
              <div id="panel-mode-upload" class="space-y-4">
                <label for="tr-file-input" id="tr-dropzone" class="flex flex-col items-center justify-center p-6 rounded-xl border-2 border-dashed border-emerald-500/35 bg-obsidian-900/80 hover:bg-obsidian-900 hover:border-emerald-400 transition-all cursor-pointer text-center">
                  <svg class="w-8 h-8 text-emerald-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"/>
                  </svg>
                  <span data-tool-i18n="uploadLabel" class="text-sm font-medium text-white">Selecciona o arrastra un archivo de video o audio</span>
                  <span id="tr-upload-hint" data-tool-i18n="uploadHint" class="font-mono text-[11px] text-slate-400 mt-1">MP3, WAV, M4A, OGG o WEBM</span>
                  <span id="tr-selected-file" class="hidden mt-2 font-mono text-xs text-emerald-300"></span>
                  <input id="tr-file-input" type="file" accept="audio/*,video/*" class="hidden" />
                </label>

                <!-- Aviso amigable si invitado intenta subir video -->
                <div id="tr-guest-video-notice" class="hidden p-4 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2.5">
                  <p class="text-xs text-amber-200 leading-relaxed">
                    En modo invitado solo admitimos <strong>audio directo (hasta 15 min)</strong>. Si tienes un video, puedes extraer su audio gratis o crear una cuenta gratuita para subir video directo (hasta 30 min).
                  </p>
                  <div class="flex flex-wrap gap-2">
                    <a href="./video-a-audio.html" class="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-xs transition-all">
                      Separar Audio del Video gratis →
                    </a>
                    <button type="button" onclick="openAuthModal('register')" class="px-3.5 py-2 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-white/15 text-white text-xs font-medium cursor-pointer">
                      Crear cuenta gratis
                    </button>
                  </div>
                </div>

                <!-- Aviso amigable con cross-linking cuando excede duración -->
                <div id="tr-duration-notice" class="hidden p-4 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-2.5">
                  <p id="tr-duration-notice-text" class="text-xs text-amber-200 leading-relaxed"></p>
                  <div class="flex flex-wrap gap-2">
                    <a href="./dividir-media.html" class="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-xs transition-all">
                      Córtalo gratis aquí en 2 clics →
                    </a>
                    <a href="./planes.html" class="px-3.5 py-2 rounded-lg bg-obsidian-900 hover:bg-obsidian-700 border border-white/15 text-white text-xs font-medium transition-all">
                      Transcríbelo completo (desde $10.000 COP)
                    </a>
                  </div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-3">
                  <select id="tr-upload-lang" aria-label="Idioma del video" class="px-3.5 py-2.5 rounded-xl bg-obsidian-900 border border-white/10 focus:border-emerald-400 focus:outline-none text-xs sm:text-sm text-slate-200">
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </select>
                  <button type="button" id="tr-upload-btn" class="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all shadow-emerald-subtle cursor-pointer" data-tool-i18n="uploadBtn">
                    Procesar y generar transcripción
                  </button>
                </div>
                <p id="tr-upload-status" class="hidden font-mono text-xs"></p>
              </div>

              <!-- Panel 2: Micrófono con Onda de Audio en Vivo -->
              <div id="panel-mode-mic" class="hidden space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="flex flex-wrap items-center gap-3">
                    <button type="button" id="mic-toggle-btn" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all shadow-emerald-subtle cursor-pointer">
                      <span id="mic-rec-dot" class="w-2.5 h-2.5 rounded-full bg-obsidian-950"></span>
                      <span id="mic-toggle-label">Activar micrófono y grabar</span>
                    </button>

                    <select id="mic-lang" aria-label="Idioma del micrófono" class="px-3.5 py-2.5 rounded-xl bg-obsidian-900 border border-white/10 focus:border-emerald-400 focus:outline-none text-xs sm:text-sm text-slate-200">
                      <option value="es">Español</option>
                      <option value="en">English</option>
                    </select>
                  </div>

                  <span id="mic-timer" class="font-mono text-sm font-semibold text-emerald-400">00:00</span>
                </div>

                <div class="rounded-xl bg-obsidian-900 border border-white/10 p-3 space-y-2">
                  <canvas id="mic-waveform" width="700" height="84" class="w-full h-20 rounded-lg block"></canvas>
                  <p id="mic-status" class="font-mono text-xs text-slate-400 text-center">
                    Micrófono en espera (solo se mostrará la onda de audio al grabar)
                  </p>
                </div>
              </div>

              <!-- Barra de Progreso Persistente (se conserva tras recargar la página) -->
              <div id="tr-progress-box" class="hidden p-4 rounded-xl bg-obsidian-900 border border-emerald-500/30 space-y-2.5">
                <div class="flex items-center justify-between gap-2 text-xs font-mono">
                  <span id="tr-progress-stage" class="text-emerald-300">Procesando...</span>
                  <span id="tr-progress-pct" class="text-white font-bold">0%</span>
                </div>
                <div class="w-full h-2 rounded-full bg-obsidian-950 overflow-hidden border border-white/10">
                  <div id="tr-progress-bar" class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-300" style="width: 0%"></div>
                </div>
                <p id="tr-progress-file" class="font-mono text-[11px] text-slate-400 truncate"></p>
              </div>

              <!-- Resultado: Archivo Descargable -->
              <div id="tr-result-box" class="hidden p-5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div class="space-y-1">
                  <div class="flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <h3 data-tool-i18n="resultReadyTitle" class="font-display font-bold text-base text-white">Archivo de transcripción listo</h3>
                  </div>
                  <p data-tool-i18n="resultReadySubtitle" class="text-xs text-slate-300">
                    Procesado correctamente. Descarga tu archivo para revisarlo o darle formato ejecutivo.
                  </p>
                  <p id="tr-result-filename" class="font-mono text-[11px] text-emerald-300 pt-0.5"></p>
                </div>
                <div class="flex flex-wrap gap-2 shrink-0">
                  <button type="button" id="tr-download-btn" class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all shadow-emerald-subtle cursor-pointer" data-tool-i18n="downloadBtn">
                    Descargar .TXT
                  </button>
                  <button type="button" id="tr-download-doc-btn" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-emerald-500/40 text-emerald-300 font-semibold text-xs sm:text-sm transition-all cursor-pointer">
                    📝 Word / Docs (.DOC)
                  </button>
                  <button type="button" id="tr-format-ai-btn" class="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-semibold text-xs sm:text-sm transition-all cursor-pointer">
                    ✨ Formato Empresarial (IA)
                  </button>
                  <button type="button" id="tr-new-job-btn" class="px-4 py-3 rounded-xl bg-obsidian-900 hover:bg-obsidian-700 border border-white/10 text-slate-300 text-xs font-medium cursor-pointer" data-tool-i18n="newJobBtn">
                    Nueva transcripción
                  </button>
                </div>
              </div>

              <!-- Acta Ejecutiva generada con FreeLLM -->
              <div id="tr-executive-box" class="hidden p-5 rounded-xl bg-obsidian-900 border border-emerald-500/35 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 class="font-display font-bold text-sm text-emerald-300">Acta Ejecutiva Empresarial (IA)</h4>
                    <p id="tr-executive-status" class="font-mono text-[11px] text-slate-400"></p>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <button type="button" id="tr-executive-copy-btn" class="px-3 py-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-white/15 text-xs text-slate-200 cursor-pointer">
                      Copiar
                    </button>
                    <button type="button" id="tr-executive-download-btn" class="px-3 py-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-emerald-500/35 text-emerald-300 font-semibold text-xs cursor-pointer">
                      Descargar .TXT
                    </button>
                    <button type="button" id="tr-executive-doc-btn" class="px-3 py-1.5 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-emerald-500/35 text-emerald-300 font-semibold text-xs cursor-pointer">
                      Word (.DOC)
                    </button>
                    <button type="button" id="tr-executive-pdf-btn" class="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-xs cursor-pointer">
                      Descargar PDF
                    </button>
                  </div>
                </div>
                <div id="tr-executive-text" class="max-h-96 overflow-y-auto p-4 rounded-lg bg-obsidian-950/80 border border-white/[0.06]"></div>
              </div>
            </section>

            <!-- Guía de uso -->
            <section class="rounded-2xl bg-obsidian-800/70 border border-white/10 p-6 sm:p-8 space-y-5">
              <h2 data-tool-i18n="guideTitle" class="font-display font-bold text-xl sm:text-2xl text-white"></h2>
              <div class="grid sm:grid-cols-3 gap-4">
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-tool-i18n="guide1Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-tool-i18n="guide1Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-tool-i18n="guide2Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-tool-i18n="guide2Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
                <div class="p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5">
                  <h3 data-tool-i18n="guide3Title" class="font-display font-semibold text-sm text-emerald-300"></h3>
                  <p data-tool-i18n="guide3Text" class="text-xs text-slate-400 leading-relaxed"></p>
                </div>
              </div>
            </section>
          </div>

          <!-- Columna Lateral CTA -->
          <aside class="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div class="rounded-2xl bg-gradient-to-br from-obsidian-800 to-emerald-950/30 border border-emerald-500/30 p-6 space-y-3">
              <h3 data-tool-i18n="sideCardTitle" class="font-display font-bold text-lg text-white"></h3>
              <p data-tool-i18n="sideCardText" class="text-xs sm:text-sm text-slate-300 leading-relaxed"></p>
              <button type="button" onclick="openDiagnosticModal('evaluate')" data-tool-i18n="sideCardCta" class="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all cursor-pointer">
                Hablar con un asesor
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

function applyToolTexts(lang = getCurrentLang()) {
  const t = copy[lang] || copy.es;
  document.title = t.pageTitle;

  document.querySelectorAll('[data-tool-i18n]').forEach((el) => {
    const key = el.getAttribute('data-tool-i18n');
    if (t[key] !== undefined) el.textContent = t[key];
  });

  const toggleLabel = document.getElementById('mic-toggle-label');
  if (toggleLabel) toggleLabel.textContent = isRecording ? t.micStopBtn : t.micStartBtn;

  const micStatus = document.getElementById('mic-status');
  if (micStatus && !micStatus.dataset.customStatus) {
    micStatus.textContent = isRecording ? t.micRecording : t.micIdle;
  }
}

function switchMode(mode) {
  const uploadTab = document.getElementById('mode-tab-upload');
  const micTab = document.getElementById('mode-tab-mic');
  const uploadPanel = document.getElementById('panel-mode-upload');
  const micPanel = document.getElementById('panel-mode-mic');

  if (mode === 'mic') {
    uploadPanel?.classList.add('hidden');
    micPanel?.classList.remove('hidden');
    micTab?.classList.add('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    micTab?.classList.remove('text-slate-300', 'font-medium');
    uploadTab?.classList.remove('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    uploadTab?.classList.add('text-slate-300', 'font-medium');
  } else {
    micPanel?.classList.add('hidden');
    uploadPanel?.classList.remove('hidden');
    uploadTab?.classList.add('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    uploadTab?.classList.remove('text-slate-300', 'font-medium');
    micTab?.classList.remove('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    micTab?.classList.add('text-slate-300', 'font-medium');
  }
}

function drawIdleWaveform() {
  const canvas = document.getElementById('mic-waveform');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, canvas.height / 2);
  ctx.lineTo(canvas.width, canvas.height / 2);
  ctx.stroke();
}

function startWaveformLoop() {
  const canvas = document.getElementById('mic-waveform');
  if (!canvas || !analyser) return;
  const ctx = canvas.getContext('2d');
  const bufferLength = analyser.frequencyBinCount;
  const dataArray = new Uint8Array(bufferLength);

  const renderFrame = () => {
    if (!isRecording) return;
    animationFrameId = requestAnimationFrame(renderFrame);
    analyser.getByteTimeDomainData(dataArray);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#10B981';
    ctx.beginPath();

    const sliceWidth = canvas.width / bufferLength;
    let x = 0;

    for (let i = 0; i < bufferLength; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * canvas.height) / 2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      x += sliceWidth;
    }

    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
  };

  renderFrame();
}

function saveActiveJobId(jobId) {
  try {
    if (jobId) localStorage.setItem(ACTIVE_JOB_KEY, jobId);
    else localStorage.removeItem(ACTIVE_JOB_KEY);
  } catch (e) {}
}

function getActiveJobId() {
  try {
    return localStorage.getItem(ACTIVE_JOB_KEY) || null;
  } catch (e) {
    return null;
  }
}

function setProcessingLock(locked) {
  const uploadBtn = document.getElementById('tr-upload-btn');
  const micBtn = document.getElementById('mic-toggle-btn');
  [uploadBtn, micBtn].forEach((btn) => {
    if (!btn) return;
    btn.disabled = locked;
    btn.classList.toggle('opacity-60', locked);
    btn.classList.toggle('cursor-not-allowed', locked);
  });
}

function updateProgressUI({ stage, progress, filename, queuePosition = 0 }) {
  const t = copy[getCurrentLang()] || copy.es;
  const box = document.getElementById('tr-progress-box');
  const stageEl = document.getElementById('tr-progress-stage');
  const pctEl = document.getElementById('tr-progress-pct');
  const barEl = document.getElementById('tr-progress-bar');
  const fileEl = document.getElementById('tr-progress-file');

  box?.classList.remove('hidden');
  if (pctEl) pctEl.textContent = `${progress}%`;
  if (barEl) barEl.style.width = `${progress}%`;
  if (fileEl && filename) fileEl.textContent = filename;

  if (stageEl) {
    if (stage === 'queued') {
      stageEl.textContent = queuePosition > 1 ? `${t.stageQueued} (#${queuePosition})` : t.stageQueued;
    } else if (stage === 'extracting') stageEl.textContent = t.stageExtracting;
    else if (stage === 'transcribing') stageEl.textContent = t.stageTranscribing;
    else if (stage === 'completed') stageEl.textContent = t.stageCompleted;
    else if (stage === 'failed') stageEl.textContent = t.stageFailed;
  }
}

async function pollJobUntilDone(jobId) {
  const apiBase = getApiBase();
  if (!apiBase || !jobId) return;

  if (activePollTimer) clearTimeout(activePollTimer);

  const checkStatus = async () => {
    try {
      const res = await fetch(`${apiBase}/api/transcribe/jobs/${encodeURIComponent(jobId)}`);
      if (res.status === 404) {
        saveActiveJobId(null);
        setProcessingLock(false);
        return;
      }
      const data = await res.json();

      updateProgressUI({
        stage: data.stage || data.status,
        progress: data.progress || 0,
        filename: data.filename,
        queuePosition: data.queuePosition || 0,
      });

      if (data.status === 'completed') {
        lastTranscriptText = data.text || '';
        const resultBox = document.getElementById('tr-result-box');
        const resultFilename = document.getElementById('tr-result-filename');
        if (resultFilename) {
          resultFilename.textContent = `reunion-synorcloud-${new Date().toISOString().slice(0, 10)}.txt`;
        }
        resultBox?.classList.remove('hidden');
        setProcessingLock(false);
        return;
      }

      if (data.status === 'failed') {
        const errMsg = data.errorMessage || (copy[getCurrentLang()] || copy.es).stageFailed;
        const durationNotice = document.getElementById('tr-duration-notice');
        const durationText = document.getElementById('tr-duration-notice-text');
        const isDurationOrLimit = /duración|límite|minutos|min\./i.test(errMsg);

        if (isDurationOrLimit && durationNotice && durationText) {
          durationText.textContent = `${errMsg} Puedes dividir tu archivo gratis en partes o usar un plan sin límites.`;
          durationNotice.classList.remove('hidden');
        } else {
          const uploadStatusEl = document.getElementById('tr-upload-status');
          if (uploadStatusEl) {
            uploadStatusEl.textContent = errMsg;
            uploadStatusEl.className = 'font-mono text-xs text-rose-300';
            uploadStatusEl.classList.remove('hidden');
          }
        }
        saveActiveJobId(null);
        setProcessingLock(false);
        return;
      }

      setProcessingLock(true);
      activePollTimer = setTimeout(checkStatus, 1000);
    } catch (err) {
      activePollTimer = setTimeout(checkStatus, 2500);
    }
  };

  await checkStatus();
}

async function sendMediaToServer(fileOrBlob, filename, lang, statusTargetEl) {
  const t = copy[getCurrentLang()] || copy.es;

  const setStatus = (msg, isError = false) => {
    if (!statusTargetEl) return;
    statusTargetEl.dataset.customStatus = '1';
    statusTargetEl.textContent = msg;
    statusTargetEl.className = `font-mono text-xs ${isError ? 'text-amber-300' : 'text-emerald-300'}`;
    statusTargetEl.classList.remove('hidden');
  };

  const apiBase = getApiBase();
  if (!apiBase) {
    setStatus(t.uploadNoServer, true);
    return;
  }

  document.getElementById('tr-result-box')?.classList.add('hidden');
  document.getElementById('tr-duration-notice')?.classList.add('hidden');
  setProcessingLock(true);

  try {
    const token = getAuthToken();
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    const data = await uploadMediaFile({
      apiBase,
      fileOrBlob,
      filename,
      fieldName: 'media',
      endpoint: '/api/transcribe',
      headers,
      extraFields: { language: lang || 'es' },
      onUploadProgress: (pct) => {
        updateProgressUI({
          stage: 'queued',
          progress: Math.max(1, Math.round(pct * 0.05)),
          filename,
        });
      },
    });

    if (!data?.jobId) {
      setStatus(data?.message || data?.error || 'Error', true);
      setProcessingLock(false);
      return;
    }

    saveActiveJobId(data.jobId);
    updateProgressUI({
      stage: data.status || 'queued',
      progress: data.progress || 2,
      filename,
      queuePosition: data.queuePosition || 1,
    });
    await pollJobUntilDone(data.jobId);
  } catch (err) {
    setStatus(err.message, true);
    setProcessingLock(false);
  }
}

function initTranscriber() {
  const downloadBtn = document.getElementById('tr-download-btn');
  const newJobBtn = document.getElementById('tr-new-job-btn');

  // Mode tabs (Upload first, Mic second)
  document.getElementById('mode-tab-upload')?.addEventListener('click', () => switchMode('upload'));
  document.getElementById('mode-tab-mic')?.addEventListener('click', () => switchMode('mic'));

  // 1. Upload Video / Audio
  const fileInput = document.getElementById('tr-file-input');
  const dropzone = document.getElementById('tr-dropzone');
  const selectedFileEl = document.getElementById('tr-selected-file');
  const uploadBtn = document.getElementById('tr-upload-btn');
  const uploadStatusEl = document.getElementById('tr-upload-status');
  const uploadLangSelect = document.getElementById('tr-upload-lang');

  const renderPlanBanner = () => {
    const banner = document.getElementById('tr-plan-banner');
    const hintEl = document.getElementById('tr-upload-hint');
    const user = getCurrentUser();
    const isEn = getCurrentLang() === 'en';
    if (!banner) return;

    if (user?.role === 'admin') {
      banner.innerHTML = isEn
        ? `<span><strong class="text-emerald-400">Admin Account (${user.name}):</strong> Unlimited access enabled (no duration or daily caps).</span>`
        : `<span><strong class="text-emerald-400">Cuenta Admin (${user.name}):</strong> Plan completo desbloqueado (uso ilimitado sin restricciones).</span>`;
      if (hintEl) hintEl.textContent = 'MP4, MOV, MKV, WEBM, MP3, WAV o M4A (Admin · sin límite de duración)';
    } else if (user) {
      banner.innerHTML = isEn
        ? `<span><strong class="text-emerald-400">Active Account (${user.name}):</strong> Direct audio & video uploads enabled (up to 30 min / 4 GB).</span>`
        : `<span><strong class="text-emerald-400">Cuenta Activa (${user.name}):</strong> Subida directa de audio y video habilitada (hasta 30 min / 4 GB).</span>`;
      if (hintEl) hintEl.textContent = 'MP4, MOV, MKV, WEBM, MP3, WAV o M4A (máx. 30 min / 4 GB)';
    } else {
      banner.innerHTML = isEn
        ? `<span><strong class="text-slate-200">Guest Mode:</strong> Audio only (up to 15 min). Have a video? <a href="./video-a-audio.html" class="text-emerald-400 underline">Extract audio free</a></span>
           <button type="button" onclick="openAuthModal('register')" class="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold cursor-pointer">Create free account</button>`
        : `<span><strong class="text-slate-200">Modo Invitado:</strong> Solo audio (hasta 15 min). ¿Tienes un video? <a href="./video-a-audio.html" class="text-emerald-400 underline">Separa el audio gratis</a></span>
           <button type="button" onclick="openAuthModal('register')" class="px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-semibold cursor-pointer">Crear cuenta gratis</button>`;
      if (hintEl) hintEl.textContent = 'MP3, WAV, M4A, OGG o WEBM (solo audio · máx. 15 min / 100 MB)';
    }
  };

  renderPlanBanner();
  window.addEventListener('synor:authchange', renderPlanBanner);
  window.addEventListener('synor:langchange', renderPlanBanner);

  const isVideoSelected = (file) => {
    if (!file) return false;
    if (file.type?.startsWith('video/')) return true;
    return /\.(mp4|mov|mkv|avi|flv|wmv|m4v)$/i.test(file.name || '');
  };

  const setSelectedFile = (file) => {
    const notice = document.getElementById('tr-guest-video-notice');
    if (file && !getCurrentUser() && isVideoSelected(file)) {
      selectedFile = null;
      selectedFileEl?.classList.add('hidden');
      notice?.classList.remove('hidden');
      return;
    }
    notice?.classList.add('hidden');
    selectedFile = file || null;
    if (selectedFile && selectedFileEl) {
      const sizeMb = (selectedFile.size / (1024 * 1024)).toFixed(2);
      selectedFileEl.textContent = `${selectedFile.name} (${sizeMb} MB)`;
      selectedFileEl.classList.remove('hidden');
    }
  };

  fileInput?.addEventListener('change', () => setSelectedFile(fileInput.files?.[0]));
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
    setSelectedFile(e.dataTransfer?.files?.[0]);
  });

  uploadBtn?.addEventListener('click', async () => {
    const t = copy[getCurrentLang()] || copy.es;
    if (!selectedFile) {
      uploadStatusEl.textContent = t.uploadNoFile;
      uploadStatusEl.className = 'font-mono text-xs text-amber-300';
      uploadStatusEl.classList.remove('hidden');
      return;
    }

    uploadStatusEl.classList.add('hidden');
    await sendMediaToServer(selectedFile, selectedFile.name, uploadLangSelect?.value || 'es', uploadStatusEl);
  });

  // 2. Live Mic Recording + Waveform
  drawIdleWaveform();
  const micToggleBtn = document.getElementById('mic-toggle-btn');
  const micToggleLabel = document.getElementById('mic-toggle-label');
  const micRecDot = document.getElementById('mic-rec-dot');
  const micStatus = document.getElementById('mic-status');
  const micTimer = document.getElementById('mic-timer');
  const micLangSelect = document.getElementById('mic-lang');

  const formatTime = (secs) => {
    const m = String(Math.floor(secs / 60)).padStart(2, '0');
    const s = String(secs % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const cleanupMicResources = () => {
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    if (timerInterval) clearInterval(timerInterval);
    mediaStream?.getTracks().forEach((track) => track.stop());
    audioContext?.close().catch(() => {});
    mediaStream = null;
    audioContext = null;
    analyser = null;
    drawIdleWaveform();
  };

  const getMaxMicSeconds = () => {
    const u = getCurrentUser();
    if (u?.role === 'admin') return 180 * 60;
    return u ? 30 * 60 : 15 * 60;
  };

  const stopRecordingAndProcess = () => {
    const t = copy[getCurrentLang()] || copy.es;
    if (!isRecording || !mediaRecorder) return;
    isRecording = false;
    if (micToggleLabel) micToggleLabel.textContent = t.micStartBtn;
    if (micRecDot) micRecDot.className = 'w-2.5 h-2.5 rounded-full bg-obsidian-950';
    if (micStatus) {
      micStatus.dataset.customStatus = '1';
      micStatus.textContent = t.stageExtracting;
      micStatus.className = 'font-mono text-xs text-emerald-300 text-center';
    }
    mediaRecorder.stop();
  };

  if (micTimer) {
    micTimer.textContent = `00:00 / ${formatTime(getMaxMicSeconds())}`;
  }

  micToggleBtn?.addEventListener('click', async () => {
    const t = copy[getCurrentLang()] || copy.es;

    if (isRecording && mediaRecorder) {
      stopRecordingAndProcess();
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      if (micStatus) {
        micStatus.dataset.customStatus = '1';
        micStatus.textContent = t.micDenied;
        micStatus.className = 'font-mono text-xs text-rose-300 text-center';
      }
      return;
    }

    try {
      if (micStatus) {
        micStatus.dataset.customStatus = '1';
        micStatus.textContent = t.micRequesting;
      }

      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });

      try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
        if (audioContext.state === 'suspended') {
          await audioContext.resume();
        }
        const source = audioContext.createMediaStreamSource(mediaStream);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 1024;
        source.connect(analyser);
      } catch (vizErr) {
        // La visualización de onda es opcional; no debe impedir la grabación en móviles
        analyser = null;
      }

      audioChunks = [];
      mediaRecorder = new MediaRecorder(mediaStream);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) audioChunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const mimeType = mediaRecorder?.mimeType || 'audio/webm';
        const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
        const audioBlob = new Blob(audioChunks, { type: mimeType });
        cleanupMicResources();
        if (audioBlob.size === 0) {
          if (micStatus) {
            micStatus.dataset.customStatus = '1';
            micStatus.textContent = 'No se capturó audio del micrófono. Intenta grabar al menos 1 segundo.';
            micStatus.className = 'font-mono text-xs text-rose-300 text-center';
          }
          return;
        }
        await sendMediaToServer(audioBlob, `mic-recording.${ext}`, micLangSelect?.value || 'es', micStatus);
      };

      const maxSeconds = getMaxMicSeconds();
      mediaRecorder.start(250);
      isRecording = true;
      recordSeconds = 0;
      if (micTimer) micTimer.textContent = `00:00 / ${formatTime(maxSeconds)}`;
      timerInterval = setInterval(() => {
        recordSeconds += 1;
        if (micTimer) micTimer.textContent = `${formatTime(recordSeconds)} / ${formatTime(maxSeconds)}`;
        if (recordSeconds >= maxSeconds) {
          stopRecordingAndProcess();
        }
      }, 1000);

      if (micToggleLabel) micToggleLabel.textContent = t.micStopBtn;
      if (micRecDot) micRecDot.className = 'w-2.5 h-2.5 rounded-full bg-rose-600 animate-ping';
      if (micStatus) {
        delete micStatus.dataset.customStatus;
        micStatus.textContent = t.micRecording;
        micStatus.className = 'font-mono text-xs text-emerald-300 text-center';
      }

      startWaveformLoop();
    } catch (err) {
      cleanupMicResources();
      if (micStatus) {
        micStatus.dataset.customStatus = '1';
        const detail = err?.name ? ` (${err.name}: ${err.message || ''})` : '';
        micStatus.textContent = `${t.micDenied}${detail}`;
        micStatus.className = 'font-mono text-xs text-rose-300 text-center';
      }
    }
  });

  // Download generated .TXT file
  downloadBtn?.addEventListener('click', () => {
    const text = lastTranscriptText.trim();
    if (!text) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reunion-synorcloud-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Download clean editable Word / Google Docs (.DOC)
  document.getElementById('tr-download-doc-btn')?.addEventListener('click', () => {
    const text = lastTranscriptText.trim();
    if (!text) return;
    exportCleanTranscriptDoc(text);
  });

  // Format transcript with FreeLLM into Executive Minutes
  const formatAiBtn = document.getElementById('tr-format-ai-btn');
  const execBox = document.getElementById('tr-executive-box');
  const execTextEl = document.getElementById('tr-executive-text');
  const execStatusEl = document.getElementById('tr-executive-status');
  const execCopyBtn = document.getElementById('tr-executive-copy-btn');
  const execDownloadBtn = document.getElementById('tr-executive-download-btn');
  const execDocBtn = document.getElementById('tr-executive-doc-btn');
  const execPdfBtn = document.getElementById('tr-executive-pdf-btn');
  let lastExecutiveText = '';

  formatAiBtn?.addEventListener('click', async () => {
    const text = lastTranscriptText.trim();
    const apiBase = getApiBase();
    if (!text || !apiBase) return;

    formatAiBtn.disabled = true;
    formatAiBtn.classList.add('opacity-60');
    execBox?.classList.remove('hidden');
    if (execStatusEl) execStatusEl.textContent = 'Generando acta ejecutiva con IA...';
    if (execTextEl) execTextEl.innerHTML = '';

    try {
      const res = await fetch(`${apiBase}/api/ai/format-transcript`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, language: getCurrentLang() }),
      });
      const data = await res.json();
      if (!res.ok || !data.formattedText) {
        throw new Error(data.message || data.error || 'Error al formatear');
      }
      lastExecutiveText = data.formattedText;
      if (execTextEl) execTextEl.innerHTML = markdownToCleanHtml(lastExecutiveText, { darkTheme: true });
      if (execStatusEl) {
        execStatusEl.textContent = `Listo${data.model ? ` · Modelo: ${data.model}` : ''}`;
      }
    } catch (err) {
      if (execStatusEl) execStatusEl.textContent = err.message;
    } finally {
      formatAiBtn.disabled = false;
      formatAiBtn.classList.remove('opacity-60');
    }
  });

  execCopyBtn?.addEventListener('click', async () => {
    if (!lastExecutiveText) return;
    await navigator.clipboard?.writeText(markdownToPlainText(lastExecutiveText)).catch(() => {});
    execCopyBtn.textContent = '¡Copiado!';
    setTimeout(() => {
      execCopyBtn.textContent = 'Copiar';
    }, 1800);
  });

  execDownloadBtn?.addEventListener('click', () => {
    if (!lastExecutiveText) return;
    const cleanTxt = markdownToPlainText(lastExecutiveText);
    const blob = new Blob([cleanTxt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `acta-ejecutiva-synorcloud-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  execDocBtn?.addEventListener('click', () => {
    if (!lastExecutiveText) return;
    exportExecutiveDoc(lastExecutiveText);
  });

  execPdfBtn?.addEventListener('click', () => {
    if (!lastExecutiveText) return;
    exportExecutivePdf(lastExecutiveText);
  });

  // Reset to start a new job
  newJobBtn?.addEventListener('click', () => {
    saveActiveJobId(null);
    lastTranscriptText = '';
    lastExecutiveText = '';
    selectedFile = null;
    if (fileInput) fileInput.value = '';
    selectedFileEl?.classList.add('hidden');
    document.getElementById('tr-progress-box')?.classList.add('hidden');
    document.getElementById('tr-result-box')?.classList.add('hidden');
    execBox?.classList.add('hidden');
    uploadStatusEl?.classList.add('hidden');
    setProcessingLock(false);
  });

  // Recover active or completed job after page refresh (prevents duplicate work!)
  const existingJobId = getActiveJobId();
  if (existingJobId) {
    pollJobUntilDone(existingJobId);
  }
}

function mountTranscripcionesPage() {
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
  initTranscriber();
  applyToolTexts(getCurrentLang());

  window.addEventListener('synor:langchange', (e) => {
    applyToolTexts(e.detail?.lang || getCurrentLang());
  });
}

mountTranscripcionesPage();
