import '../../styles/main.css';
import '../../styles/animations.css';

import * as CursorGlow from '../../components/CursorGlow/CursorGlow.js';
import * as Header from '../../components/Header/Header.js';
import * as Footer from '../../components/Footer/Footer.js';
import * as Modals from '../../components/Modals/Modals.js';
import * as WhatsAppButton from '../../components/WhatsAppButton/WhatsAppButton.js';

import { setLanguage, initLanguage, getCurrentLang } from '../../utils/i18nManager.js';
import { registerLazyModalHandlers } from '../../utils/lazyModals.js';
import { loadNews, getNewsList, getNewsArticle } from '../../data/news.js';

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getRequestedArticleId() {
  const params = new URLSearchParams(window.location.search);
  return params.get('id')?.trim() || '';
}

function renderPageShell() {
  return `
    <main class="relative z-10 pt-28 pb-20 lg:pt-32 lg:pb-24 tech-grid min-h-screen">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <a id="news-back-link" href="./index.html#noticias" class="inline-flex items-center gap-2 font-mono text-xs text-emerald-400 hover:text-emerald-300 transition-colors">
            ← Volver a Noticias
          </a>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Artículo principal -->
          <article id="article-container" class="lg:col-span-8 rounded-2xl bg-obsidian-800 border border-white/10 p-6 sm:p-8 lg:p-10 space-y-6"></article>

          <!-- Columna lateral: Otras noticias + CTA -->
          <aside class="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
            <div class="rounded-2xl bg-gradient-to-br from-obsidian-800 to-emerald-950/30 border border-emerald-500/30 p-6 space-y-3">
              <h2 id="article-cta-title" class="font-display font-bold text-lg text-white">¿Quieres aplicar esto en tu empresa?</h2>
              <p id="article-cta-desc" class="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Evaluamos tus flujos actuales para integrar automatización e IA sin detener tu operación.
              </p>
              <button type="button" onclick="openDiagnosticModal('evaluate')" id="article-cta-btn" class="w-full py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-sm transition-all cursor-pointer">
                Aplicar esto en mi empresa
              </button>
              <p class="text-[11px] font-mono text-slate-400 pt-1 text-center">
                Contacto: <a href="mailto:info@synorcloud.online" class="text-emerald-400 hover:text-emerald-300 underline">info@synorcloud.online</a>
              </p>
            </div>

            <div class="rounded-2xl bg-obsidian-850 border border-white/10 p-6 space-y-4">
              <h3 id="related-news-title" class="font-display font-bold text-base text-white">Más noticias</h3>
              <div id="related-news-list" class="space-y-3"></div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  `;
}

function renderArticleView(lang = getCurrentLang()) {
  const isEn = lang === 'en';
  const requestedId = getRequestedArticleId();
  const list = getNewsList();
  const targetId = requestedId || list[0]?.id || 'n1';
  const article = getNewsArticle(targetId, lang);

  const backEl = document.getElementById('news-back-link');
  const ctaTitle = document.getElementById('article-cta-title');
  const ctaDesc = document.getElementById('article-cta-desc');
  const ctaBtn = document.getElementById('article-cta-btn');
  const relatedTitle = document.getElementById('related-news-title');

  if (backEl) backEl.textContent = isEn ? '← Back to News' : '← Volver a Noticias';
  if (ctaTitle) ctaTitle.textContent = isEn ? 'Want to apply this to your company?' : '¿Quieres aplicar esto en tu empresa?';
  if (ctaDesc) {
    ctaDesc.textContent = isEn
      ? 'We assess your current workflows to integrate automation and AI without halting operations.'
      : 'Evaluamos tus flujos actuales para integrar automatización e IA sin detener tu operación.';
  }
  if (ctaBtn) ctaBtn.textContent = isEn ? 'Apply this to my company' : 'Aplicar esto en mi empresa';
  if (relatedTitle) relatedTitle.textContent = isEn ? 'More articles' : 'Más noticias';

  const container = document.getElementById('article-container');
  if (container) {
    if (!article) {
      document.title = 'SynorCloud';
      container.innerHTML = `
        <h1 class="font-display font-bold text-2xl text-white">${isEn ? 'Article not found' : 'Noticia no encontrada'}</h1>
        <p class="text-sm text-slate-400">${isEn ? 'The requested article does not exist or was removed.' : 'El artículo solicitado no existe o fue eliminado.'}</p>
      `;
    } else {
      document.title = `${article.title} | SynorCloud`;
      const canonicalEl = document.querySelector('link[rel="canonical"]');
      if (canonicalEl) {
        canonicalEl.setAttribute('href', `https://synorcloud.online/noticia.html?id=${encodeURIComponent(targetId)}`);
      }
      const descEl = document.querySelector('meta[name="description"]');
      if (descEl && article.summary) {
        descEl.setAttribute('content', article.summary);
      }
      const ldId = 'synor-article-jsonld';
      document.getElementById(ldId)?.remove();
      const ldScript = document.createElement('script');
      ldScript.id = ldId;
      ldScript.type = 'application/ld+json';
      ldScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.title,
        description: article.summary || '',
        image: article.image || undefined,
        author: { '@type': 'Organization', name: 'SynorCloud' },
        publisher: { '@type': 'Organization', name: 'SynorCloud', url: 'https://synorcloud.online' },
        mainEntityOfPage: `https://synorcloud.online/noticia.html?id=${encodeURIComponent(targetId)}`,
      });
      document.head.appendChild(ldScript);

      const fallback = escapeHtml(article.fallback || 'https://placehold.co/900x420/0D1317/10B981?text=SynorCloud');
      const image = escapeHtml(article.image || fallback);

      container.innerHTML = `
        <header class="space-y-4">
          <div class="flex flex-wrap items-center gap-3">
            <span class="font-mono text-xs px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${escapeHtml(article.cat)}</span>
            <span class="font-mono text-xs text-slate-400">${escapeHtml(article.date)}</span>
            <span class="font-mono text-xs text-emerald-400/80 uppercase ml-auto">${escapeHtml(article.product)}</span>
          </div>
          <h1 class="font-display font-bold text-2xl sm:text-3xl lg:text-4xl text-white leading-tight">
            ${escapeHtml(article.title)}
          </h1>
        </header>

        ${
          article.image
            ? `<div class="w-full h-56 sm:h-72 lg:h-80 rounded-xl overflow-hidden bg-obsidian-900 border border-white/10">
                 <img src="${image}" onerror="this.onerror=null;this.src='${fallback}';" alt="${escapeHtml(article.title)}" class="w-full h-full object-cover" />
               </div>`
            : ''
        }

        <div class="space-y-5 text-base sm:text-lg text-slate-300 leading-relaxed">
          ${article.paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join('')}
        </div>

        <div class="mt-8 pt-6 border-t border-white/10">
          <div class="rounded-xl bg-obsidian-900/90 border border-emerald-500/30 p-5 space-y-3">
            <h3 class="font-display font-bold text-base text-white">Recibe nuestras próximas guías de IA en tu correo</h3>
            <p class="text-xs text-slate-400">Boletín gratuito de SynorCloud Insights. Sin spam; cancela cuando quieras.</p>
            <form id="article-nl-form" class="flex flex-col sm:flex-row gap-2.5">
              <input id="article-nl-email" type="email" required placeholder="tu.correo@empresa.com" class="flex-1 px-3.5 py-2.5 rounded-lg bg-obsidian-950 border border-white/15 focus:border-emerald-400 focus:outline-none text-xs sm:text-sm text-white" />
              <button type="submit" class="px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-obsidian-950 font-semibold text-xs sm:text-sm cursor-pointer whitespace-nowrap">Suscribirme gratis</button>
            </form>
            <p id="article-nl-msg" class="hidden font-mono text-xs text-emerald-300"></p>
          </div>
        </div>
      `;

      const nlForm = document.getElementById('article-nl-form');
      nlForm?.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const email = document.getElementById('article-nl-email')?.value.trim();
        const msgEl = document.getElementById('article-nl-msg');
        const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
        if (!email || !apiBase) return;
        try {
          const res = await fetch(`${apiBase}/api/newsletter/subscribe`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.message || 'Error');
          if (msgEl) {
            msgEl.textContent = `✓ ${email} suscrito correctamente a SynorCloud Insights.`;
            msgEl.className = 'font-mono text-xs text-emerald-300';
            msgEl.classList.remove('hidden');
          }
          nlForm.reset();
        } catch (err) {
          if (msgEl) {
            msgEl.textContent = err.message;
            msgEl.className = 'font-mono text-xs text-rose-300';
            msgEl.classList.remove('hidden');
          }
        }
      });
    }
  }

  const relatedEl = document.getElementById('related-news-list');
  if (relatedEl) {
    const others = list.filter((item) => item.id !== targetId).slice(0, 4);
    relatedEl.innerHTML = others
      .map((item) => {
        const loc = item[lang] || item.es || item.en;
        if (!loc) return '';
        return `
          <a href="./noticia.html?id=${encodeURIComponent(item.id)}" class="block p-3.5 rounded-xl bg-obsidian-900 border border-white/10 hover:border-emerald-500/40 transition-all space-y-1">
            <span class="font-mono text-[10px] text-emerald-400">${escapeHtml(loc.cat)}</span>
            <p class="text-sm font-semibold text-white leading-snug">${escapeHtml(loc.title)}</p>
          </a>
        `;
      })
      .join('');
  }
}

async function mountNoticiaPage() {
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

  renderArticleView(getCurrentLang());
  await loadNews();
  renderArticleView(getCurrentLang());

  window.addEventListener('synor:langchange', (e) => {
    renderArticleView(e.detail?.lang || getCurrentLang());
  });
}

mountNoticiaPage();
