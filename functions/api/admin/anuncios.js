// Función de Cloudflare Pages: /api/admin/anuncios (protegida con Cloudflare Access).
import { handleAdminAds } from '../../_lib/anuncios-api.js';

export const onRequest = ({ request, env }) => handleAdminAds(request, env);
