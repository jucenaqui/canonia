// Selector del diseño de los puestos de nicho de la zona 2 (solo presentación).
// Por defecto (`modelo`): el modelo 3D `puesto` (si no carga, queda el puesto hecho con código).
// `?puesto=codigo`: respaldo, el puesto hecho con código. Lógica pura, sin three.js ni DOM, para poder probarla.

export const STALL_MODEL_NAME = 'puesto';
/** Alto total del modelo puesto en la escena (m) y mitad del lado de su caja sólida: la base redonda mide 2,2 m. */
export const STALL_MODEL_HEIGHT = 2.3;
export const STALL_MODEL_SOLID = 1.0;

/** @param {string | null | undefined} search Cadena de consulta de la URL (p. ej. location.search). */
export function stallVariantFromSearch(search) {
  try {
    const value = new URLSearchParams(String(search ?? '')).get('puesto');
    return value === 'codigo' ? 'codigo' : 'modelo';
  } catch { return 'modelo'; }
}

/** Copia del objeto con el modelo que toca según la variante: solo cambia los puestos (`kind: 'stall'`). */
export function applyStallVariant(spec, variant) {
  if (!spec || spec.kind !== 'stall') return spec;
  const { model, tint, ...rest } = spec; // el modelo nuevo es blanco con cian: no se pinta con el color del nicho
  return variant === 'codigo' ? rest : { ...rest, model: STALL_MODEL_NAME, height: STALL_MODEL_HEIGHT, solid: STALL_MODEL_SOLID };
}
