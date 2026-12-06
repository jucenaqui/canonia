# Implementation Plan: Servidor con IA por OpenRouter

**Branch**: `claude/project-thread-0ix6j3` | **Date**: 2026-12-05 | **Spec**: `specs/008-servidor-ia/spec.md` (aprobada, D103)

**Status**: Approved (2026-12-05, D104).

## Summary

El juego gana un cuarto modo de IA, **"servidor"**. El navegador le envía al servidor el nombre de la operación y sus datos, nunca un texto para la IA. El servidor arma la instrucción con el **mismo código de instrucciones del juego** (`src/adapters/ai/prompts.js`), se la pide a una IA gratuita de OpenRouter y devuelve el texto. El navegador lo valida como hoy (`validate.js`). Si algo falla, el juego pasa al modo guía.

El juego y el servidor se publican juntos en **Cloudflare Pages**, en la misma dirección (D100): los archivos del juego y, debajo, la ruta `/api/ia`, que es una función de Cloudflare. Al ser la misma dirección, el juego no necesita configurar a dónde llamar y el servidor puede rechazar pedidos que vengan de otros sitios.

## Technical Context

**Language/Version**: JavaScript (ES2022) en módulos, tipos en JSDoc, igual que el resto del juego. El servidor es una función de Cloudflare Pages (`functions/api/ia.js`) en el mismo lenguaje.

**Primary Dependencies**: ninguna nueva dentro del juego ni del servidor. Para publicar se usa la herramienta oficial de Cloudflare (`wrangler`), solo en la computadora de quien publica; no viaja con el juego. OpenRouter se usa con su API web, sin librería.

**Storage**: el juego, igual que hoy (D39), más el consentimiento de IA en el navegador. El servidor no guarda texto del jugador (FR-007). Los contadores diarios de uso van en una base pequeña de Cloudflare (D1), sin texto: fecha, operación, resultado y cantidad.

**Testing**: `node --test`. La función del servidor se prueba llamándola con un pedido falso y un OpenRouter simulado. El adaptador nuevo, con un servidor simulado. Revisión en pantalla de teléfono con el navegador de pruebas.

**Target Platform**: el juego en su propia dirección web (D100), sobre todo en el teléfono. Dentro de Claude no cambia nada.

**Performance Goals**: respuesta de la IA en menos de 15 segundos en condiciones normales (SC-005); tiempo máximo de espera de 30 segundos.

**Constraints**: la clave de OpenRouter solo como secreto de Cloudflare (FR-003); solo modelos gratuitos (`:free`) y solo proveedores que no guardan ni entrenan (D102); la clave con un tope de gasto de 1 dólar en OpenRouter (D105); abrir el juego no avisa a terceros (D65).

**Scale/Scope**: un adaptador nuevo, una función de servidor, una pantalla de aviso, un paso que prepara los archivos para publicar.

## Constitution Check

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. El jugador decide | La IA del servidor solo propone y redacta; la validación y la aprobación siguen en el juego (FR-005). | Cumple |
| II. Fidelidad a la factoría | Las instrucciones son las mismas de hoy: el servidor importa `prompts.js`, no tiene copia propia. | Cumple |
| III. Arquitectura por capas | El adaptador nuevo vive en `adapters/ai/` y cumple `AiPort`. El dominio y la aplicación no saben que existe un servidor. El servidor está fuera de `src/` y solo importa módulos de adaptadores sin estado del navegador. | Cumple |
| IV. Pruebas obligatorias | Pruebas del adaptador, de la función del servidor (rechazos, respaldo de modelos, sin texto guardado) y del paso al modo guía. | Cumple |
| V. Simplicidad tecnológica | Sin dependencias en el juego. El servidor es una sola función. `wrangler` es una herramienta de publicación, no del juego. | Cumple con nota |
| VI. Errores con personaje | Si la IA del servidor falla, PIX lo explica y ofrece el modo guía. | Cumple |
| VII. Idioma | Textos del aviso y de los errores en `content/es.js`. | Cumple |

**Nota sobre D65:** hoy three.js se carga desde `cdn.jsdelivr.net`. En la versión publicada en Cloudflare se sirve desde la misma dirección del juego, para que abrir el juego no avise a nadie más. Dentro de Claude sigue como está.

## Qué se conserva, qué cambia y qué es nuevo

### Se conserva
- `AiPort`, la validación (`validate.js`), las instrucciones (`prompts.js`) y el modo guía (`guide.js`).
- La IA directa dentro de Claude y el modo de demostración para desarrollo.

### Cambia
- `src/application/ports.js`: `AI_MODES` gana `SERVER: 'server'`.
- `src/adapters/ai/claude-sample-adapter.js`: su parte común (pedir texto, validarlo y traducir fallos) pasa a un núcleo compartido `prompt-adapter.js`, que usan el adaptador de Claude y el del servidor. Así no hay dos copias de las mismas reglas.
- `src/main.js`: al elegir el modo, si no está dentro de Claude y la página se sirve desde una dirección web con servidor, consulta `GET /api/ia/estado`. Si responde y el jugador aceptó el aviso, usa el modo servidor; si no aceptó, el modo guía; si no hay servidor (por ejemplo en desarrollo local), el de demostración como hoy.

### Nuevo
- `src/adapters/ai/server-ai-adapter.js`: envía `{ operacion, datos, nueva }` a `POST /api/ia` y traduce las respuestas a los motivos del puerto (`unavailable`, `busy`, `failed`, `cancelled`). Corta a los 30 segundos.
- `functions/api/ia.js` (servidor): acepta solo las operaciones de la lista (opciones, comentario, recomendación, porqué, ficha de "Otra", elementos de zona y revisión), valida la forma de los datos y su tamaño, arma la instrucción con `prompts.js`, llama a OpenRouter con `provider.data_collection: "deny"`, y prueba el siguiente modelo de la lista si el anterior falla o devuelve algo que no pasa la validación. Responde solo el texto.
- `functions/api/ia/estado.js`: dice si hay IA disponible hoy, sin datos del jugador.
- Pantalla de aviso de IA (presentación): qué se envía, a quién (Canonia y OpenRouter) y que no se guarda; botones "Usar la IA" y "Prefiero el modo guía". Se puede cambiar desde la pausa.
- `scripts/build-web.js`: copia a `dist/` solo lo que se publica (`index.html`, `src/`, `assets/` y three.js local). No publica `specs/`, `docs/`, `factoria-aiif/`, `spike/` ni pruebas.
- `wrangler.toml`: nombre del proyecto, carpeta `dist/` y la base D1. Sin secretos.

## Contrato del servidor

`POST /api/ia`

- Pide: `{ "operacion": "proposeOptions" | "commentOnAnswer" | "recommend" | "explainRecommendation" | "explainOther" | "proposeZoneItems" | "reviewWorld", "datos": { ... }, "nueva": true|false, "jugador": "<número al azar>" }`.
- Responde bien: `{ "ok": true, "texto": "..." }`.
- Responde mal: `{ "ok": false, "motivo": "unavailable" | "busy" | "failed" | "rejected" }`. `rejected` es para pedidos con forma inválida; el adaptador lo trata como `failed`.

Reglas: solo `POST` y con el origen del propio juego; cuerpo de 32 KB como máximo; operación desconocida o datos con forma inválida, rechazo sin llamar a OpenRouter (SC-003).

`GET /api/ia/estado` responde `{ "disponible": true|false }`.

## Protección del gasto y del límite diario

- **Clave sin gasto:** la clave de OpenRouter se crea con tope de crédito de 1 dólar (D105) y solo se usan modelos `:free`. Aunque alguien abusara, no hay cobro. Lo único que se puede agotar es el límite diario de usos gratuitos (1.000 al día tras la compra de D101).
- **Por jugador:** el número al azar del navegador y la dirección de la conexión (guardada solo como resumen irreversible) tienen un tope diario de usos, por ejemplo 60. Se cuenta en D1.
- **Total:** al llegar al 95 % del límite diario de la cuenta, `estado` responde "no disponible" y los jugadores pasan al modo guía con aviso de PIX.
- **Ráfagas:** una regla de límite de pedidos por minuto en el panel de Cloudflare (incluida en el plan gratuito).

## Lista de modelos

Variable de Cloudflare `MODELOS`, con modelos gratuitos separados por comas en orden de preferencia. Se cambia desde la página "Ajustes de IA" del panel de administración y se guarda en D1 (D108); `wrangler.toml` solo da los valores por defecto. La lista inicial se elige al construir, probando qué modelos gratuitos sin registro de textos devuelven respuestas que pasan la validación del juego.

## Reparto entre subagentes

| Trabajo | Subagente (modelo) |
|---|---|
| Núcleo compartido, adaptador del servidor, función del servidor, contadores | `backend` (Sonnet) |
| Pantalla de aviso, cambio en la pausa, textos | `frontend` (Sonnet) |
| Elegir modo en `main.js` y `build-web.js` | `arquitecto` (Opus) |
| Revisión de privacidad, rechazos y manejo de la clave | `seguridad` (Opus) |
| Pruebas de aceptación en teléfono | `qa` (Sonnet) |

## Orden de construcción

1. Núcleo compartido y adaptador del servidor, con servidor simulado (sin cuentas reales).
2. Función del servidor y sus pruebas, con OpenRouter simulado.
3. Pantalla de aviso y elección del modo.
4. `build-web.js` y prueba local con la herramienta de Cloudflare.
5. Revisión de seguridad.
6. **Pasos del dueño** (no los puede hacer Claude): crear las cuentas de Cloudflare y OpenRouter, crear la clave con tope de 1 dólar, apagar en OpenRouter el uso de proveedores que guardan textos y pegar la clave como secreto en Cloudflare. Se le darán las instrucciones paso a paso.
7. Publicar en la dirección de Cloudflare y prueba de aceptación en teléfono (SC-001 a SC-005).

## Riesgos

- **Pocos modelos gratuitos sin registro de textos.** Si no hay ninguno que sirva, el juego queda en modo guía. Se revisa al construir y, si pasa, se le presenta al dueño.
- **Los modelos gratuitos cambian.** Se mitiga con la lista de respaldo editable y con la validación del juego.
- **Calidad de las IA gratuitas.** Pueden fallar más la validación que Claude. Se mide en la prueba y se ajusta la lista.
- **Límite de 1.000 usos al día para todos.** Alcanza para pocas decenas de partidas diarias. Si el juego crece, se decide con el dueño (mejora paga, D93).

## Complexity Tracking

Sin violaciones de la constitución que justificar.
