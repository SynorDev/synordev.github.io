/**
 * Locks background page scrolling while a modal is open,
 * preventing mobile touch-scroll from moving the underlying page.
 */
export function lockBodyScroll() {
  document.documentElement.classList.add('overflow-hidden');
  document.body.classList.add('overflow-hidden');
}

export function unlockBodyScroll() {
  document.documentElement.classList.remove('overflow-hidden');
  document.body.classList.remove('overflow-hidden');
}
