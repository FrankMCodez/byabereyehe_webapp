/**
 * Page bootstrap.
 *
 * Public pages:   import { initPage } from '../app.js';  if (initPage('events')) { ... }
 * Role pages:     use initShell() from components/dashboard-shell.js instead.
 *
 * Both run guardRoute(): a visitor who can't open the page is sent to sign in
 * (guests) or to their own dashboard (signed-in users), with a message.
 */
import { ROUTES, url } from './core/router.js';
import { canAccess, rolesWith, homeRoute, ROLES } from './core/access.js';
import { setFlash, consumeFlash } from './core/flash.js';
import { currentUser } from './services/auth.js';
import { isEnabled } from './services/platform.js';
import { renderHeader } from './components/header.js';
import { renderFooter } from './components/footer.js';
import { toast } from './components/toast.js';

/** Is this route's feature switched on? (Super Admin feature flags) */
export function routeEnabled(name) {
  const route = ROUTES[name];
  return !!route && (!route.flag || isEnabled(route.flag));
}

export function guardRoute(name) {
  const route = ROUTES[name];
  if (!route) return true;
  const user = currentUser();
  if (!routeEnabled(name)) {
    setFlash(`${route.title} is switched off right now.`);
    window.location.replace(url(user ? homeRoute(user.role) : 'home'));
    return false;
  }
  if (canAccess(route.access, user)) return true;

  if (!user) {
    setFlash(`Sign in to open ${route.title}.`);
    window.location.replace(url('login', { next: window.location.pathname + window.location.search }));
  } else {
    const who = rolesWith(route.access).join(', ') || 'another role';
    setFlash(`That page is for ${who}. You're signed in as ${ROLES[user.role].label}.`);
    window.location.replace(url(homeRoute(user.role)));
  }
  return false;
}

export function showFlash() {
  const message = consumeFlash();
  if (message) setTimeout(() => toast(message, 4200), 150);
}

export function initPage(name) {
  if (!guardRoute(name)) return false;
  renderHeader(name);
  renderFooter();
  showFlash();
  return true;
}
