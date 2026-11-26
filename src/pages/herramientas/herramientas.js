import '../../styles/main.css';
import '../../styles/animations.css';
import './herramientas.css';

import * as CursorGlow from '../../components/CursorGlow/CursorGlow.js';
import * as Header from '../../components/Header/Header.js';
import * as Footer from '../../components/Footer/Footer.js';
import * as Modals from '../../components/Modals/Modals.js';
import * as WhatsAppButton from '../../components/WhatsAppButton/WhatsAppButton.js';

import { setLanguage, initLanguage, getCurrentLang } from '../../utils/i18nManager.js';
import { registerLazyModalHandlers } from '../../utils/lazyModals.js';

const copy = {
  es: {
    pageTitle: 'Herramientas | SynorCloud',
    back: '← Volver al inicio',
    eyebrow: '// Centro de Herramientas · SynorCloud',
    title: 'Herramientas Inteligentes',
    subtitle: 'Selecciona la herramienta que deseas utilizar. Estamos construyendo un ecosistema modular de utilidades prácticas para tu operación diaria.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Banner Superior Responsive (728×90 / Horizontal)',
    adLeftHint: 'Banner Izquierdo (160×600 Skyscraper)',
    adRightHint: 'Banner Derecho (300×250 / 300×600)',
    adBottomHint: 'Banner Inferior Responsive (Multiplex / Horizontal)',
    t1Badge: 'DISPONIBLE',
    t1Tag: 'IA · AUDIO & VIDEO',
    t1Title: 'Transcripciones de Reuniones',
    t1Desc: 'Sube grabaciones de video o audio, o graba en vivo con onda de audio para generar transcripciones descargables listas para formato ejecutivo.',
    t1Cta: 'Abrir herramienta →',
    t2Badge: 'DISPONIBLE',
    t2Tag: 'UTILIDAD · VIDEO A MP3',
    t2Title: 'Video a Audio',
    t2Desc: 'Separa la pista de audio de cualquier grabación de reunión (MP4, MOV, MKV) en un archivo .MP3 liviano, listo para transcribir.',
    t2Cta: 'Abrir herramienta →',
    t3Badge: 'DISPONIBLE',
    t3Tag: 'UTILIDAD · CORTAR & DIVIDIR',
    t3Title: 'Dividir Video o Audio',
    t3Desc: 'Corta archivos largos en partes de 10, 15, 25 o 30 minutos (o por cantidad de partes) en segundos para procesarlos fácilmente.',
    t3Cta: 'Abrir herramienta →',
    soonBadge: 'EN DESARROLLO',
    soonTag: 'PRÓXIMAMENTE',
    soonTitle: 'Próximamente más herramientas',
    soonDesc: 'Estamos preparando nuevas utilidades con IA: resúmenes ejecutivos automáticos, actas de seguimiento y conectores rápidos para tu equipo.',
    soonCta: 'Sugerir una herramienta',
  },
  en: {
    pageTitle: 'Tools | SynorCloud',
    back: '← Back to home',
    eyebrow: '// Tools Hub · SynorCloud',
    title: 'Smart Tools',
    subtitle: 'Select the tool you want to use. We are building a modular suite of practical utilities for your daily operations.',
    adLabel: 'GOOGLE ADSENSE',
    adTopHint: 'Top Responsive Banner (728×90 / Leaderboard)',
    adLeftHint: 'Left Skyscraper (160×600)',
    adRightHint: 'Right Sidebar Ad (300×250 / 300×600)',
    adBottomHint: 'Bottom Responsive Banner (Multiplex / Horizontal)',
    t1Badge: 'AVAILABLE',
    t1Tag: 'AI · AUDIO & VIDEO',
    t1Title: 'Meeting Transcriptions',
    t1Desc: 'Upload video or audio recordings, or record live with an audio waveform to generate downloadable transcripts ready for executive formatting.',
    t1Cta: 'Open tool →',
    t2Badge: 'AVAILABLE',
    t2Tag: 'UTILITY · VIDEO TO MP3',
    t2Title: 'Video to Audio',
    t2Desc: 'Extract the audio track from any meeting recording (MP4, MOV, MKV) into a lightweight .MP3 file ready for transcription.',
    t2Cta: 'Open tool →',
    t3Badge: 'AVAILABLE',
    t3Tag: 'UTILITY · SPLIT MEDIA',
    t3Title: 'Split Video or Audio',
    t3Desc: 'Cut long recordings into 10, 15, 25, or 30-minute chunks (or equal parts) in seconds for effortless processing.',
    t3Cta: 'Open tool →',
    soonBadge: 'IN DEVELOPMENT',
    soonTag: 'COMING SOON',
    soonTitle: 'More tools coming soon',
    soonDesc: 'We are building new AI-powered utilities: automated executive summaries, follow-up minutes, and quick connectors for your team.',
    soonCta: 'Suggest a tool',
  },
};

function renderPageShell() {
  return `
    <main class="relative z-10 pt-24 pb-20 lg:pt-28 lg:pb-24 tech-grid min-h-screen">
      <div class="max-w-[1540px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">

        <!-- Banner Superior Google AdSense -->
        <div id="adsense-hub-top" class="w-full min-h-[92px] rounded-2xl bg-obsidian-850/90 border border-dashed border-white/15 flex flex-col items-center justify-center p-4 text-center">
          <span class="font-mono text-[10px] text-emerald-400/80 uppercase tracking-widest" data-hub-i18n="adLabel">GOOGLE ADSENSE</span>
          <span class="text-xs text-slate-400 mt-1" data-hub-i18n="adTopHint">Banner Superior Responsive (728×90 / Horizontal)</span>
        </div>

        <div class="max-w-3xl">
          <a href="./index.html" data-hub-i18n="back" class="inline-flex items-center gap-2 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors mb-3">
            ← Volver al inicio
          </a>
          <span data-hub-i18n="eyebrow" class="block font-mono text-xs font-medium tracking-widest text-emerald-400 uppercase">// Centro de Herramientas · SynorCloud</span>
          <h1 data-hub-i18n="title" class="font-display font-bold text-3xl sm:text-4xl lg:text-5xl text-white mt-2 tracking-tight">
            Herramientas Inteligentes
          </h1>
          <p data-hub-i18n="subtitle" class="text-slate-300/90 mt-3 text-base sm:text-lg leading-relaxed">
            Selecciona la herramienta que deseas utilizar. Estamos construyendo un ecosistema modular de utilidades prácticas para tu operación diaria.
          </p>
        </div>

        <!-- Layout de 3 Columnas con Banners Laterales -->
        <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">

          <!-- Rail Publicitario Izquierdo -->
          <aside class="hidden xl:block xl:col-span-2 sticky top-24">
            <div id="adsense-hub-left" class="w-full min-h-[520px] rounded-2xl bg-obsidian-850/90 border border-dashed border-white/15 flex flex-col items-center justify-center p-4 text-center">
              <span class="font-mono text-[10px] text-emerald-400/80 uppercase tracking-widest" data-hub-i18n="adLabel">GOOGLE ADSENSE</span>
              <span class="text-xs text-slate-400 mt-2" data-hub-i18n="adLeftHint">Banner Izquierdo (160×600 Skyscraper)</span>
            </div>
          </aside>

          <!-- Centro: Selector de Herramientas -->
          <div class="xl:col-span-7 grid md:grid-cols-2 gap-6">
            <!-- Herramienta 1 (Seleccionable -> transcripciones.html) -->
            <a href="./transcripciones.html" class="group rounded-2xl bg-obsidian-800 border border-emerald-500/40 hover:border-emerald-400 p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-emerald-subtle hover:shadow-emerald-glow">
              <div class="space-y-4">
                <div class="flex items-center justify-between gap-2">
                  <span data-hub-i18n="t1Tag" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-obsidian-950 text-emerald-300 border border-emerald-500/30">IA · AUDIO & VIDEO</span>
                  <span data-hub-i18n="t1Badge" class="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">DISPONIBLE</span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"/>
                  </svg>
                </div>
                <h2 data-hub-i18n="t1Title" class="font-display font-bold text-2xl text-white group-hover:text-emerald-300 transition-colors">
                  Transcripciones de Reuniones
                </h2>
                <p data-hub-i18n="t1Desc" class="text-sm text-slate-300/90 leading-relaxed">
                  Sube grabaciones de video o audio (procesadas con FFmpeg + Whisper) o graba en vivo con onda de audio para generar transcripciones listas para formato ejecutivo.
                </p>
              </div>
              <div class="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between">
                <span data-hub-i18n="t1Cta" class="text-sm font-semibold text-emerald-400 group-hover:text-emerald-300 transition-colors">Abrir herramienta →</span>
              </div>
            </a>

            <!-- Herramienta 2 (Video a Audio -> video-a-audio.html) -->
            <a href="./video-a-audio.html" class="group rounded-2xl bg-obsidian-800 border border-emerald-500/40 hover:border-emerald-400 p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-emerald-subtle hover:shadow-emerald-glow">
              <div class="space-y-4">
                <div class="flex items-center justify-between gap-2">
                  <span data-hub-i18n="t2Tag" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-obsidian-950 text-emerald-300 border border-emerald-500/30">UTILIDAD · VIDEO A MP3</span>
                  <span data-hub-i18n="t2Badge" class="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">DISPONIBLE</span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/>
                  </svg>
                </div>
                <h2 data-hub-i18n="t2Title" class="font-display font-bold text-2xl text-white group-hover:text-emerald-300 transition-colors">
                  Video a Audio
                </h2>
                <p data-hub-i18n="t2Desc" class="text-sm text-slate-300/90 leading-relaxed">
                  Separa la pista de audio de cualquier grabación de reunión (MP4, MOV, MKV) en un archivo .MP3 liviano, listo para transcribir.
                </p>
              </div>
              <div class="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between">
                <span data-hub-i18n="t2Cta" class="text-sm font-semibold text-emerald-400 group-hover:text-emerald-300 transition-colors">Abrir herramienta →</span>
              </div>
            </a>

            <!-- Herramienta 3 (Dividir Video o Audio -> dividir-media.html) -->
            <a href="./dividir-media.html" class="group rounded-2xl bg-obsidian-800 border border-emerald-500/40 hover:border-emerald-400 p-6 sm:p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 shadow-emerald-subtle hover:shadow-emerald-glow">
              <div class="space-y-4">
                <div class="flex items-center justify-between gap-2">
                  <span data-hub-i18n="t3Tag" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-obsidian-950 text-emerald-300 border border-emerald-500/30">UTILIDAD · CORTAR & DIVIDIR</span>
                  <span data-hub-i18n="t3Badge" class="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">DISPONIBLE</span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M14.121 14.121L19 19m-7-7l7-7m-7 7l-2.879 2.879M12 12L9.121 9.121m0 5.758a3 3 0 10-4.243 4.243 3 3 0 004.243-4.243zm0-5.758a3 3 0 10-4.243-4.243 3 3 0 004.243 4.243z"/>
                  </svg>
                </div>
                <h2 data-hub-i18n="t3Title" class="font-display font-bold text-2xl text-white group-hover:text-emerald-300 transition-colors">
                  Dividir Video o Audio
                </h2>
                <p data-hub-i18n="t3Desc" class="text-sm text-slate-300/90 leading-relaxed">
                  Corta archivos largos en partes de 10, 15, 25 o 30 minutos (o por cantidad de partes) en segundos para procesarlos fácilmente.
                </p>
              </div>
              <div class="mt-6 pt-4 border-t border-white/[0.08] flex items-center justify-between">
                <span data-hub-i18n="t3Cta" class="text-sm font-semibold text-emerald-400 group-hover:text-emerald-300 transition-colors">Abrir herramienta →</span>
              </div>
            </a>

            <!-- Tarjeta Próximamente -->
            <div class="rounded-2xl bg-obsidian-850/80 border border-dashed border-white/15 p-6 sm:p-7 flex flex-col justify-between">
              <div class="space-y-4">
                <div class="flex items-center justify-between gap-2">
                  <span data-hub-i18n="soonTag" class="font-mono text-[10px] px-2.5 py-1 rounded-lg bg-obsidian-900 text-slate-400 border border-white/10">PRÓXIMAMENTE</span>
                  <span data-hub-i18n="soonBadge" class="font-mono text-[10px] px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">EN DESARROLLO</span>
                </div>
                <div class="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400">
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 6v6m0 0v6m0-6h6m-6 0H6"/>
                  </svg>
                </div>
                <h2 data-hub-i18n="soonTitle" class="font-display font-bold text-2xl text-slate-200">
                  Próximamente más herramientas
                </h2>
                <p data-hub-i18n="soonDesc" class="text-sm text-slate-400 leading-relaxed">
                  Estamos preparando nuevas utilidades con IA: resúmenes ejecutivos automáticos, actas de seguimiento y conectores rápidos para tu equipo.
                </p>
              </div>
              <div class="mt-6 pt-4 border-t border-white/[0.06]">
                <button type="button" onclick="openDiagnosticModal('evaluate')" data-hub-i18n="soonCta" class="text-sm font-medium text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer">
                  Sugerir una herramienta
                </button>
              </div>
            </div>
          </div>

          <!-- Rail Publicitario Derecho -->
          <aside class="xl:col-span-3 sticky top-24">
            <div id="adsense-hub-right" class="w-full min-h-[520px] rounded-2xl bg-obsidian-850/90 border border-dashed border-white/15 flex flex-col items-center justify-center p-6 text-center">
              <span class="font-mono text-[10px] text-emerald-400/80 uppercase tracking-widest" data-hub-i18n="adLabel">GOOGLE ADSENSE</span>
              <span class="text-xs text-slate-400 mt-2" data-hub-i18n="adRightHint">Banner Derecho (300×250 / 300×600)</span>
            </div>
          </aside>

        </div>

        <!-- Banner Inferior Google AdSense -->
        <div id="adsense-hub-bottom" class="w-full min-h-[110px] rounded-2xl bg-obsidian-850/90 border border-dashed border-white/15 flex flex-col items-center justify-center p-4 text-center">
          <span class="font-mono text-[10px] text-emerald-400/80 uppercase tracking-widest" data-hub-i18n="adLabel">GOOGLE ADSENSE</span>
          <span class="text-xs text-slate-400 mt-1" data-hub-i18n="adBottomHint">Banner Inferior Responsive (Multiplex / Horizontal)</span>
        </div>

      </div>
    </main>
  `;
}

function applyHubTexts(lang = getCurrentLang()) {
  const t = copy[lang] || copy.es;
  document.title = t.pageTitle;
  document.querySelectorAll('[data-hub-i18n]').forEach((el) => {
    const key = el.getAttribute('data-hub-i18n');
    if (t[key] !== undefined) el.textContent = t[key];
  });
}

function mountHubPage() {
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
  applyHubTexts(getCurrentLang());

  window.addEventListener('synor:langchange', (e) => {
    applyHubTexts(e.detail?.lang || getCurrentLang());
  });
}

mountHubPage();
