# Tasks: Servidor con IA por OpenRouter

**Input**: `specs/008-servidor-ia/spec.md` (D103) y `plan.md` (D104).

**Status**: Draft. Espera la aprobación del dueño.

Formato: `[ID] [P?] [Historia] Descripción — subagente`. `[P]` se puede hacer en paralelo con otras `[P]` de la misma fase.

## Fase 1: Base compartida

- [x] S001 [US1] Añadir `SERVER: 'server'` a `AI_MODES` en `src/application/ports.js` y su prueba de forma del puerto — backend
- [x] S002 [US1] Sacar la parte común de `claude-sample-adapter.js` a `src/adapters/ai/prompt-adapter.js` (pedir texto, validar, traducir fallos). Las pruebas actuales del adaptador de Claude deben seguir pasando sin cambios — backend
- [x] S003 [US1] Prueba de arquitectura: `functions/` solo puede importar de `src/adapters/ai/prompts.js` y `validate.js`, nunca de presentación ni del navegador — arquitecto

## Fase 2: Adaptador del servidor (US1, US2)

- [x] S004 [P] [US1] `src/adapters/ai/server-ai-adapter.js` sobre el núcleo compartido: `POST /api/ia` con `{ operacion, datos, nueva, jugador }`, corte a los 30 segundos — backend
- [x] S005 [P] [US2] Traducir respuestas y fallos del servidor a los motivos del puerto (`unavailable`, `busy`, `failed`, `cancelled`); `rejected` cuenta como `failed` — backend
- [x] S006 [US1, US2] Pruebas del adaptador con un servidor simulado: respuesta válida, respuesta inválida, error, tiempo agotado y cancelación — qa

## Fase 3: Función del servidor (US1, US4)

- [x] S007 [US4] `functions/api/ia.js`: solo `POST`, solo el origen del juego, cuerpo de 32 KB como máximo, lista cerrada de operaciones y validación de la forma de los datos — backend
- [x] S008 [US1] Armar la instrucción con `prompts.js`, llamar a OpenRouter con `provider.data_collection: "deny"` y la lista `MODELOS`, y pasar al siguiente modelo si uno falla o no pasa la validación — backend
- [x] S009 [US4] Contadores diarios en D1 sin texto (fecha, operación, resultado, cantidad), tope por jugador y tope total al 95 % del límite — backend
- [x] S010 [P] [US2] `functions/api/ia/estado.js`: `{ disponible }` según el tope total — backend
- [x] S011 [US4] Pruebas con OpenRouter simulado: rechazo de texto libre y de operaciones desconocidas sin llamar a OpenRouter (SC-003), respaldo de modelos, topes, y que ningún registro guarda texto del jugador (FR-007) — qa

## Fase 4: Aviso y elección del modo (US2, US3)

- [x] S012 [P] [US3] Pantalla de aviso de IA con "Usar la IA" y "Prefiero el modo guía"; textos en `content/es.js`; respuesta guardada en el navegador — frontend
- [x] S013 [P] [US3] Opción en la pausa para cambiar entre IA del servidor y modo guía — frontend
- [x] S014 [US1, US2] `src/main.js`: fuera de Claude consulta `/api/ia/estado`; con servidor y aviso aceptado usa el modo servidor, sin aceptar usa el guía, sin servidor el de demostración — arquitecto
- [x] S015 [US2] Si la IA del servidor falla en una puerta, PIX lo explica y pasa al modo guía sin perder lo aprobado; pruebas de aplicación — backend

## Fase 5: Publicación

- [x] S016 `scripts/build-web.js`: copia a `dist/` solo `index.html`, `src/`, `assets/` y three.js local; prueba de que no copia `specs/`, `docs/`, `factoria-aiif/`, `spike/` ni `tests/` — arquitecto
- [x] S017 three.js servido desde la propia dirección en la versión publicada (D65), sin cambiar la versión dentro de Claude — frontend
- [x] S018 `wrangler.toml` sin secretos y guía para el dueño en `docs/servidor/publicar.md` (cuentas, clave con tope de 1 dólar (D105), ajuste de privacidad en OpenRouter, secreto en Cloudflare, regla de ráfagas) — arquitecto
- [x] S019 Revisión de seguridad: clave, rechazos, privacidad, aviso y registros — seguridad

## Fase 6: Pasos del dueño y prueba final

- [x] S020 **Dueño**: crear las cuentas, la clave y el secreto siguiendo `docs/servidor/publicar.md`
- [x] S021 Elegir la lista inicial de `MODELOS` probando modelos gratuitos sin registro de textos con las operaciones del juego — backend
- [ ] S022 Publicar y prueba de aceptación en teléfono: SC-001 a SC-005 — qa

## Dependencias

Fase 1 antes que todas. Fases 2 y 3 pueden ir en paralelo. Fase 4 necesita la 2. Fase 5 necesita la 3 y la 4. S020 puede hacerse en cualquier momento; S021 y S022 la necesitan.

## Fase 7: Ajustes de IA en el panel de administración (D108)

- [x] S023 Tabla `ajustes` en `functions/schema.sql`; el servidor lee modelos y topes de D1 con los valores de `wrangler.toml` como respaldo — backend
- [x] S024 Verificación de Cloudflare Access (firma de `Cf-Access-Jwt-Assertion` contra el equipo y la audiencia configurados) para todo `/api/admin/` — backend
- [x] S025 `GET` y `PUT /api/admin/ajustes-ia` y `GET /api/admin/uso-hoy`, con validación (solo modelos `:free`, topes en rango) y pruebas — backend
- [x] S026 Página `admin/index.html` "Ajustes de IA", en español, móvil primero: ordenar, añadir y quitar modelos, cambiar topes, ver usos de hoy; el build la copia a `dist/admin/` — frontend
- [x] S027 Guía: proteger `/admin/*` y `/api/admin/*` con Cloudflare Access para el correo del dueño (`docs/servidor/publicar.md`) y revisión de seguridad — seguridad
