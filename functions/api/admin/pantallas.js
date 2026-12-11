// Función de Cloudflare Pages: /api/admin/pantallas?lugar= (protegida con Cloudflare Access).
import { handleAdminScreens } from '../../_lib/anuncios-api.js';

export const onRequest = ({ request, env }) => handleAdminScreens(request, env);
