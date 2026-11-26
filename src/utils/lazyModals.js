import { logout } from './authManager.js';
import { closeMobileMenu } from '../components/Header/Header.js';

let authLoaded = false;
let adminLoaded = false;

export async function ensureAuthModal() {
  if (!authLoaded) {
    const mod = await import('../components/AuthModal/AuthModal.js');
    const container = document.getElementById('lazy-modals-root');
    if (container) {
      container.insertAdjacentHTML('beforeend', mod.render());
      mod.init();
      Object.assign(window, {
        openAuthModal: mod.openAuthModal,
        closeAuthModal: mod.closeAuthModal,
        switchAuthTab: mod.switchAuthTab,
        handleLogout: mod.handleLogout,
      });
    }
    authLoaded = true;
    return mod;
  }
  return import('../components/AuthModal/AuthModal.js');
}

export async function ensureNewsAdmin() {
  await ensureAuthModal();
  if (!adminLoaded) {
    const mod = await import('../components/NewsAdminPanel/NewsAdminPanel.js');
    const container = document.getElementById('lazy-modals-root');
    if (container) {
      container.insertAdjacentHTML('beforeend', mod.render());
      mod.init();
      Object.assign(window, {
        openNewsAdmin: mod.openNewsAdmin,
        closeNewsAdmin: mod.closeNewsAdmin,
      });
    }
    adminLoaded = true;
    return mod;
  }
  return import('../components/NewsAdminPanel/NewsAdminPanel.js');
}

export function registerLazyModalHandlers() {
  window.openAuthModal = async (tab = 'login') => {
    const mod = await ensureAuthModal();
    mod.openAuthModal(tab);
  };
  window.closeAuthModal = async () => {
    if (!authLoaded) return;
    const mod = await ensureAuthModal();
    mod.closeAuthModal();
  };
  window.switchAuthTab = async (tab) => {
    const mod = await ensureAuthModal();
    mod.switchAuthTab(tab);
  };
  window.handleLogout = () => {
    logout();
    closeMobileMenu();
  };
  window.openNewsAdmin = async () => {
    const mod = await ensureNewsAdmin();
    mod.openNewsAdmin();
  };
  window.closeNewsAdmin = async () => {
    if (!adminLoaded) return;
    const mod = await ensureNewsAdmin();
    mod.closeNewsAdmin();
  };
}
