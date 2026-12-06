// Contadores diarios en D1 (functions/schema.sql). Solo guardan fecha, tipo, clave y cantidad:
// ningún texto del jugador ni de la IA. Jugador y red van como resumen irreversible con sal diaria.

/** Día actual en UTC (AAAA-MM-DD). */
export function dayOf(now) {
  return new Date(now).toISOString().slice(0, 10);
}

/** Resumen irreversible (SHA-256 con sal diaria) de un identificador. */
export async function digest(value, day, salt = '') {
  const data = new TextEncoder().encode(`${salt}|${day}|${value}`);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(hash)].slice(0, 16).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function readCount(db, day, tipo, clave = '') {
  const row = await db.prepare('SELECT cantidad FROM uso_diario WHERE dia = ? AND tipo = ? AND clave = ?').bind(day, tipo, clave).first();
  return Number(row?.cantidad ?? 0);
}

export async function bump(db, day, tipo, clave = '') {
  await db.prepare('INSERT INTO uso_diario (dia, tipo, clave, cantidad) VALUES (?, ?, ?, 1) ON CONFLICT (dia, tipo, clave) DO UPDATE SET cantidad = cantidad + 1').bind(day, tipo, clave).run();
}

/** Borra los contadores de días anteriores. */
export async function purgeOld(db, day) {
  await db.prepare('DELETE FROM uso_diario WHERE dia < ?').bind(day).run();
}
