// Opacidad de los carteles grandes (sin three.js, para probarla).

const SEE_FROM = 7; const HIDE_BELOW = 3.5; // totalmente visible a 7 m o más de la cámara; invisible a 3,5 m o menos

/** Opacidad del cartel: baja si está cerca de la cámara y si queda entre la cámara y el personaje. Pura, para probarla. */
export function signOpacity({ camera, sign, width, avatar = null }) {
  const dx = sign.x - camera.x; const dy = sign.y - camera.y; const dz = sign.z - camera.z;
  const dist = Math.hypot(dx, dy, dz);
  let k = Math.min(1, Math.max(0, (dist - HIDE_BELOW) / (SEE_FROM - HIDE_BELOW)));
  if (avatar) {
    const ax = avatar.x - camera.x; const ay = avatar.y + 0.9 - camera.y; const az = avatar.z - camera.z;
    const len2 = ax * ax + ay * ay + az * az || 1;
    const t = (dx * ax + dy * ay + dz * az) / len2;
    if (t > 0 && t < 1.05) { // el cartel está del lado de la cámara respecto al personaje
      const px = dx - ax * t; const py = dy - ay * t; const pz = dz - az * t;
      const r = Math.max(0.5, width * 0.6);
      k = Math.min(k, Math.min(1, Math.max(0, (Math.hypot(px, py, pz) - r * 0.6) / (r * 0.6))));
    }
  }
  return k;
}

