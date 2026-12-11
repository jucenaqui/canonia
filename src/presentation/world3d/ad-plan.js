// Plan de las pantallas de anuncio a partir de la lista del servidor (spec 009). Lógica pura, sin three.js ni DOM.
import { adPlace, AD_LIMITS } from './ad-place.js';

/**
 * @param {object} layout
 * @param {{ pantallas?: object[], anuncios?: Record<string, object> } | null | undefined} list
 * @returns {{ id: string, lugar: string, ads: object[], width: number, seconds: number, offset: number, x: number, y: number, z: number, yaw: number }[]}
 */
export function planAds(layout, list) {
  const pantallas = Array.isArray(list?.pantallas) ? list.pantallas : [];
  const plan = [];
  pantallas.forEach((pantalla, i) => {
    const ads = (Array.isArray(pantalla?.anuncios) ? pantalla.anuncios : []).map((id) => (list.anuncios?.[id] ? { id, ...list.anuncios[id] } : null)).filter(Boolean);
    const at = ads.length ? adPlace(layout, pantalla) : null;
    if (!at) return; // sin anuncios o con un lugar que no existe: no hay pantalla
    const raw = Number(pantalla.ancho);
    const width = Number.isFinite(raw) ? Math.min(AD_LIMITS.ANCHO.max, Math.max(AD_LIMITS.ANCHO.min, raw)) : AD_LIMITS.ANCHO.porDefecto;
    plan.push({ id: String(pantalla.id), lugar: pantalla.lugar, ads, width, seconds: Number(pantalla.segundos), offset: i * 3.5, ...at });
  });
  return plan;
}

const inRect = (r, p, m = 0.5) => p.x > r.x - r.w / 2 - m && p.x < r.x + r.w / 2 + m && p.z > r.z - r.d / 2 - m && p.z < r.z + r.d / 2 + m;

/** ¿Está el cuerpo en el lugar de la pantalla? La sala, dentro de ella; una zona, en su puente y dentro de la zona. */
export function adPlaceHasBody(layout, lugar, body) {
  if (!body) return false;
  if (lugar === 'hall') return Math.hypot(body.x - layout.plaza.x, body.z - layout.plaza.z) < layout.plaza.radius + 2;
  if (lugar === 'nicheTower') {
    const annex = layout.zoneAnnexes?.find((a) => a.zoneId === 'niche');
    return Boolean(annex && inRect(annex, body));
  }
  const zone = layout.zones.find((z) => z.id === lugar);
  const bridge = layout.bridges.find((b) => b.to === lugar);
  return Boolean((zone && inRect(zone, body)) || (bridge && inRect(bridge, body)));
}

/** Qué cambia en la escena según las pantallas recibidas (D94). Sin pantallas, todo queda como el juego sin anuncios. */
export function adSceneFlags(plan) {
  const list = Array.isArray(plan) ? plan : [];
  const hall = list.some((p) => p.lugar === 'hall');
  const zones = list.some((p) => p.lugar !== 'hall');
  return { calmBeam: list.length > 0, smallReactor: hall, hideRingHolos: hall, hideZoneHolos: zones };
}
