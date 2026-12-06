// Verificación del token de Cloudflare Access (cabecera Cf-Access-Jwt-Assertion), FR-013.
// RS256 con Web Crypto, sin dependencias. Claves públicas en
// https://<equipo>.cloudflareaccess.com/cdn-cgi/access/certs ({ keys: [JWK con kid], ... }).
// Se comprueban: firma, kid, `aud` (contiene la audiencia de la aplicación), `iss` (el dominio del equipo),
// `exp` y `nbf`. Sin ACCESS_EQUIPO o ACCESS_AUD configurados, nunca se da acceso.

const CERTS_MS = 10 * 60_000;
const certsCache = new Map(); // url -> { at, keys }

const TEAM = /^[a-z0-9][a-z0-9-]{0,62}$/i;

function b64urlBytes(text) {
  const b64 = text.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(text.length / 4) * 4, '=');
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}
const b64urlJson = (text) => JSON.parse(new TextDecoder().decode(b64urlBytes(text)));

async function certsOf(team, fetchFn, now, force = false) {
  const url = `https://${team}.cloudflareaccess.com/cdn-cgi/access/certs`;
  const hit = certsCache.get(url);
  if (!force && hit && now - hit.at < CERTS_MS && now >= hit.at) return hit.keys;
  const res = await fetchFn(url);
  if (!res?.ok) throw new Error('certs');
  const keys = (await res.json())?.keys;
  if (!Array.isArray(keys)) throw new Error('certs');
  certsCache.set(url, { at: now, keys });
  return keys;
}

/** ¿El pedido trae un token de Access válido para este equipo y esta aplicación? Nunca lanza. */
export async function hasAccess(request, env = {}, { fetchFn = globalThis.fetch, now = Date.now() } = {}) {
  try {
    const team = String(env.ACCESS_EQUIPO ?? '').trim();
    const aud = String(env.ACCESS_AUD ?? '').trim();
    if (!TEAM.test(team) || !aud) return false;
    const token = request.headers.get('cf-access-jwt-assertion');
    const parts = String(token ?? '').split('.');
    if (parts.length !== 3 || parts.some((p) => !p)) return false;
    const header = b64urlJson(parts[0]);
    if (header?.alg !== 'RS256' || typeof header.kid !== 'string') return false;

    let jwk = (await certsOf(team, fetchFn, now)).find((k) => k?.kid === header.kid);
    if (!jwk) jwk = (await certsOf(team, fetchFn, now, true)).find((k) => k?.kid === header.kid); // rotación de claves
    if (!jwk || jwk.kty !== 'RSA') return false;

    const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e, alg: 'RS256', ext: true },
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlBytes(parts[2]), new TextEncoder().encode(`${parts[0]}.${parts[1]}`));
    if (!valid) return false;

    const claims = b64urlJson(parts[1]);
    const seconds = Math.floor(now / 1000);
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (!audiences.includes(aud)) return false;
    if (claims.iss !== `https://${team}.cloudflareaccess.com`) return false;
    if (typeof claims.exp !== 'number' || claims.exp <= seconds) return false;
    if (claims.nbf !== undefined && (typeof claims.nbf !== 'number' || claims.nbf > seconds + 60)) return false;
    return true;
  } catch {
    return false;
  }
}
