import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import maplibregl, { type Map as MlMap, type Marker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

/**
 * TimeWalk's living map: the land drawn from the app's own shapes (land, lakes, rivers), real relief
 * from open elevation tiles (3D on desktop, flat and light on phones), the powers of the day shaded
 * in, journeys that draw themselves stop by stop, and places as pins with their names.
 *
 * Elevation: AWS Terrain Tiles (Mapzen terrarium; SRTM, GMTED, ETOPO1), free for any use with credit.
 */

const TERRAIN = 'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png';

export interface StageRoute {
  id: string;
  coords: [number, number][];
  /** How far it's drawn: 0 (not at all) .. coords.length - 1 (to the last stop); fractions draw part of a leg */
  progress: number;
  active?: boolean;
}

export interface StagePin {
  id: string;
  lng: number;
  lat: number;
  label: string;
  /** Lit (reached in the story) or dim (still ahead) */
  lit?: boolean;
  active?: boolean;
  /** Shown on hover: the place today */
  photo?: string;
  /** "You" on a journey you're walking with your reading */
  you?: boolean;
}

export interface StagePower {
  id: string;
  name: string;
  ring: [number, number][];
}

export interface StageMapHandle {
  flyTo: (o: { center: [number, number]; zoom?: number; pitch?: number; bearing?: number; duration?: number; padding?: { top?: number; right?: number; bottom?: number; left?: number } }) => void;
}

interface Props {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  /** Real 3D relief (desktop); otherwise flat */
  terrain3d: boolean;
  routes: StageRoute[];
  pins: StagePin[];
  powers: StagePower[];
  onPin?: (id: string) => void;
  className?: string;
}

const COLORS = {
  sea: '#0b1622',
  land: '#3a2f24',
  landEdge: '#5b4a37',
  lake: '#12263a',
  river: '#2c4a66',
  power: '#d9ae7a',
  route: '#f5dfb8',
};

let basemap: Promise<{ land: GeoJSON.FeatureCollection; lakes: GeoJSON.FeatureCollection; rivers: GeoJSON.FeatureCollection } | null> | null = null;
const loadBasemap = () =>
  (basemap ??= fetch(`${import.meta.env.BASE_URL}data/bible-geo/basemap-detail.json`)
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null));

/** The route drawn up to `progress` (whole legs, then part of the next) */
function partial(coords: [number, number][], progress: number): [number, number][] {
  if (coords.length < 2 || progress <= 0) return coords.slice(0, 1);
  const whole = Math.min(Math.floor(progress), coords.length - 1);
  const out = coords.slice(0, whole + 1);
  const t = progress - whole;
  if (t > 0 && whole < coords.length - 1) {
    const [a, b] = [coords[whole], coords[whole + 1]];
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

const lineFC = (routes: StageRoute[], drawn: Record<string, number>): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: routes.map(rt => ({ type: 'Feature', properties: { id: rt.id, active: rt.active ? 1 : 0 }, geometry: { type: 'LineString', coordinates: partial(rt.coords, drawn[rt.id] ?? 0) } })),
});

export const StageMap = forwardRef<StageMapHandle, Props>(function StageMap({ center, zoom, pitch, bearing, terrain3d, routes, pins, powers, onPin, className = '' }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MlMap | null>(null);
  const [ready, setReady] = useState(false);
  const markers = useRef(new Map<string, { m: Marker; el: HTMLDivElement }>());
  const drawn = useRef<Record<string, number>>({});
  const onPinRef = useRef(onPin);
  onPinRef.current = onPin;

  useImperativeHandle(ref, () => ({
    flyTo: o =>
      map.current?.flyTo({
        center: o.center,
        zoom: o.zoom ?? map.current.getZoom(),
        pitch: o.pitch ?? map.current.getPitch(),
        bearing: o.bearing ?? map.current.getBearing(),
        duration: o.duration ?? 2600,
        essential: true,
        curve: 1.3,
        // Frame it in the open part of the map (beside the story)
        padding: { top: 0, right: 0, bottom: 0, left: 0, ...o.padding },
      }),
  }));

  // The map, once
  useEffect(() => {
    if (!box.current) return;
    const m = new maplibregl.Map({
      container: box.current,
      center,
      zoom,
      pitch: terrain3d ? pitch : 0,
      bearing: terrain3d ? bearing : 0,
      maxPitch: 70,
      attributionControl: false,
      style: {
        version: 8,
        sources: {},
        layers: [{ id: 'sea', type: 'background', paint: { 'background-color': COLORS.sea } }],
      },
    });
    m.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Terrain: AWS Terrain Tiles (SRTM, GMTED, ETOPO1) · Places: OpenBible.info (CC BY) · Land: Natural Earth' }), 'bottom-right');
    if (!terrain3d) m.dragRotate.disable();
    map.current = m;
    if (import.meta.env.DEV) (window as unknown as { __twMap?: MlMap }).__twMap = m;
    m.on('load', async () => {
      const base = await loadBasemap();
      if (base) {
        m.addSource('land', { type: 'geojson', data: base.land });
        m.addSource('lakes', { type: 'geojson', data: base.lakes });
        m.addSource('rivers', { type: 'geojson', data: base.rivers });
        m.addLayer({ id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': COLORS.land } });
        m.addLayer({ id: 'land-edge', type: 'line', source: 'land', paint: { 'line-color': COLORS.landEdge, 'line-width': 0.6, 'line-opacity': 0.7 } });
      }
      // Real relief: hillshade everywhere, true 3D on desktop
      m.addSource('dem', { type: 'raster-dem', tiles: [TERRAIN], tileSize: 256, encoding: 'terrarium', maxzoom: 12 });
      m.addLayer({
        id: 'hillshade',
        type: 'hillshade',
        source: 'dem',
        paint: { 'hillshade-exaggeration': 0.55, 'hillshade-shadow-color': '#1a120b', 'hillshade-highlight-color': '#a88f6c', 'hillshade-accent-color': '#2a2017' },
      });
      if (base) {
        m.addLayer({ id: 'lakes', type: 'fill', source: 'lakes', paint: { 'fill-color': COLORS.lake } });
        m.addLayer({ id: 'rivers', type: 'line', source: 'rivers', paint: { 'line-color': COLORS.river, 'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.6, 9, 2] } });
      }
      if (terrain3d) m.setTerrain({ source: 'dem', exaggeration: 1.5 });
      m.setSky?.({ 'sky-color': '#1b2a3a', 'horizon-color': '#6b5a48', 'fog-color': '#2a2420', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.4 } as never);

      m.addSource('powers', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'powers', type: 'fill', source: 'powers', paint: { 'fill-color': COLORS.power, 'fill-opacity': 0.1 } });
      m.addLayer({ id: 'powers-edge', type: 'line', source: 'powers', paint: { 'line-color': COLORS.power, 'line-width': 1, 'line-opacity': 0.45, 'line-dasharray': [3, 2] } });

      m.addSource('routes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'routes-glow', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': COLORS.route, 'line-width': ['case', ['==', ['get', 'active'], 1], 9, 6], 'line-opacity': 0.12, 'line-blur': 4 } });
      m.addLayer({ id: 'routes', type: 'line', source: 'routes', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': COLORS.route, 'line-width': ['case', ['==', ['get', 'active'], 1], 2.6, 1.6], 'line-opacity': ['case', ['==', ['get', 'active'], 1], 0.95, 0.5] } });
      setReady(true);
    });
    return () => {
      markers.current.forEach(({ m: mk }) => mk.remove());
      markers.current.clear();
      m.remove();
      map.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The powers of the day
  useEffect(() => {
    const src = ready ? (map.current?.getSource('powers') as maplibregl.GeoJSONSource | undefined) : undefined;
    src?.setData({ type: 'FeatureCollection', features: powers.map(p => ({ type: 'Feature', properties: { name: p.name }, geometry: { type: 'Polygon', coordinates: [p.ring] } })) });
  }, [ready, powers]);

  // Journeys: each one draws (or undraws) smoothly to its progress
  useEffect(() => {
    if (!ready) return;
    const src = map.current?.getSource('routes') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    let raf = 0;
    const start = performance.now();
    const from = { ...drawn.current };
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1400);
      const ease = 1 - Math.pow(1 - t, 3);
      for (const rt of routes) drawn.current[rt.id] = (from[rt.id] ?? 0) + (rt.progress - (from[rt.id] ?? 0)) * ease;
      src.setData(lineFC(routes, drawn.current));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, routes]);

  // Places as pins (page elements, so names need no map font service)
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const keep = new Set(pins.map(p => p.id));
    for (const [id, { m: mk }] of markers.current) if (!keep.has(id)) (mk.remove(), markers.current.delete(id));
    for (const p of pins) {
      let entry = markers.current.get(p.id);
      if (!entry) {
        const el = document.createElement('div');
        el.className = 'tw-pin';
        el.dataset.lng = String(p.lng);
        el.dataset.lat = String(p.lat);
        el.innerHTML = `<span class="tw-pin-dot"></span><span class="tw-pin-label"></span>${p.photo ? `<img class="tw-pin-photo" alt="" loading="lazy" />` : ''}`;
        // Named by its place (MapLibre would otherwise call every pin "Map marker"),
        // reachable with Tab and opened with Enter or Space like any button
        el.setAttribute('role', 'button');
        el.setAttribute('aria-label', p.label);
        el.tabIndex = 0;
        el.addEventListener('click', e => {
          e.stopPropagation();
          onPinRef.current?.(p.id);
        });
        el.addEventListener('keydown', e => {
          if (e.key !== 'Enter' && e.key !== ' ') return;
          e.preventDefault();
          e.stopPropagation();
          onPinRef.current?.(p.id);
        });
        const mk = new maplibregl.Marker({ element: el, anchor: 'bottom' }).setLngLat([p.lng, p.lat]).addTo(m);
        entry = { m: mk, el };
        markers.current.set(p.id, entry);
      }
      const { el } = entry;
      (el.querySelector('.tw-pin-label') as HTMLElement).textContent = p.label;
      el.setAttribute('aria-label', p.label);
      el.setAttribute('aria-pressed', p.active ? 'true' : 'false');
      const img = el.querySelector('.tw-pin-photo') as HTMLImageElement | null;
      if (img && p.photo && img.dataset.src !== p.photo) img.dataset.src = p.photo;
      el.dataset.lit = p.lit ? '1' : '0';
      el.dataset.active = p.active ? '1' : '0';
      el.dataset.you = p.you ? '1' : '0';
      if (p.you) entry.m.setLngLat([p.lng, p.lat]);
      el.onmouseenter = () => img && !img.src && img.dataset.src && (img.src = img.dataset.src);
    }
  }, [ready, pins]);

  return <div ref={box} className={`tw-stage-map ${className}`} />;
});
