import template from './CursorGlow.html?raw';
import './CursorGlow.css';

export function render() {
  return template;
}

export function init() {
  const glowWrapper = document.getElementById('cursor-glow-wrapper');
  const glowOuter = document.getElementById('cursor-glow-outer');
  const glowInner = document.getElementById('cursor-glow-inner');

  if (!glowWrapper || !glowOuter || !glowInner) return;

  let targetX = window.innerWidth / 2;
  let targetY = window.innerHeight / 2;
  let currentX = targetX;
  let currentY = targetY;
  let rafId = null;

  function animateGlow() {
    const dx = targetX - currentX;
    const dy = targetY - currentY;
    currentX += dx * 0.14;
    currentY += dy * 0.14;

    const transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
    glowOuter.style.transform = transform;
    glowInner.style.transform = transform;

    if (Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3) {
      rafId = requestAnimationFrame(animateGlow);
    } else {
      rafId = null;
    }
  }

  window.addEventListener(
    'mousemove',
    (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      glowWrapper.classList.remove('opacity-0');
      glowWrapper.classList.add('opacity-100');
      if (!rafId) {
        rafId = requestAnimationFrame(animateGlow);
      }
    },
    { passive: true }
  );

  document.addEventListener('mouseleave', () => {
    glowWrapper.classList.remove('opacity-100');
    glowWrapper.classList.add('opacity-0');
  });
}
