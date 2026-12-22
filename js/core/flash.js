/**
 * One-time message carried across a redirect (e.g. "That page is for admins").
 * Shown as a toast on the next page, then cleared.
 */
const KEY = 'byabereyehe:flash';

export function setFlash(message) {
  try { sessionStorage.setItem(KEY, message); } catch { /* ignore */ }
}

export function consumeFlash() {
  try {
    const message = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    return message;
  } catch {
    return null;
  }
}
