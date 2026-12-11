// Función de Cloudflare Pages: GET /api/anuncios (pública). La lógica está en functions/_lib/anuncios-api.js.
import { handlePublicList } from '../_lib/anuncios-api.js';

export const onRequest = ({ request, env }) => handlePublicList(request, env);
