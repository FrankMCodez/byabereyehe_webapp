/**
 * Page bootstrap shared by every page:
 *   1. render header and footer
 *   2. check the current role may open this page
 * Usage in a page module:
 *   import { initPage } from '../app.js';
 *   if (initPage('events')) { ...page code... }
 */
import { ROUTES, url } from './core/router.js';
import { canAccess, rolesFor } from './core/access.js';
import { getRole } from './core/preferences.js';
import { html, render } from './core/dom.js';
import { renderHeader } from './components/header.js';
import { renderFooter } from './components/footer.js';
import { emptyState } from './components/empty-state.js';

export function initPage(name) {
  renderHeader(name);
  renderFooter();

  const route = ROUTES[name];
  if (route && !canAccess(route.access, getRole())) {
    render(document.getElementById('main'), emptyState({
      title: `🔒 ${route.title} is for ${rolesFor(route.access).join(', ')}`,
      text: 'Your current role can\'t open this page. While sign-in is in development, use the Role switcher at the top to preview it.',
      action: html`<a class="btn btn-amber" href="${url('home')}">Back to Discover</a>`,
    }));
    return false;
  }
  return true;
}
