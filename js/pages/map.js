/**
 * Map: Leaflet map of venues with streets / satellite base maps, sample detail
 * layers (transit, traffic, walking, biking), a street preview and directions.
 * Leaflet is loaded by pages/map.html as the global `L`.
 * ?venue=<id> opens with that venue selected.
 */
import { initPage } from '../app.js';
import { html, render, onAction, $, $$ } from '../core/dom.js';
import { url, param, setParams } from '../core/router.js';
import { toast } from '../components/toast.js';
import { listVenues } from '../services/venues.js';
import { listEvents, isPast } from '../services/events.js';
import { KIGALI_CENTER, AREAS, TILE_LAYERS, TRANSIT, TRAFFIC, WALK, BIKING } from '../data/map-layers.js';

const state = { base: 'streets', layers: { transit: false, traffic: false, walk: false, biking: false }, venueId: null, preview: false };
let map = null;
let bases = {};
let overlays = {};
let venues = [];
let events = [];
let tiles = { loaded: 0, errors: 0 };

/* ---------- Leaflet setup ---------- */

function showFallback(show) {
  $('#map-fallback').classList.toggle('show', show);
}

function watch(layer) {
  layer.on('tileload', () => { tiles.loaded += 1; tiles.errors = 0; showFallback(false); });
  layer.on('tileerror', () => { tiles.errors += 1; if (tiles.errors >= 6 && tiles.loaded === 0) showFallback(true); });
  return layer;
}

const tile = (key) => watch(window.L.tileLayer(TILE_LAYERS[key].url, { maxZoom: 19, attribution: TILE_LAYERS[key].attribution }));

const label = (at, text, cls = '') => window.L.marker(at, {
  interactive: false,
  icon: window.L.divIcon({ className: '', html: `<span class="leaflet-layer-label ${cls}">${text}</span>`, iconSize: null, iconAnchor: [0, 0] }),
});

const stop = (at, color) => window.L.circleMarker(at, { radius: 6, color, weight: 3, fillColor: '#fff', fillOpacity: 1 });

function buildOverlays() {
  const L = window.L;
  const transit = L.layerGroup();
  TRANSIT.routes.forEach((r) => {
    transit.addLayer(L.polyline(r.points, { color: r.color, weight: 5, opacity: 0.9 }));
    r.points.forEach((p) => transit.addLayer(stop(p, r.color)));
  });
  Object.entries(AREAS).forEach(([name, at]) => transit.addLayer(label(at, `🚌 ${name}`)));

  const traffic = L.layerGroup();
  TRAFFIC.segments.forEach((s) => traffic.addLayer(L.polyline(s.points, { color: s.color, weight: 9, opacity: 0.9 })));
  TRAFFIC.labels.forEach((l) => traffic.addLayer(label(l.at, l.text)));

  const walk = L.layerGroup();
  WALK.paths.forEach((p) => walk.addLayer(L.polyline(p, { color: '#f59e0b', weight: 4, dashArray: '2 9', lineCap: 'round', opacity: 0.95 })));
  WALK.labels.forEach((l) => walk.addLayer(label(l.at, l.text)));

  const biking = L.layerGroup();
  BIKING.lanes.forEach((b) => biking.addLayer(L.polyline(b.points, { color: b.color, weight: b.weight, opacity: 0.95 })));
  BIKING.points.forEach((p) => biking.addLayer(stop(p, '#0f766e')));
  BIKING.labels.forEach((l) => biking.addLayer(label(l.at, l.text, 'bike')));

  return { transit, traffic, walk, biking };
}

function initMap() {
  if (typeof window.L === 'undefined') { showFallback(true); return; }
  const L = window.L;
  map = L.map('mapBox', { zoomControl: true, attributionControl: true }).setView(KIGALI_CENTER, 12);
  map.attributionControl.setPrefix(false);
  bases = { streets: tile('streets'), satellite: L.layerGroup([tile('imagery'), tile('places')]) };
  bases[state.base].addTo(map);
  overlays = buildOverlays();

  venues.forEach((v, i) => {
    const icon = L.divIcon({ className: 'leaflet-pin-wrap', html: `<span class="leaflet-pin${i % 2 ? ' alt' : ''}">${v.short}</span>`, iconSize: null, iconAnchor: [0, 0] });
    L.marker([v.lat, v.lng], { icon, title: `${v.name} (approximate location)`, keyboard: true })
      .on('click', () => selectVenue(v.id))
      .addTo(map);
  });
  setTimeout(() => { if (tiles.loaded === 0) showFallback(true); }, 7000);
}

/* ---------- Controls ---------- */

function setBase(base) {
  state.base = base;
  $$('[data-action="base"]').forEach((b) => {
    const on = b.dataset.value === base;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  if (map) {
    tiles.errors = 0;
    Object.entries(bases).forEach(([key, layer]) => {
      if (key === base) { if (!map.hasLayer(layer)) layer.addTo(map); } else if (map.hasLayer(layer)) map.removeLayer(layer);
    });
  }
  renderLegend();
}

function setLayer(key, on) {
  state.layers[key] = on;
  const chip = $(`[data-action="layer"][data-value="${key}"]`);
  if (chip) chip.setAttribute('aria-pressed', on ? 'true' : 'false');
  if (map) {
    if (on && !map.hasLayer(overlays[key])) overlays[key].addTo(map);
    if (!on && map.hasLayer(overlays[key])) map.removeLayer(overlays[key]);
  }
  renderLegend();
}

function renderLegend() {
  const item = (swatch, text) => html`<span class="legend-item">${swatch} ${text}</span>`;
  const dot = (c) => html`<span class="legend-dot" style="background:${c}"></span>`;
  const line = (bg) => html`<span class="legend-line" style="background:${bg}"></span>`;
  const items = [
    state.base === 'satellite'
      ? item(dot('#65a30d'), 'Satellite — Esri World Imagery · Esri, Maxar, Earthstar Geographics, GIS User Community')
      : item(dot('#aad3df'), 'Streets — © OpenStreetMap contributors'),
  ];
  if (state.layers.transit) items.push(item(line('#2563eb'), 'Bus routes (sample)'), item(dot('#2563eb'), 'Bus stops'));
  if (state.layers.traffic) items.push(item(dot('#22c55e'), 'Flowing'), item(dot('#f59e0b'), 'Slow'), item(dot('#ef4444'), 'Busy (sample traffic)'));
  if (state.layers.walk) items.push(item(line('repeating-linear-gradient(90deg,#f59e0b 0 4px,transparent 4px 8px)'), 'Walking paths and times (sample)'));
  if (state.layers.biking) items.push(item(line('#14b8a6'), 'Bike lanes (sample)'));
  render($('#map-legend'), items);
}

/* ---------- Venue info, directions, street preview ---------- */

const DIRECTIONS = {
  walk: (v) => `About 12 min on foot to ${v.name} along the dotted paths.`,
  biking: (v) => `About 10 min by bike to ${v.name} using the bike lanes shown.`,
  transit: (v) => `Bus from the stop nearest ${v.area} towards the CBD — stops are shown on the map.`,
};

function selectVenue(id, { pan = true } = {}) {
  const venue = venues.find((v) => v.id === id);
  if (!venue) return;
  state.venueId = id;
  setParams({ venue: id });
  if (map && pan) map.setView([venue.lat, venue.lng], 14);
  const on = events.filter((e) => e.venueId === id && !isPast(e));

  render($('#map-info'), html`
    <h2>📍 ${venue.name}</h2>
    <p class="small">${venue.category} · ${venue.area}<br><i>Approximate, neighbourhood-level position — not an exact address.</i></p>
    <p class="small">${venue.about}</p>
    <p class="small"><b class="text-strong">${on.length ? `${on.length} upcoming:` : 'No upcoming listings'}</b>
      ${on.map((e, i) => html`${i ? ', ' : ' '}<a href="${url('event', { id: e.id })}">${e.title}</a>`)}</p>
    <div class="row" role="group" aria-label="Directions">
      <span class="small text-strong">Directions:</span>
      <button type="button" class="btn btn-outline btn-sm" data-action="directions" data-value="walk">🚶 Walk</button>
      <button type="button" class="btn btn-outline btn-sm" data-action="directions" data-value="biking">🚲 Bike</button>
      <button type="button" class="btn btn-outline btn-sm" data-action="directions" data-value="transit">🚌 Bus</button>
    </div>
    <div id="directions" aria-live="polite"></div>
    <div class="row mt-2">
      <a class="btn btn-amber btn-sm" href="${url('venue', { id })}">Venue profile →</a>
      <button type="button" class="btn btn-outline btn-sm" data-action="preview">👁️ Street preview</button>
      <a class="btn btn-dark btn-sm" href="${url('ride', { from: venue.name })}">🚗 Ride Me Home</a>
    </div>`);
  if (state.preview) renderPreview();
}

function renderVenueList() {
  render($('#venue-list'), venues.map((v) => html`
    <li><button type="button" class="chip" data-action="select-venue" data-value="${v.id}">${v.name}</button></li>`));
}

function renderPreview() {
  const venue = venues.find((v) => v.id === state.venueId) || venues[0];
  state.venueId = venue.id;
  state.preview = true;
  $('[data-action="preview-toggle"]').setAttribute('aria-pressed', 'true');
  render($('#street-preview'), html`
    <div class="streetview-panel" role="region" aria-label="Street preview for ${venue.name}">
      <div class="streetview-scene">
        <svg viewBox="0 0 400 190" preserveAspectRatio="none" style="width:100%;height:190px;display:block" aria-hidden="true"><rect x="0" y="82" width="400" height="108" fill="rgba(0,0,0,.18)"/><rect x="18" y="38" width="72" height="52" fill="#92400e" opacity=".9"/><rect x="105" y="24" width="58" height="66" fill="#78350f" opacity=".85"/><rect x="255" y="30" width="82" height="60" fill="#57534e" opacity=".9"/><rect x="28" y="48" width="12" height="12" fill="#fde68a"/><rect x="48" y="48" width="12" height="12" fill="#fde68a"/><rect x="118" y="36" width="12" height="12" fill="#fef3c7"/><rect x="275" y="42" width="14" height="12" fill="#fde68a"/><polygon points="150,190 250,190 215,92 185,92" fill="#1c1917" opacity=".75"/><polygon points="198,190 202,190 201,92 199,92" fill="#facc15"/><circle cx="355" cy="58" r="16" fill="#16a34a"/><rect x="352" y="70" width="5" height="22" fill="#78350f"/><circle cx="42" cy="98" r="13" fill="#15803d"/><rect x="40" y="108" width="4" height="16" fill="#78350f"/></svg>
        <span class="map-tag" style="left:10px;top:10px">👁️ Street preview</span>
        <span class="map-tag" style="right:10px;top:10px;left:auto">${venue.area}</span>
      </div>
      <div class="streetview-body">
        <div class="row" style="justify-content:space-between;align-items:flex-start">
          <div>
            <h3 style="margin:0 0 4px;font-size:16px">📍 ${venue.name}</h3>
            <p class="small" style="margin:0">${venue.category} · ${venue.area}<br>Illustration only — street imagery arrives with a maps provider.</p>
          </div>
          <button type="button" class="btn btn-dark btn-sm" data-action="close-preview">✕ Close</button>
        </div>
      </div>
    </div>`);
}

function closePreview() {
  state.preview = false;
  $('[data-action="preview-toggle"]').setAttribute('aria-pressed', 'false');
  render($('#street-preview'), '');
}

/* ---------- Page ---------- */

async function main() {
  if (!initPage('map')) return;
  [venues, events] = await Promise.all([listVenues(), listEvents()]);
  initMap();
  renderLegend();
  renderVenueList();
  const requested = param('venue');
  if (requested && venues.some((v) => v.id === requested)) selectVenue(requested);

  onAction($('#main'), {
    base: (el) => { setBase(el.dataset.value); toast(el.dataset.value === 'satellite' ? '🛰️ Satellite imagery' : 'Street map'); },
    layer: (el) => setLayer(el.dataset.value, el.getAttribute('aria-pressed') !== 'true'),
    'select-venue': (el) => selectVenue(el.dataset.value),
    directions(el) {
      const mode = el.dataset.value;
      setLayer(mode, true);
      const venue = venues.find((v) => v.id === state.venueId);
      render($('#directions'), html`<div class="notice mt-1"><b>Directions to ${venue.name}</b><p class="small" style="margin:4px 0 0">${DIRECTIONS[mode](venue)} Sample route — live directions come with the maps API.</p></div>`);
    },
    preview: () => renderPreview(),
    'preview-toggle': () => (state.preview ? closePreview() : renderPreview()),
    'close-preview': () => closePreview(),
  });
}

main();
