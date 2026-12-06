// Función de Cloudflare Pages: GET y PUT /api/admin/ajustes-ia (protegida con Cloudflare Access).
import { handleSettingsRequest } from '../../_lib/admin.js';

export const onRequest = ({ request, env }) => handleSettingsRequest(request, env);
