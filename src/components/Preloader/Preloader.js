import template from './Preloader.html?raw';
import './Preloader.css';

export function render() {
  return template;
}

export function init() {
  const hidePreloader = () => {
    const preloader = document.getElementById('synor-preloader');
    if (!preloader) return;
    setTimeout(() => {
      preloader.classList.add('opacity-0', 'pointer-events-none');
      setTimeout(() => {
        preloader.remove();
      }, 350);
    }, 200);
  };

  if (document.readyState === 'complete') {
    hidePreloader();
  } else {
    window.addEventListener('load', hidePreloader, { once: true });
  }
}
