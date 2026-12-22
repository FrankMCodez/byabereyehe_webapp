/**
 * Public Ride Me Home page. Guests see how it works and get a fare estimate;
 * requesting a ride signs them in and continues on their Rides page.
 * Signed-in General users go straight to their Rides page (keeping ?from / ?to).
 */
import { initPage } from '../app.js';
import { html, render, $ } from '../core/dom.js';
import { url, param } from '../core/router.js';
import { currentUser } from '../services/auth.js';
import { rideFormFields, bindRideForm } from '../components/ride-form.js';

function main() {
  const user = currentUser();
  const prefill = { from: param('from') || '', to: param('to') || '' };
  if (user && user.role === 'user') { window.location.replace(url('user/rides', prefill)); return; }
  if (!initPage('ride')) return;

  render($('#ride-fields'), rideFormFields(prefill));
  render($('#ride-cta'), user
    ? html`<p class="small">Rides are requested from a General user account — use <b>Switch role (demo)</b> at the top.</p>`
    : html`<p class="small">You'll sign in (demo) and confirm the request on your Rides page.</p>`);
  const form = $('#ride-form');
  bindRideForm(form, {
    onSubmit(data) {
      if (user) return;
      window.location.href = url('login', { next: url('user/rides', { from: data.from, to: data.to }) });
    },
  });
}

main();
