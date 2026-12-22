/**
 * Visual booking code built from the booking reference.
 * Decorative placeholder — the real scannable QR comes from the ticketing API.
 */
import { html } from '../core/dom.js';

export function bookingCode(reference) {
  let seed = 0;
  for (const ch of reference) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const cells = Array.from({ length: 36 }, (_, i) => {
    const bit = (seed >>> (i % 30)) & 3;
    return bit === 0 ? 'off' : bit === 1 ? 'accent' : '';
  });
  return html`
    <div class="row">
      <div class="qr" aria-hidden="true">${cells.map((c) => html`<i class="${c}"></i>`)}</div>
      <div>
        <span class="small">Booking reference</span>
        <div class="text-strong" style="font-size:18px;letter-spacing:.04em">${reference}</div>
      </div>
    </div>`;
}
