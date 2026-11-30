import template from './NewsSection.html?raw';
import './NewsSection.css';
import { getCurrentLang } from '../../utils/i18nManager.js';
import { i18n } from '../../data/i18n.js';
import { loadNews, getNewsList } from '../../data/news.js';

export function render() {
  return template;
}

function escapeHtml(text = '') {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createNewsCard(article, lang) {
  const localized = article[lang] || article.es || article.en;
  if (!localized) return '';

  const readMoreLabel = i18n[lang]?.['news.readMore'] || 'Leer nota';
  const fallback = escapeHtml(
    article.fallback || 'https://placehold.co/800x520/0D1317/10B981?text=SynorCloud'
  );
  const image = escapeHtml(article.image || fallback);
  const alt = escapeHtml(localized.alt || localized.title);

  return `
    <article class="group rounded-2xl bg-obsidian-800 border border-white/10 hover:border-emerald-500/45 overflow-hidden transition-all duration-300 hover:-translate-y-0.5 flex flex-col md:flex-row">
      <div class="relative md:w-80 lg:w-96 shrink-0 h-52 md:h-auto overflow-hidden bg-obsidian-900">
        <img src="${image}"
             loading="lazy"
             decoding="async"
             onerror="this.onerror=null;this.src='${fallback}';"
             alt="${alt}"
             class="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 opacity-90" />
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-t md:bg-gradient-to-r from-obsidian-800/80 via-obsidian-800/20 to-transparent"></div>
        <span class="absolute top-4 left-4 font-mono text-[11px] px-2.5 py-1 rounded-lg bg-obsidian-950/85 text-emerald-300 border border-emerald-500/35 backdrop-blur-sm">
          ${escapeHtml(localized.cat)}
        </span>
      </div>

      <div class="p-6 sm:p-8 flex-1 flex flex-col justify-between">
        <div>
          <div class="flex items-center gap-3 mb-2.5 font-mono text-[11px] text-slate-400">
            <span>${escapeHtml(localized.date)}</span>
            <span class="text-emerald-500/50">•</span>
            <span>${escapeHtml(localized.readTime || '')}</span>
          </div>
          <h3 class="font-display font-bold text-xl sm:text-2xl text-white group-hover:text-emerald-300 transition-colors leading-snug">
            <a href="./noticia.html?id=${encodeURIComponent(article.id)}" class="hover:underline focus:outline-none">
              ${escapeHtml(localized.title)}
            </a>
          </h3>
          <p class="text-sm sm:text-base text-slate-300/90 leading-relaxed mt-3">
            ${escapeHtml(localized.summary)}
          </p>
        </div>
        <div class="mt-6 pt-4 border-t border-white/[0.07] flex items-center justify-between">
          <span class="font-mono text-[11px] text-emerald-400/80 uppercase">${escapeHtml(article.product || 'SynorCloud')}</span>
          <a href="./noticia.html?id=${encodeURIComponent(article.id)}" class="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400 hover:text-emerald-300 transition-colors">
            <span>${escapeHtml(readMoreLabel)}</span>
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7l5 5m0 0l-5 5m5-5H6"/>
            </svg>
          </a>
        </div>
      </div>
    </article>
  `;
}

export function renderNewsGrid(lang = getCurrentLang()) {
  const grid = document.getElementById('news-grid');
  if (!grid) return;

  const articles = getNewsList();
  grid.innerHTML = articles.map((article) => createNewsCard(article, lang)).join('');
}

export async function init() {
  // Render fallback immediately, then refresh if remote API returns newer articles
  renderNewsGrid(getCurrentLang());

  await loadNews();
  renderNewsGrid(getCurrentLang());

  window.addEventListener('synor:langchange', (e) => {
    renderNewsGrid(e.detail?.lang || getCurrentLang());
  });

  window.addEventListener('synor:newschanged', () => {
    renderNewsGrid(getCurrentLang());
  });

  const newsletterForm = document.getElementById('newsletter-form');
  if (!newsletterForm) return;

  newsletterForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const email = document.getElementById('nl-email').value.trim();
    const confirmBox = document.getElementById('newsletter-confirmation');
    const confirmText = document.getElementById('newsletter-confirmation-text');
    const submitBtn = this.querySelector('button[type="submit"]');
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

    if (submitBtn) submitBtn.disabled = true;
    try {
      if (apiBase) {
        const res = await fetch(`${apiBase}/api/newsletter/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || 'No se pudo completar la suscripción.');
      }

      if (getCurrentLang() === 'en') {
        confirmText.textContent = `We registered ${email} to SynorCloud Insights. You will receive our next edition with tech news and practical automation guides.`;
      } else {
        confirmText.textContent = `Registramos ${email} en SynorCloud Insights. Recibirás nuestra próxima edición con noticias tech y guías prácticas de automatización.`;
      }

      this.classList.add('hidden');
      confirmBox.classList.remove('hidden');
    } catch (err) {
      alert(err.message || 'Error al suscribirte.');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}
