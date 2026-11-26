import template from './Modals.html?raw';
import './Modals.css';
import { productData } from '../../data/products.js';
import { diagnosticModalTitles } from '../../data/i18n.js';
import { legalDocuments } from '../../data/legal.js';
import { getNewsArticle } from '../../data/news.js';
import { getCurrentLang } from '../../utils/i18nManager.js';
import { closeMobileMenu } from '../Header/Header.js';
import { lockBodyScroll, unlockBodyScroll } from '../../utils/scrollLock.js';

export function render() {
  return template;
}

function toggleModal(modalEl, open) {
  if (!modalEl) return;
  if (open) {
    modalEl.classList.remove('hidden');
    modalEl.classList.add('flex');
    lockBodyScroll();
  } else {
    modalEl.classList.add('hidden');
    modalEl.classList.remove('flex');
    unlockBodyScroll();
  }
}

export function openProductModal(key) {
  const lang = getCurrentLang();
  const langPack = productData[lang] || productData.es;
  const data = langPack[key];
  const productModal = document.getElementById('product-modal');
  if (!data || !productModal) return;

  document.getElementById('pm-badge').textContent = data.badge;
  document.getElementById('pm-title').textContent = data.title;
  document.getElementById('pm-desc').textContent = data.desc;

  const specsList = document.getElementById('pm-specs');
  specsList.innerHTML = '';
  data.specs.forEach((spec) => {
    const li = document.createElement('li');
    li.className = 'flex items-start gap-2.5';
    li.innerHTML = `
      <svg class="w-4 h-4 text-emerald-400 shrink-0 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M5 13l4 4L19 7"/>
      </svg>
      <span>${spec}</span>
    `;
    specsList.appendChild(li);
  });

  document.getElementById('pm-cta').onclick = () => {
    closeProductModal();
    const prefix = lang === 'en' ? 'Assess integration' : 'Evaluar integración';
    openDiagnosticModal(`${prefix} · ${data.title}`, data.solutionOption);
  };

  toggleModal(productModal, true);
}

export function closeProductModal() {
  toggleModal(document.getElementById('product-modal'), false);
}

export function openDiagnosticModal(titleKeyOrText = 'evaluate', defaultSolution = null) {
  const lang = getCurrentLang();
  const titleMap = diagnosticModalTitles[lang] || diagnosticModalTitles.es;
  const resolvedTitle = titleMap[titleKeyOrText] || titleKeyOrText;
  const diagnosticModal = document.getElementById('diagnostic-modal');
  if (!diagnosticModal) return;

  document.getElementById('dm-title').textContent = resolvedTitle;
  document.getElementById('diagnostic-confirmation').classList.add('hidden');
  document.getElementById('diagnostic-form').classList.remove('hidden');

  if (defaultSolution) {
    document.getElementById('dm-solution').value = defaultSolution;
  }

  toggleModal(diagnosticModal, true);
  closeMobileMenu();
}

export function closeDiagnosticModal() {
  toggleModal(document.getElementById('diagnostic-modal'), false);
}

export function openLegalModal(docKey) {
  const lang = getCurrentLang();
  const langDocs = legalDocuments[lang] || legalDocuments.es;
  const doc = langDocs[docKey];
  const legalModal = document.getElementById('legal-modal');
  if (!doc || !legalModal) return;

  document.getElementById('lm-badge').textContent = doc.badge;
  document.getElementById('lm-title').textContent = doc.title;
  document.getElementById('lm-updated').textContent = doc.updated;

  const bodyEl = document.getElementById('lm-body');
  bodyEl.innerHTML = '';
  doc.sections.forEach((sec) => {
    const block = document.createElement('div');
    block.className = 'p-4 rounded-xl bg-obsidian-900/90 border border-white/[0.07] space-y-1.5';
    block.innerHTML = `
      <h4 class="font-display font-bold text-base text-emerald-300">${sec.heading}</h4>
      <p class="text-sm text-slate-300 leading-relaxed">${sec.text}</p>
    `;
    bodyEl.appendChild(block);
  });

  toggleModal(legalModal, true);
}

export function closeLegalModal() {
  toggleModal(document.getElementById('legal-modal'), false);
}

export function openNewsModal(articleKey) {
  const lang = getCurrentLang();
  const article = getNewsArticle(articleKey, lang);
  const newsModal = document.getElementById('news-modal');
  if (!article || !newsModal) return;

  document.getElementById('nm-cat').textContent = article.cat;
  document.getElementById('nm-date').textContent = article.date;
  document.getElementById('nm-title').textContent = article.title;

  const bodyEl = document.getElementById('nm-body');
  bodyEl.innerHTML = '';
  bodyEl.scrollTop = 0;

  if (article.image) {
    const imgWrapper = document.createElement('div');
    imgWrapper.className = 'w-full h-48 sm:h-56 rounded-xl overflow-hidden bg-obsidian-900 border border-white/10 mb-2';
    imgWrapper.innerHTML = `<img src="${article.image}" onerror="this.onerror=null;this.src='${article.fallback}';" alt="${article.title}" class="w-full h-full object-cover" />`;
    bodyEl.appendChild(imgWrapper);
  }

  article.paragraphs.forEach((pText) => {
    const p = document.createElement('p');
    p.textContent = pText;
    bodyEl.appendChild(p);
  });

  toggleModal(newsModal, true);
}

export function closeNewsModal() {
  toggleModal(document.getElementById('news-modal'), false);
}

export function init() {
  const diagnosticForm = document.getElementById('diagnostic-form');
  if (diagnosticForm) {
    diagnosticForm.addEventListener('submit', function (e) {
      e.preventDefault();
      this.classList.add('hidden');
      document.getElementById('diagnostic-confirmation').classList.remove('hidden');
    });
  }

  const productModal = document.getElementById('product-modal');
  const diagnosticModal = document.getElementById('diagnostic-modal');
  const legalModal = document.getElementById('legal-modal');
  const newsModal = document.getElementById('news-modal');

  window.addEventListener('click', (e) => {
    if (e.target === productModal) closeProductModal();
    if (e.target === diagnosticModal) closeDiagnosticModal();
    if (e.target === legalModal) closeLegalModal();
    if (e.target === newsModal) closeNewsModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeProductModal();
      closeDiagnosticModal();
      closeLegalModal();
      closeNewsModal();
    }
  });
}
