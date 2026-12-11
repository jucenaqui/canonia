// Función de Cloudflare Pages: GET /api/anuncios/archivo/<id> y /api/anuncios/portada/<id> (públicas).
// Rutas con dos segmentos fijos: un comodín opcional ([[ruta]]) también capturaría /api/anuncios y taparía la lista.
import { handlePublicFile } from '../../../_lib/anuncios-api.js';

export const onRequest = ({ request, env, params }) => handlePublicFile(request, env, params.tipo, params.id);
