// Función de Cloudflare Pages: GET /api/admin/uso-hoy (protegida con Cloudflare Access).
import { handleUsageRequest } from '../../_lib/admin.js';

export const onRequest = ({ request, env }) => handleUsageRequest(request, env);
