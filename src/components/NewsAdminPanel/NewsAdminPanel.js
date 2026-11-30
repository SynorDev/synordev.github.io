import template from './NewsAdminPanel.html?raw';
import './NewsAdminPanel.css';
import { isAdmin, getAuthToken } from '../../utils/authManager.js';
import { openAuthModal } from '../AuthModal/AuthModal.js';
import { closeMobileMenu } from '../Header/Header.js';
import { lockBodyScroll, unlockBodyScroll } from '../../utils/scrollLock.js';
import {
  getNewsList,
  saveNewsArticle,
  deleteNewsArticle,
  exportNewsJson,
} from '../../data/news.js';

export function render() {
  return template;
}

function splitParagraphs(rawText) {
  return String(rawText || '')
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function renderAdminList() {
  const listEl = document.getElementById('cms-articles-list');
  if (!listEl) return;

  const articles = getNewsList();
  listEl.innerHTML = articles
    .map((item) => {
      const es = item.es || item.en || {};
      return `
        <div class="p-3.5 rounded-xl bg-obsidian-900/90 border border-white/10 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">${es.cat || 'NEWS'}</span>
            <span class="font-mono text-[10px] text-slate-400">${es.date || ''}</span>
          </div>
          <p class="text-sm font-semibold text-white line-clamp-2">${es.title || item.id}</p>
          <div class="flex items-center gap-2 pt-1">
            <button type="button" data-edit-id="${item.id}" class="cms-edit-btn px-2.5 py-1 rounded-lg bg-obsidian-800 hover:bg-obsidian-700 border border-white/10 text-xs text-emerald-300 cursor-pointer">
              Editar
            </button>
            <button type="button" data-delete-id="${item.id}" class="cms-delete-btn px-2.5 py-1 rounded-lg bg-obsidian-800 hover:bg-rose-950/50 border border-white/10 text-xs text-rose-300 cursor-pointer">
              Eliminar
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.cms-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => loadArticleIntoForm(btn.getAttribute('data-edit-id')));
  });

  listEl.querySelectorAll('.cms-delete-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-delete-id');
      await deleteNewsArticle(id);
      renderAdminList();
    });
  });
}

function loadArticleIntoForm(id) {
  const item = getNewsList().find((a) => a.id === id);
  if (!item) return;

  document.getElementById('cms-id').value = item.id;
  document.getElementById('cms-product').value = item.product || '';
  document.getElementById('cms-image').value = item.image || '';

  const es = item.es || {};
  document.getElementById('cms-es-cat').value = es.cat || '';
  document.getElementById('cms-es-date').value = es.date || '';
  document.getElementById('cms-es-read').value = es.readTime || '';
  document.getElementById('cms-es-title').value = es.title || '';
  document.getElementById('cms-es-summary').value = es.summary || '';
  document.getElementById('cms-es-paragraphs').value = (es.paragraphs || []).join('\n\n');

  const en = item.en || {};
  document.getElementById('cms-en-cat').value = en.cat || '';
  document.getElementById('cms-en-date').value = en.date || '';
  document.getElementById('cms-en-read').value = en.readTime || '';
  document.getElementById('cms-en-title').value = en.title || '';
  document.getElementById('cms-en-summary').value = en.summary || '';
  document.getElementById('cms-en-paragraphs').value = (en.paragraphs || []).join('\n\n');
}

function resetCmsForm() {
  document.getElementById('cms-news-form')?.reset();
  const idInput = document.getElementById('cms-id');
  if (idInput) idInput.value = '';
}

export function openNewsAdmin() {
  if (!isAdmin()) {
    openAuthModal('login');
    return;
  }

  const modal = document.getElementById('news-admin-modal');
  if (!modal) return;
  renderAdminList();
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  lockBodyScroll();
  closeMobileMenu();
}

export function closeNewsAdmin() {
  const modal = document.getElementById('news-admin-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  unlockBodyScroll();
}

export function init() {
  const modal = document.getElementById('news-admin-modal');
  const form = document.getElementById('cms-news-form');
  const resetBtn = document.getElementById('cms-reset-btn');
  const exportBtn = document.getElementById('cms-export-btn');
  const statusMsg = document.getElementById('cms-status-msg');

  resetBtn?.addEventListener('click', resetCmsForm);
  exportBtn?.addEventListener('click', exportNewsJson);

  const newsletterBtn = document.getElementById('cms-newsletter-btn');
  const newsletterBox = document.getElementById('cms-newsletter-box');
  const newsletterStatus = document.getElementById('cms-newsletter-status');
  const newsletterTextEl = document.getElementById('cms-newsletter-text');
  const newsletterCopyBtn = document.getElementById('cms-newsletter-copy-btn');
  const newsletterCloseBtn = document.getElementById('cms-newsletter-close-btn');

  newsletterCloseBtn?.addEventListener('click', () => newsletterBox?.classList.add('hidden'));
  newsletterCopyBtn?.addEventListener('click', async () => {
    const txt = newsletterTextEl?.textContent || '';
    if (!txt) return;
    await navigator.clipboard?.writeText(txt).catch(() => {});
    newsletterCopyBtn.textContent = '¡Copiado!';
    setTimeout(() => {
      newsletterCopyBtn.textContent = 'Copiar';
    }, 1800);
  });

  newsletterBtn?.addEventListener('click', async () => {
    const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
    const token = getAuthToken();
    if (!apiBase || !token) return;

    newsletterBox?.classList.remove('hidden');
    if (newsletterStatus) newsletterStatus.textContent = 'Generando Newsletter con FreeLLM...';
    if (newsletterTextEl) newsletterTextEl.textContent = '';

    try {
      const res = await fetch(`${apiBase}/api/ai/newsletter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ limit: 6, language: 'es' }),
      });
      const data = await res.json();
      if (!res.ok || !data.newsletter) {
        throw new Error(data.message || data.error || 'Error al generar newsletter');
      }
      if (newsletterTextEl) newsletterTextEl.textContent = data.newsletter;
      if (newsletterStatus) {
        newsletterStatus.textContent = `Newsletter listo (${data.articlesCount} noticias · ${data.model || 'FreeLLM'})`;
      }
    } catch (err) {
      if (newsletterStatus) newsletterStatus.textContent = err.message;
    }
  });

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const existingId = document.getElementById('cms-id').value.trim();
    const id = existingId || `n-${Date.now()}`;
    const product = document.getElementById('cms-product').value.trim() || 'SynorCloud';
    const image =
      document.getElementById('cms-image').value.trim() ||
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80';

    const esBlock = {
      cat: document.getElementById('cms-es-cat').value.trim(),
      date: document.getElementById('cms-es-date').value.trim(),
      readTime: document.getElementById('cms-es-read').value.trim(),
      alt: document.getElementById('cms-es-title').value.trim(),
      title: document.getElementById('cms-es-title').value.trim(),
      summary: document.getElementById('cms-es-summary').value.trim(),
      paragraphs: splitParagraphs(document.getElementById('cms-es-paragraphs').value),
    };

    const enTitle = document.getElementById('cms-en-title').value.trim();
    const enBlock = enTitle
      ? {
          cat: document.getElementById('cms-en-cat').value.trim() || esBlock.cat,
          date: document.getElementById('cms-en-date').value.trim() || esBlock.date,
          readTime: document.getElementById('cms-en-read').value.trim() || esBlock.readTime,
          alt: enTitle,
          title: enTitle,
          summary: document.getElementById('cms-en-summary').value.trim() || esBlock.summary,
          paragraphs:
            splitParagraphs(document.getElementById('cms-en-paragraphs').value).length > 0
              ? splitParagraphs(document.getElementById('cms-en-paragraphs').value)
              : esBlock.paragraphs,
        }
      : { ...esBlock };

    await saveNewsArticle({
      id,
      product,
      image,
      fallback: `https://placehold.co/900x420/0D1317/10B981?text=${encodeURIComponent(product)}`,
      es: esBlock,
      en: enBlock,
    });

    renderAdminList();
    resetCmsForm();

    if (statusMsg) {
      statusMsg.textContent = '✓ Noticia publicada y actualizada en la web.';
      statusMsg.classList.remove('hidden');
      setTimeout(() => statusMsg.classList.add('hidden'), 3500);
    }
  });

  window.addEventListener('click', (e) => {
    if (e.target === modal) closeNewsAdmin();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeNewsAdmin();
  });
}
