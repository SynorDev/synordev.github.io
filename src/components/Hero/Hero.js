import template from './Hero.html?raw';
import './Hero.css';
import { telemetryMessages } from '../../data/i18n.js';
import { getCurrentLang, setCurrentNodeKey } from '../../utils/i18nManager.js';

export function render() {
  return template;
}

export function highlightNode(key) {
  setCurrentNodeKey(key);
  document.querySelectorAll('.node-card').forEach((card) => {
    card.classList.remove('border-emerald-400', 'bg-emerald-950/25');
    card.classList.add('border-white/10');
  });
  const activeCard = document.getElementById(`node-${key}`);
  if (activeCard) {
    activeCard.classList.remove('border-white/10');
    activeCard.classList.add('border-emerald-400', 'bg-emerald-950/25');
  }
  const telemetryEl = document.getElementById('core-telemetry');
  const lang = getCurrentLang();
  if (telemetryEl && telemetryMessages[lang]?.[key]) {
    telemetryEl.textContent = telemetryMessages[lang][key];
  }
}
