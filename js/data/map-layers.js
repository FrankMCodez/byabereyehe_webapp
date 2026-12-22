/**
 * Map overlay data. These are SAMPLE layers drawn by hand for layout and
 * design work — replace with live transit/traffic feeds when available.
 */
export const KIGALI_CENTER = [-1.9441, 30.0619];

export const AREAS = Object.freeze({
  CBD: [-1.9403, 30.0588],
  Kimihurura: [-1.9582, 30.0781],
  Kacyiru: [-1.9352, 30.0753],
  Remera: [-1.9561, 30.1072],
  Kicukiro: [-1.9762, 30.1041],
  Nyamirambo: [-1.9783, 30.0402],
});

export const TILE_LAYERS = Object.freeze({
  streets: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
  },
  imagery: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  },
  places: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: '© Esri',
  },
});

export const TRANSIT = {
  routes: [
    { color: '#2563eb', points: [AREAS.Nyamirambo, AREAS.CBD, AREAS.Kacyiru, AREAS.Remera] },
    { color: '#9333ea', points: [AREAS.Kicukiro, AREAS.Kimihurura, AREAS.CBD] },
  ],
};

export const TRAFFIC = {
  segments: [
    { status: 'flowing', color: '#22c55e', points: [[-1.9403, 30.0380], [-1.9403, 30.0588], [-1.9410, 30.0750]] },
    { status: 'slow', color: '#f59e0b', points: [[-1.9410, 30.0750], [-1.9490, 30.0950], [-1.9561, 30.1072]] },
    { status: 'busy', color: '#ef4444', points: [[-1.9582, 30.0781], [-1.9660, 30.0920], [-1.9762, 30.1041]] },
    { status: 'flowing', color: '#22c55e', points: [[-1.9783, 30.0402], [-1.9580, 30.0520], [-1.9403, 30.0588]] },
  ],
  labels: [
    { at: [-1.9403, 30.0470], text: 'Flowing' },
    { at: [-1.9490, 30.0950], text: 'Slow' },
    { at: [-1.9660, 30.0920], text: 'Busy' },
  ],
};

export const WALK = {
  paths: [
    [[-1.9441, 30.0572], [-1.9480, 30.0595], [-1.9521, 30.0619]],
    [[-1.9521, 30.0619], [-1.9555, 30.0700], [-1.9582, 30.0781]],
    [[-1.9403, 30.0588], [-1.9375, 30.0660], [-1.9352, 30.0753]],
  ],
  labels: [
    { at: [-1.9480, 30.0595], text: '🚶 8 min walk' },
    { at: [-1.9555, 30.0700], text: '🚶 12 min walk' },
    { at: [-1.9375, 30.0660], text: '🚶 15 min walk' },
  ],
};

export const BIKING = {
  lanes: [
    { color: '#14b8a6', weight: 6, points: [[-1.9273, 30.1098], [-1.9352, 30.0950], [-1.9403, 30.0800], [-1.9403, 30.0588]] },
    { color: '#2dd4bf', weight: 5, points: [[-1.9783, 30.0402], [-1.9600, 30.0600], [-1.9582, 30.0781]] },
  ],
  points: [[-1.9352, 30.0950], [-1.9582, 30.0781]],
  labels: [
    { at: [-1.9403, 30.0800], text: '🚲 Bike lane' },
    { at: [-1.9582, 30.0781], text: '🚲 Bike point' },
    { at: [-1.9352, 30.0950], text: '🚲 10 min ride' },
  ],
};
