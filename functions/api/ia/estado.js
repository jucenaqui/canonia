// Función de Cloudflare Pages: GET /api/ia/estado. Dice si hay IA disponible hoy.
import { handleStatusRequest, json } from '../../_lib/ia-core.js';

export const onRequestGet = ({ request, env }) => handleStatusRequest(request, env);
export const onRequest = () => json({ disponible: false }, 405);
