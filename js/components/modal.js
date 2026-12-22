/**
 * Accessible dialogs built on <dialog>: focus is trapped, Escape closes,
 * focus returns to the opener. Resolves with the chosen action's value
 * ('' when dismissed).
 *
 *   const ok = await confirmAction({ title: 'Cancel booking?', message: '…', confirmLabel: 'Cancel booking', danger: true });
 */
import { html, render } from '../core/dom.js';

export function openModal({ title, body = '', actions = [{ label: 'Close', value: 'close', variant: 'btn-outline' }], onOpen }) {
  return new Promise((resolve) => {
    const opener = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'modal';
    dialog.setAttribute('aria-labelledby', 'modal-title');
    render(dialog, html`
      <form method="dialog" class="modal-inner">
        <div class="modal-head">
          <h2 id="modal-title">${title}</h2>
          <button type="submit" value="" class="icon-btn" aria-label="Close dialog">✕</button>
        </div>
        <div class="modal-body">${body}</div>
        <div class="modal-actions">
          ${actions.map((a) => html`<button type="submit" class="btn ${a.variant || 'btn-amber'}" value="${a.value}">${a.label}</button>`)}
        </div>
      </form>`);
    document.body.appendChild(dialog);
    dialog.addEventListener('close', () => {
      const value = dialog.returnValue;
      dialog.remove();
      if (opener && opener.focus) opener.focus();
      resolve(value);
    });
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(''); }); // backdrop click
    dialog.showModal();
    if (onOpen) onOpen(dialog);
  });
}

export async function confirmAction({ title, message, confirmLabel = 'Confirm', danger = false }) {
  const value = await openModal({
    title,
    body: html`<p>${message}</p>`,
    actions: [
      { label: 'Keep it', value: 'no', variant: 'btn-outline' },
      { label: confirmLabel, value: 'yes', variant: danger ? 'btn-danger' : 'btn-amber' },
    ],
  });
  return value === 'yes';
}
