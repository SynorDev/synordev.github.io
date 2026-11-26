import template from './NexusSection.html?raw';
import './NexusSection.css';
import { getCurrentLang } from '../../utils/i18nManager.js';

export function render() {
  return template;
}

export function init() {
  const nexusForm = document.getElementById('nexus-form');
  if (!nexusForm) return;

  nexusForm.addEventListener('submit', function (e) {
    e.preventDefault();
    const name = document.getElementById('nx-name').value.trim();
    const company = document.getElementById('nx-company').value.trim();
    const profileSelect = document.getElementById('nx-profile');
    const profileLabel = profileSelect.options[profileSelect.selectedIndex].text;

    const confirmBox = document.getElementById('nexus-confirmation');
    const confirmText = document.getElementById('nexus-confirmation-text');
    if (getCurrentLang() === 'en') {
      confirmText.textContent = `Thank you, ${name}. We registered "${company}" under: "${profileLabel}". We will notify you as soon as pilot spots open in Colombia.`;
    } else {
      confirmText.textContent = `Gracias, ${name}. Registramos a "${company}" con la opción: "${profileLabel}". Te avisaremos cuando abramos cupos en Colombia.`;
    }

    confirmBox.classList.remove('hidden');
    this.reset();
  });
}
