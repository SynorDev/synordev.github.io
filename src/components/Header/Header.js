import template from './Header.html?raw';
import './Header.css';
import { getCurrentUser } from '../../utils/authManager.js';

export function render() {
  return template;
}

export function syncAuthHeader(user = getCurrentUser()) {
  const loginBtn = document.getElementById('auth-open-btn');
  const userMenu = document.getElementById('auth-user-menu');
  const userNameEl = document.getElementById('auth-user-name');
  const adminBtn = document.getElementById('auth-admin-btn');

  const loginBtnMob = document.getElementById('auth-open-btn-mobile');
  const adminBtnMob = document.getElementById('auth-admin-btn-mobile');
  const logoutBtnMob = document.getElementById('auth-logout-btn-mobile');

  if (user) {
    loginBtn?.classList.add('hidden');
    userMenu?.classList.remove('hidden');
    userMenu?.classList.add('inline-flex');
    if (userNameEl) userNameEl.textContent = user.name;

    loginBtnMob?.classList.add('hidden');
    logoutBtnMob?.classList.remove('hidden');

    if (user.role === 'admin') {
      adminBtn?.classList.remove('hidden');
      adminBtnMob?.classList.remove('hidden');
    } else {
      adminBtn?.classList.add('hidden');
      adminBtnMob?.classList.add('hidden');
    }
  } else {
    loginBtn?.classList.remove('hidden');
    userMenu?.classList.add('hidden');
    userMenu?.classList.remove('inline-flex');
    adminBtn?.classList.add('hidden');

    loginBtnMob?.classList.remove('hidden');
    adminBtnMob?.classList.add('hidden');
    logoutBtnMob?.classList.add('hidden');
  }
}

export function init() {
  const mobileBtn = document.getElementById('mobile-menu-btn');
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileBtn && mobileMenu) {
    mobileBtn.addEventListener('click', () => {
      mobileMenu.classList.toggle('hidden');
    });
  }

  const brandLink = document.getElementById('brand-home-link');
  if (brandLink) {
    brandLink.addEventListener('click', (e) => {
      const path = window.location.pathname;
      const isHome = path === '/' || path.endsWith('/index.html');
      if (isHome) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        closeMobileMenu();
      }
    });
  }

  syncAuthHeader();
  window.addEventListener('synor:authchange', (e) => {
    syncAuthHeader(e.detail?.user ?? null);
  });
}

export function closeMobileMenu() {
  const mobileMenu = document.getElementById('mobile-menu');
  if (mobileMenu) {
    mobileMenu.classList.add('hidden');
  }
}
