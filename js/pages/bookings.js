/**
 * Public Bookings page. Signed-in General users are sent to My bookings in
 * their area; everyone else is invited to sign in.
 */
import { initPage } from '../app.js';
import { html, render, $ } from '../core/dom.js';
import { url } from '../core/router.js';
import { currentUser } from '../services/auth.js';
import { emptyState } from '../components/empty-state.js';

function main() {
  const user = currentUser();
  if (user && user.role === 'user') { window.location.replace(url('user/bookings')); return; }
  if (!initPage('bookings')) return;
  render($('#booking-list'), user
    ? emptyState({ title: 'Bookings live in General user accounts', text: 'Use Switch role (demo) at the top to book as a General user.' })
    : emptyState({
      title: 'Sign in to see your bookings',
      text: 'Your tickets, table requests, booking codes and receipts are kept in your account.',
      action: html`<a class="btn btn-amber" href="${url('login', { next: url('user/bookings') })}">🔑 Sign in (demo)</a>`,
    }));
}

main();
