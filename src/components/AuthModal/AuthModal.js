import template from './AuthModal.html?raw';
import './AuthModal.css';
import { login, register, logout } from '../../utils/authManager.js';
import { closeMobileMenu } from '../Header/Header.js';
import { getCurrentLang } from '../../utils/i18nManager.js';
import { lockBodyScroll, unlockBodyScroll } from '../../utils/scrollLock.js';

export function render() {
  return template;
}

function showFeedback(message, isError = true) {
  const box = document.getElementById('auth-feedback');
  if (!box) return;
  box.textContent = message;
  box.className = isError
    ? 'mt-4 p-3 rounded-xl text-xs border bg-rose-500/15 border-rose-500/40 text-rose-200'
    : 'mt-4 p-3 rounded-xl text-xs border bg-emerald-500/15 border-emerald-500/40 text-emerald-200';
}

function clearFeedback() {
  const box = document.getElementById('auth-feedback');
  if (!box) return;
  box.className = 'hidden mt-4 p-3 rounded-xl text-xs border';
  box.textContent = '';
}

export function switchAuthTab(tab = 'login') {
  clearFeedback();
  const loginForm = document.getElementById('auth-login-form');
  const regForm = document.getElementById('auth-register-form');
  const loginTab = document.getElementById('auth-tab-login');
  const regTab = document.getElementById('auth-tab-register');

  if (tab === 'register') {
    loginForm?.classList.add('hidden');
    regForm?.classList.remove('hidden');
    regTab?.classList.add('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    regTab?.classList.remove('text-slate-300', 'font-medium');
    loginTab?.classList.remove('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    loginTab?.classList.add('text-slate-300', 'font-medium');
  } else {
    regForm?.classList.add('hidden');
    loginForm?.classList.remove('hidden');
    loginTab?.classList.add('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    loginTab?.classList.remove('text-slate-300', 'font-medium');
    regTab?.classList.remove('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    regTab?.classList.add('text-slate-300', 'font-medium');
  }
}

export function openAuthModal(tab = 'login') {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  switchAuthTab(tab);
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  lockBodyScroll();
  closeMobileMenu();
}

export function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  unlockBodyScroll();
}

export function handleLogout() {
  logout();
  closeMobileMenu();
}

export function init() {
  const modal = document.getElementById('auth-modal');
  const loginForm = document.getElementById('auth-login-form');
  const regForm = document.getElementById('auth-register-form');
  const fillAdminBtn = document.getElementById('auth-fill-admin');

  fillAdminBtn?.addEventListener('click', () => {
    document.getElementById('auth-login-email').value = 'admin@synorcloud.co';
    document.getElementById('auth-login-password').value = 'SynorAdmin2026!';
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('auth-login-email').value;
    const password = document.getElementById('auth-login-password').value;
    const result = await login({ email, password });

    if (!result.ok) {
      const msg =
        getCurrentLang() === 'en'
          ? 'Invalid email or password.'
          : 'Correo o contraseña incorrectos.';
      showFeedback(msg, true);
      return;
    }

    loginForm.reset();
    closeAuthModal();
  });

  regForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('auth-reg-name').value;
    const phone = document.getElementById('auth-reg-phone').value;
    const company = document.getElementById('auth-reg-company').value;
    const email = document.getElementById('auth-reg-email').value;
    const password = document.getElementById('auth-reg-password').value;

    const result = await register({ name, phone, company, email, password });
    if (!result.ok) {
      const msg =
        getCurrentLang() === 'en'
          ? 'This email is already registered.'
          : 'Este correo ya está registrado.';
      showFeedback(msg, true);
      return;
    }

    regForm.reset();
    closeAuthModal();
  });

  window.addEventListener('click', (e) => {
    if (e.target === modal) closeAuthModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAuthModal();
  });
}
