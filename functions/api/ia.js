// Función de Cloudflare Pages: POST /api/ia. La lógica está en functions/_lib/ia-core.js.
import { handleAiRequest, json } from '../_lib/ia-core.js';

export const onRequestPost = ({ request, env }) => handleAiRequest(request, env);
export const onRequest = () => json({ ok: false, motivo: 'rejected' }, 405);
