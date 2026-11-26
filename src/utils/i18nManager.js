import { i18n, telemetryMessages } from '../data/i18n.js';

let currentLang = 'es';
let currentNodeKey = 'all';

export function getCurrentLang() {
  return currentLang;
}

export function getCurrentNodeKey() {
  return currentNodeKey;
}

export function setCurrentNodeKey(key) {
  currentNodeKey = key;
}

export function setLanguage(lang) {
  if (!i18n[lang]) return;
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = i18n[lang].pageTitle;

  // Actualizar estado visual de botones ES / EN (escritorio y móvil)
  ['es', 'en'].forEach((code) => {
    const isActive = code === lang;
    ['', '-mobile'].forEach((suffix) => {
      const btn = document.getElementById(`lang-btn-${code}${suffix}`);
      if (!btn) return;
      if (isActive) {
        btn.classList.add('bg-emerald-500', 'text-obsidian-950', 'font-bold');
        btn.classList.remove('text-slate-400', 'hover:text-white', 'font-medium');
      } else {
        btn.classList.remove('bg-emerald-500', 'text-obsidian-950', 'font-bold');
        btn.classList.add('text-slate-400', 'hover:text-white', 'font-medium');
      }
    });
  });

  // Traducir textos simples
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (i18n[lang][key] !== undefined) {
      el.textContent = i18n[lang][key];
    }
  });

  // Traducir elementos con HTML interno
  document.querySelectorAll('[data-i18n-html]').forEach((el) => {
    const key = el.getAttribute('data-i18n-html');
    if (i18n[lang][key] !== undefined) {
      el.innerHTML = i18n[lang][key];
    }
  });

  // Traducir placeholders
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (i18n[lang][key] !== undefined) {
      el.setAttribute('placeholder', i18n[lang][key]);
    }
  });

  // Actualizar telemetría activa del diagrama Hero
  const telemetryEl = document.getElementById('core-telemetry');
  if (telemetryEl && telemetryMessages[lang][currentNodeKey]) {
    telemetryEl.textContent = telemetryMessages[lang][currentNodeKey];
  }

  // Actualizar enlace de WhatsApp
  const waLink = document.getElementById('whatsapp-link');
  if (waLink && i18n[lang].whatsappUrl) {
    waLink.href = i18n[lang].whatsappUrl;
  }

  try {
    localStorage.setItem('synor_lang', lang);
  } catch (e) {}

  window.dispatchEvent(new CustomEvent('synor:langchange', { detail: { lang } }));
}

export function initLanguage() {
  try {
    const savedLang = localStorage.getItem('synor_lang');
    if (savedLang && (savedLang === 'es' || savedLang === 'en')) {
      setLanguage(savedLang);
      return;
    }
  } catch (e) {}
  setLanguage('es');
}
