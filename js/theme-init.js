/*
 * Applies the saved theme and season before the page paints, so there is no
 * flash of the wrong colours. Loaded as a classic (non-module) script in <head>.
 * Keys must match js/core/preferences.js.
 */
(function () {
  var root = document.documentElement;
  function read(key) {
    try { return JSON.parse(localStorage.getItem('byabereyehe:' + key)); } catch (e) { return null; }
  }
  var theme = read('theme');
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  var season = read('season');
  if (season !== 'normal' && season !== 'festive') season = 'festive';
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-season', season);
})();
