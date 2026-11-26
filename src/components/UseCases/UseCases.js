import template from './UseCases.html?raw';
import './UseCases.css';

export function render() {
  return template;
}

export function switchUseCase(tabKey) {
  document.querySelectorAll('.usecase-tab').forEach((btn) => {
    btn.classList.remove('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    btn.classList.add('text-slate-300');
    btn.setAttribute('aria-selected', 'false');
  });
  const activeTab = document.getElementById(`tab-${tabKey}`);
  if (activeTab) {
    activeTab.classList.remove('text-slate-300');
    activeTab.classList.add('bg-emerald-500', 'text-obsidian-950', 'font-semibold');
    activeTab.setAttribute('aria-selected', 'true');
  }

  document.querySelectorAll('.usecase-panel').forEach((panel) => {
    panel.classList.add('hidden');
  });
  const activePanel = document.getElementById(`panel-${tabKey}`);
  if (activePanel) {
    activePanel.classList.remove('hidden');
  }
}
