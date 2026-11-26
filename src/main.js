import './styles/main.css';
import './styles/animations.css';

import * as CursorGlow from './components/CursorGlow/CursorGlow.js';
import * as Preloader from './components/Preloader/Preloader.js';
import * as Header from './components/Header/Header.js';
import * as Hero from './components/Hero/Hero.js';
import * as ImpactStrip from './components/ImpactStrip/ImpactStrip.js';
import * as Operations from './components/Operations/Operations.js';
import * as Ecosystem from './components/Ecosystem/Ecosystem.js';
import * as Philosophy from './components/Philosophy/Philosophy.js';
import * as UseCases from './components/UseCases/UseCases.js';
import * as ToolsSection from './components/ToolsSection/ToolsSection.js';
import * as NexusSection from './components/NexusSection/NexusSection.js';
import * as NewsSection from './components/NewsSection/NewsSection.js';
import * as Footer from './components/Footer/Footer.js';
import * as Modals from './components/Modals/Modals.js';
import * as WhatsAppButton from './components/WhatsAppButton/WhatsAppButton.js';

import { setLanguage, initLanguage } from './utils/i18nManager.js';
import { registerLazyModalHandlers, ensureNewsAdmin } from './utils/lazyModals.js';

const components = [
  CursorGlow,
  Preloader,
  Header,
  Hero,
  ImpactStrip,
  Operations,
  Ecosystem,
  Philosophy,
  UseCases,
  ToolsSection,
  NexusSection,
  NewsSection,
  Footer,
  Modals,
  WhatsAppButton,
];

async function handleAdminHashRoute() {
  if (window.location.hash === '#/admin') {
    const mod = await ensureNewsAdmin();
    mod.openNewsAdmin();
  }
}

function mountApp() {
  const appRoot = document.getElementById('app');
  if (!appRoot) return;

  appRoot.innerHTML = components.map((component) => component.render()).join('\n');

  components.forEach((component) => {
    if (typeof component.init === 'function') {
      component.init();
    }
  });

  // Expose interactive handlers for inline template & i18n-html attributes
  Object.assign(window, {
    setLanguage,
    highlightNode: Hero.highlightNode,
    switchUseCase: UseCases.switchUseCase,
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
  handleAdminHashRoute();
  window.addEventListener('hashchange', handleAdminHashRoute);
}

mountApp();
