/**
 * Short status messages at the bottom of the screen.
 * Needs <div class="toast" id="toast" role="status" aria-live="polite"></div> in the page.
 */
let timer;

export function toast(message, duration = 2600) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('show'), duration);
}
