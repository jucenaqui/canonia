# Implementation Plan: Jefe del Mundo 1 — el Generalista

**Branch**: `010-jefe-mundo-1` | **Date**: 2026-12-17 | **Spec**: [spec.md](spec.md)

**Estado**: aprobado por el dueño (D147), con las recomendaciones P-1 a P-9 aprobadas salvo P-7, cambiado por D146 (los drones de spam se quedan en la pelea, más y más rápidos). La spec está aprobada (D145) y sus marcas pasaron a **[Decidido]**. Siguiente fase: [tasks.md](tasks.md).

**Input**: [spec.md](spec.md) (D145), decisiones D133 a D145, la maqueta jugable (`?jefe=1`, commit 68ece1a), la spec 003 (reglas del jefe), la 004 (FR-034 a FR-038, FR-041), la 006 (motor 3D, fallos, chispas), la 007 (flujo de zonas y "por revisar") y la 008 (servidor de IA). Contratos de base: [005/contracts/puertos.md](../005-version-jugable-minima/contracts/puertos.md), [006/contracts/eventos-3d.md](../006-motor-3d/contracts/eventos-3d.md), [007/contracts/zonas-jugables.md](../007-mundo-1-zonas/contracts/zonas-jugables.md).

## Summary

Pasar el jefe de la maqueta (`?jefe=1`, partida de demostración en memoria, sin guardar y sin IA) al juego real: el Generalista aparece en la sala de PIX Central cuando las cinco piezas están aprobadas y ninguna por revisar; se le vence con tres pisotones (D134, D138); deja 10 chispas (D139); revisa las cinco piezas con la IA del servidor, el modo guía o sin IA; el jugador decide cada aviso ("Corregir" o "Seguir así"), confirma mercados y plataformas, aprueba el resumen (D143) y cierra el mundo: luz completa, cápsula encendida, portal al Mundo 2 en construcción (D136) e Impulso (D135). Todo se guarda y se retoma al recargar (D39).

Enfoque: **la maqueta ya resolvió la parte de juego** (pelea, golpes, figura con el modelo `generalista-pantallas`, Impulso, isla de prueba, pantallas). **El dominio ya tiene las reglas** (`World`, `Observation`). Lo que falta es **la capa de aplicación del encuentro** (un `boss-flow.js` que une dominio, IA y guardado), **la operación de revisión en el servidor y en el modo guía**, **un paso de mercados y plataformas** y **convertir la maqueta en una vista real** que habla con la aplicación solo por eventos y llamadas directas, como las zonas de la 007.

## Technical Context

**Language/Version**: JavaScript (ES2022) en módulos, tipos en JSDoc, HTML y CSS, sin compilación (igual que 005 a 009).

**Primary Dependencies**: three.js 0.160.0 (D50), solo en `presentation/world3d/`. **No se añade ninguna dependencia.**

**Storage**: almacenamiento del navegador detrás de `ProgressStore` (D39). El estado del mundo (`World.toData`) ya se guarda; se añaden la explicación de lo sólido por pieza y, en `world3d`, los golpes dados, la presentación vista y las habilidades (ver "Datos").

**Testing**: `node --test` (hoy 1.021 pruebas: 1.020 pasan y 1 pendiente, la T060 de `tests/application/resume.test.js`, que esta feature cierra). Revisión en tamaño teléfono con el navegador de pruebas y prueba del dueño en su teléfono.

**Target Platform**: canonia.pages.dev y la versión dentro de Claude, sobre todo en el teléfono en vertical (390x844).

**Project Type**: juego web de una sola página con servidor de IA en Cloudflare (008).

**Performance Goals**: 30 cuadros por segundo o más durante la pelea en el teléfono de referencia (SC-012); encuentro completo en menos de 6 minutos sin corregir (SC-005).

**Constraints**: archivo publicado de 16 MB como máximo; el código se junta en un solo archivo al publicar (D125); el modelo `generalista-pantallas.glb` (612 KB) se empaqueta con `scripts/pack-models.js`; la IA solo tras una acción del jugador y con el aviso de IA aceptado (D126); al servidor solo viajan las piezas (FR-038).

**Scale/Scope**: 1 jefe, 1 operación de IA nueva (`reviewWorld`), 1 caso de uso de aplicación nuevo (`boss-flow.js`), 4 pantallas (revisión, mercados y plataformas, resumen, resumen de solo lectura), 22 frases grabadas (12 del Generalista y 10 de PIX), 0 modelos nuevos (el del Generalista ya está, D141).

## Constitution Check

*Se revisa antes de las tareas y de nuevo al cerrar la Fase 1 (base común).*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. El jugador decide | La pelea, la revisión y los avisos no aprueban, cambian ni descartan piezas (FR-009, FR-015). El jefe solo informa; "Seguir así" acepta y "Corregir" lleva al flujo normal de la zona (`zone-flow.js`, única escritura del inventario). El mundo se cierra solo con "Aprobar el resumen" (`World.approveSummary`). Ningún aviso bloquea (FR-022). La pelea no tiene ayuda (D142), pero no decide nada del influencer. | Cumple |
| II. Fidelidad a la factoría | Criterios del validador de nicho de F01 (`WORLD_1_CRITERIA`, 004/FR-035). Las frases nuevas y la lista fija de mercados y plataformas se redactan en `contenido.md` y el PM las revisa contra F01 y la regla anti-garantías de F11 antes de grabar. | Cumple |
| III. Arquitectura por capas | Reglas en `domain/world.js` (ya escritas); el encuentro en `application/boss-flow.js`; la operación de IA en `adapters/ai/` y `functions/`; la pelea pura en `presentation/world3d/boss-math.js` (sin three.js ni DOM, no importa aplicación ni dominio); la vista en `boss-encounter.js`. Solo `main.js` conecta. La prueba de arquitectura se amplía. | Cumple |
| IV. Pruebas obligatorias | Pruebas antes del código para: inventario idéntico tras pelea y revisión (SC-001), cierre una sola vez y solo tras aprobar (SC-002), cierre aceptando todos los avisos (SC-003), sin pelea con pieza faltante o por revisar (SC-004), recarga en cada paso (SC-008, SC-009) y T060. | Cumple |
| V. Simplicidad tecnológica | Sin dependencias nuevas. Fragmentos, ondas, portal, isla e Impulso con formas de código (ya hechos en la maqueta). | Cumple |
| VI. Errores con personaje | Servidor caído, lento, con límite agotado o con respuesta inválida: PIX lo explica y ofrece reintentar, modo guía o seguir sin IA (FR-036, US6). | Cumple |
| VII. Idioma | Textos del jugador en `src/content/es.js` (bloque `boss`) y `pix-lines.js`; código en inglés. | Cumple |

**Regla de modelos (D57)**: todo el código y las pruebas los programa **Sonnet** con los subagentes `frontend`, `backend` y `qa`. Opus (`pm`, `arquitecto`, `seguridad`) planea y revisa. La voz la graba la sesión principal con Magnific, con el costo confirmado por el dueño antes del lote.

## Project Structure

### Documentation (this feature)

```text
specs/010-jefe-mundo-1/
├── spec.md                 # Aprobada (D145)
├── plan.md                 # Este archivo
├── contracts/
│   └── jefe.md             # (tarea de la Fase 1, arquitecto) eventos, llamadas directas, ReviewRequest/ReviewResult y guardado
├── contenido.md            # (tarea de la Fase 0, pm) frases nuevas, lista fija de mercados y plataformas, textos de error
└── tasks.md                # Siguiente fase, tras aprobar este plan
```

No se crean `research.md`, `data-model.md` ni `quickstart.md` aparte: las decisiones están en "Decisiones de diseño", los datos en "Datos" y la validación en "Pruebas".

### Source Code (repository root)

```text
src/
├── domain/
│   └── world.js                     # CAMBIA poco: `setReview` guarda también lo sólido por pieza (`solid`); `skipReview` igual
├── application/
│   ├── boss-flow.js                 # NUEVO: estado del encuentro, golpes, pelea ganada, revisión (IA, guía, sin IA),
│   │                                #   avisos, mercados y plataformas, resumen, cierre, guardado (D39)
│   ├── events.js                    # CAMBIA: eventos y órdenes del jefe en el mundo 3D (ver "Contratos")
│   ├── game-session.js              # CAMBIA: world3d.boss { hits, presented } y world3d.skills; lectura tolerante
│   ├── zone-flow.js                 # CAMBIA poco: al aprobar tras "Corregir", ofrecer "Volver con el Generalista"
│   └── ports.js                     # CAMBIA: ReviewResult.solid por pieza; GUIDE_KINDS.REVIEW ya existe
├── adapters/ai/
│   ├── prompts.js                   # CAMBIA: buildReviewPrompt (piezas como datos, criterios, deducir mercados y plataformas)
│   ├── validate.js                  # CAMBIA: validateReview (forma, piezas del mundo, sin cifras ni promesas)
│   ├── operations.js                # CAMBIA: operación reviewWorld
│   ├── prompt-adapter.js            # CAMBIA: reviewWorld deja de devolver `failed` y usa run('reviewWorld')
│   ├── guide.js                     # CAMBIA: pregunta y lectura de 'review' para el modo guía (T088 de 006)
│   └── demo-ai-adapter.js           # CAMBIA: revisión de demostración con un aviso y mercados del contenido
├── content/
│   ├── es.js                        # CAMBIA: bloque `boss` sin "maqueta"; textos nuevos del paso de mercados y errores
│   ├── ai-instructions.js           # CAMBIA: instrucción de la revisión y descripción de los criterios (las pone el servidor)
│   └── world-1/
│       ├── zones.js                 # CAMBIA: WORLD_1_MARKETS y WORLD_1_PLATFORMS (lista fija, si se aprueba)
│       ├── layout.js                # CAMBIA: `impulseLedge` (isla de prueba), cápsula del influencer, punto de aparición
│       └── pix-lines.js             # CAMBIA: frases `boss.*` grabadas (PIX)
├── presentation/
│   ├── world3d/
│   │   ├── boss-math.js             # SE QUEDA (pelea pura); se quita lo de Impulso y la revisión de ejemplo
│   │   ├── impulse-math.js          # NUEVO: tickImpulse y constantes, movidos desde boss-math.js (sirve en todos los mundos)
│   │   ├── boss-figure.js           # SE QUEDA (modelo + efectos); tope de 3 destellos por segundo y menos movimiento
│   │   ├── boss-encounter.js        # NUEVO: la maqueta convertida en vista real (habla con boss-flow por eventos y llamadas)
│   │   ├── boss-mockup.js           # SE RETIRA al final (Fase 5), o queda como envoltorio de demostración si el dueño lo pide
│   │   ├── light-moment-sound.js    # SE QUEDA (campanita, vibración, impulso, golpe)
│   │   ├── physics3d.js             # SE QUEDA (`body.dash` ya hecho)
│   │   ├── hero-light-math.js       # SE QUEDA (`full` ya sale de mundo cerrado)
│   │   └── zone-view.js             # CAMBIA poco: monta boss-encounter en la sala, Impulso siempre que haya habilidad
│   └── screens/
│       ├── boss-screens.js          # CAMBIA: revisión con avisos reales, paso de mercados y plataformas, resumen real y
│       │                            #   modo solo lectura; "sin revisión de la IA"; espera con dato de PIX y "Cancelar"
│       ├── boss-summary-math.js     # SE QUEDA
│       └── influencer-card.js       # CAMBIA: botón "Resumen del Mundo 1" con el mundo cerrado (si se aprueba)
└── main.js                          # CAMBIA: crea boss-flow con la IA elegida y el guardado; lo pasa a la vista

functions/_lib/
├── shape.js                         # CAMBIA: forma admitida de reviewWorld (cinco piezas, límites de tamaño, sin instrucción)
├── trusted.js                       # CAMBIA: criterios y su descripción los pone el servidor por worldId
└── ia-core.js                       # CAMBIA: PACK.reviewWorld

assets/audio/pix/        frases `boss.pix.*` (Norah) empaquetadas
assets/audio/generalist/ frases `boss.generalist.*` (Álvaro Bermúdez) empaquetadas (carpeta nueva, mismo empaquetado)
assets/models/           generalista-pantallas.glb (ya está); generalista.glb (primer intento, sin uso) se borra con el sí del dueño

tests/
├── domain/       world.test.js (ampliado: `solid`)
├── application/  boss-flow.test.js (NUEVO), resume.test.js (T060), session-3d.test.js (world3d.boss y skills)
├── adapters/     review-ai.test.js (NUEVO: prompt, validador, guía, demo, servidor)
├── functions/    ia.test.js (ampliado: reviewWorld admitido, instrucción del servidor, forma rechazada)
├── engine/       boss-math.test.js, impulse-math.test.js (NUEVO, desde dash-physics), boss-summary-math.test.js,
│                 zones-content.test.js (lista fija y frases sin promesas), layout.test.js (isla fuera del camino)
└── architecture.test.js  (boss-math.js e impulse-math.js no importan aplicación, dominio ni three.js)
```

**Structure Decision**: se mantiene la estructura de cuatro capas más contenido. El encuentro es un caso de uso de aplicación (como `zone-flow.js`) y una vista de presentación (como un juego de zona), unidos por eventos y llamadas directas.

## Qué se reutiliza, qué falta y qué se descarta

### De la maqueta (presentación)

| Archivo | Se reutiliza | Falta |
|---|---|---|
| `boss-math.js` | Toda la pelea pura: fases, pisotón, golpe de lado, fragmentos y anillos, golpes que no se pierden, `impactOf` (D138), reaparición en 1,2 s | Empezar con `hits` guardados; quitar Impulso (va a `impulse-math.js`), `exampleReview` y `pendingWarnings` (los da la aplicación) |
| `boss-figure.js` | Modelo `generalista-pantallas` con efectos de holograma; figura de código si no carga (FR-055 de 007) | Estado "apagado" (piezas por revisar); tope de 3 destellos por segundo y `prefers-reduced-motion` (FR-042) |
| `boss-mockup.js` | Etapas, efectos de golpe, barra de vida 1/3-3/3, fallo con chispas de D48, disolución, isla de Impulso, portal encendido, tarjeta de habilidad | Pasa a `boss-encounter.js`: leer el paso de la aplicación, emitir golpes y victoria, pedir revisión, retomarse tras recargar, pausa al salir por un puente, apartar visitantes y dron, quitar `demoTag` y los atajos de depuración |
| `screens/boss-screens.js` | Revisión por pieza con "Corregir" y "Seguir así"; resumen en tarjetitas (D143) con "Aprobar" fijo abajo | Avisos que nombran dos piezas; espera de la IA con dato de PIX y "Cancelar"; fallos de IA (reintentar, modo guía, sin IA); paso de mercados y plataformas; marca "sin revisión de la IA"; modo solo lectura |
| `boss-summary-math.js` | Partir nicho y audiencia para las tarjetitas | Nada |
| `physics3d.js` (`body.dash`) | Impulso ya sostenido por la física | Nada |
| `light-moment-sound.js` | Campanita, vibración, sonido de impulso y de golpe | Nada |
| `zone-view.js` (`seedBossDemo`, `playFullLight`) | El momento de luz completa (`lightMoment.start('full')`) | Cerrar el mundo por la aplicación, no en memoria |

### Del dominio y la aplicación (spec 003)

| Se reutiliza | Cambia | Falta |
|---|---|---|
| `World.canFaceBoss`, `recordBossFight`, `setReview` (descarta avisos inválidos, 003/FR-015), `skipReview`, `acceptObservation`, `confirmDeducedData`, `canClose`, `approveSummary` (una sola vez), `onPieceChanged` (vuelve a "pendiente de revisión" sin repetir pelea) | `setReview` guarda también `solid` por pieza, para mostrar la misma revisión al recargar (US7, escenario 3) | `application/boss-flow.js`: no hay ningún caso de uso del jefe (el de 2D se retiró con el motor) |
| `WORLD_1_CRITERIA`, `WORLD_1_PIECE_NAMES`, eventos `BOSS_REACHED`, `BOSS_DEFEATED`, `DENY_BOSS`, `SHOW_BOSS`, `WORLD_CLOSED`, `ANNOUNCE_BOSS` | `events.js`: los del jefe pasan a la lista del mundo 3D (ver "Contratos") | Operación `reviewWorld` en el servidor y en el modo guía (hoy solo la cumple la demostración) |
| `ReviewRequest` con `deduce` (`['markets', 'platforms']`), `GUIDE_KINDS.REVIEW` | `ReviewResult.solid` por pieza | Lista fija de mercados y plataformas sin IA |
| Guardado y `SavedGame` con `worlds` (ya guarda el estado del mundo) | `world3d` gana `boss` y `skills` | Cerrar `test.todo` T060 |

### Se descarta

- `BOSS_FIGHT.SKIPPED` y la ayuda tras tres fallos en la pelea (D142): el valor se queda en el dominio para leer partidas viejas, pero ningún camino lo escribe.
- La revisión de ejemplo fija (`exampleReview`, `boss.review.items`) y `boss.summary.sample` en el juego real: solo los usa la demostración.
- Las "plataformas de luz alrededor del reactor" de la historia 2: con D138 el Generalista baja al suelo y se le pisa ahí.
- El modelo `generalista.glb` (primer intento): se borra con el sí del dueño.
- Las pantallas `bossReview` y `summary` del motor 2D en `SCREENS` de `game-session.js`: se conservan para leer partidas viejas; el paso del encuentro se deduce del estado del mundo (ver "Guardado").

## Datos

| Dato | Dónde vive | Se guarda | Va a la IA |
|---|---|---|---|
| Pelea pendiente o ganada | `World.bossFight` (ya existe) | Sí | No |
| Golpes dados (0 a 2) | `world3d.boss.hits[worldId]` | Sí, en cada golpe (si se aprueba FR-040) | No |
| Presentación vista | `world3d.zonesPresented` con `boss:world-1` (reutiliza la lista de D62) | Sí | No |
| Revisión: avisos | `World.observations` (ya existe) | Sí | — |
| Revisión: lo sólido | `World.solid` = `{ pieceId, explanation }[]` (nuevo) | Sí | — |
| Revisión hecha, sin IA o pendiente | `World.reviewStatus` (ya existe) | Sí | No |
| Mercados y plataformas | `World.deducedData = { markets: string[], platforms: string[] }` y `deducedConfirmed` (ya existen; pasan de texto a listas cortas) | Sí | Las deduce la IA; no se envían |
| Mundo abierto, pendiente de revisión o cerrado | `World.status` (ya existe) | Sí | No |
| Habilidades | `world3d.skills` = `['impulse']` | Sí, al cerrar; no se quita nunca (D91) | No |
| Chispas del premio (10) y de la isla (3) | `world3d.sparks` y `world3d.sparksCollected` (`boss-w1-reward`, `ledge-1..3`) | Sí, una sola vez | No |

Lectura tolerante: una partida sin `world3d.boss`, sin `world3d.skills` o sin `World.solid` se abre con valores vacíos y la pelea pendiente (spec, casos borde). `SAVED_GAME_VERSION` no cambia.

## Contratos

Detalle en `contracts/jefe.md` (Fase 1). Resumen, con la regla A5 de la 007 (evento si solo informa, llamada directa si la vista necesita el resultado):

- **Llamada directa `bossFlow.stateOf(worldId)`**: el paso del encuentro, deducido del estado guardado: `hidden` (mundo con piezas sin hacer y el jugador lejos), `missing` o `needsReview` con `pieceIds` y zona, `intro`, `fight` con `hits`, `review` (pedir o mostrar), `markets`, `summary`, `closed`.
- **Del mundo 3D a la aplicación (eventos, solo informan):** `bossHit { worldId, hits }` (nuevo, guarda los golpes), `bossDefeated { worldId }` (ya existe; `skipped` siempre falso), `bossPresented { worldId }` (nuevo).
- **Llamadas directas (la vista espera resultado):** `requestReview(worldId, { signal })`, `guideReviewPrompt(worldId)`, `readGuideReview(worldId, text)`, `continueWithoutAi(worldId)`, `keepWarning(worldId, criterionId)`, `fixWarning(worldId, criterionId)` (devuelve la zona de destino; no cambia nada), `confirmMarkets(worldId, { markets, platforms })`, `approveSummary(worldId)`, `summaryOf(worldId)` (solo lectura).
- **De la aplicación al mundo 3D (órdenes):** `showBoss`, `denyBoss { reason, pieceIds }`, `worldClosed { worldId }` (ya existen; se añaden a la lista del mundo 3D) y `say`.
- **Puerto de IA:** `reviewWorld(request)` pasa a ser real en el adaptador del servidor y el de muestra. `ReviewResult.solid` cambia a `{ pieceId, explanation }[]` (ver "Decisiones de diseño", 2). Lo revisa el arquitecto antes de que backend lo use.
- **Ninguno aprueba, cambia ni descarta una pieza.** La prueba de arquitectura y `boss-flow.test.js` lo comprueban.

## Cómo funciona

### 1. Aparición en la sala (US1, FR-001 a FR-004, D70)

- Al entrar a la sala (`zoneEntered` con `plaza`, o al cargar la partida allí), la vista pide `stateOf('world-1')`. Con las cinco piezas aprobadas y ninguna por revisar (`canFaceBoss`), aparece el Generalista sobre el reactor con el modelo `generalista-pantallas` (D141). Si el anuncio de la zona 5 (`world.bossAnnounce`) sigue sonando, la presentación espera a que termine (caso borde).
- La primera vez: frase `boss.generalist.appear` y frase de PIX `boss.pix.intro`, con "Saltar" (D62). Después se marca `boss:world-1` como presentado; al volver, solo `boss.generalist.again` y la pelea.
- Con una pieza por revisar: el Generalista se ve apagado (sin parpadeo, en gris) y PIX dice cuál revisar y en qué zona (texto con nombre de pieza y zona; no se graba, ver "Frases"). Con una pieza que falta (partida vieja): PIX dice cuál y cómo llegar.
- Al empezar, los visitantes se apartan; los drones de spam se quedan y son más y más rápidos que en la sala normal (P-7 enmendado por D146/D147).

### 2. La pelea (US2, FR-005 a FR-010, D134, D138, D139, D142)

- `boss-math.js` tal cual: baja al suelo, su núcleo brilla 5,5 s, tres pisotones, fragmentos con su marca en el suelo y anillos. Cada golpe con pausa de impacto, onda, distorsión, rebote, sonido, vibración y contador grande (D138); el último, más fuerte.
- **Sin ayuda, sin modo fácil y sin saltar la pelea (D142).** Fallar: reaparece en 1,2 s, pierde el porcentaje de chispas de D48 (`session.registerFailure('enemy')`) y el daño se queda. No hay límite de tiempo.
- Cada golpe emite `bossHit`; la aplicación guarda `hits`. Al tercero, `bossDefeated`: la aplicación hace `recordBossFight('won')`, suma las 10 chispas una sola vez (`boss-w1-reward`) y guarda. La vista muestra las chispas cayendo y volando al marcador durante la disolución (recomendación P-9).
- Pausa abierta o salida por un puente: la pelea se detiene con el daño guardado; al volver, sigue.

### 3. Revisión (US3, US6, FR-011 a FR-017, FR-034 a FR-038)

- Tras la disolución, la aplicación arma la `ReviewRequest`: `worldId`, las cinco piezas (`content` y, de la meta, `failedCriteria`), los ids de los criterios y `deduce: ['markets', 'platforms']`. Nada más del jugador (FR-038).
- **Con el servidor** (canonia.pages.dev) y el aviso de IA aceptado: `reviewWorld` por `/api/ia`. El servidor solo acepta la operación con su forma (`shape.js`), pone él la instrucción y la descripción de los criterios (`trusted.js` con `ai-instructions.js`), aplica sus topes (008/FR-008) y devuelve el texto; el navegador lo valida (`validateReview`). Mientras tanto, el Generalista dice `boss.generalist.reviewing`, PIX cuenta un dato de F01 (consejos de `tips.js`) y hay "Cancelar".
- **Validación**: JSON con `solid` y `observations` cuyos `pieceIds` sean del Mundo 1 y `criterionId` de `WORLD_1_CRITERIA`; cada explicación de 1 a 2 frases (≤ 280 caracteres); se descarta todo texto con promesas o cifras de mercado (filtro de D66 y una regla nueva de "sin porcentajes ni cifras de crecimiento", FR-014); `markets` y `platforms` de 1 a 3 elementos de 2 a 40 caracteres. Si no cumple: se descarta sin mostrarla y se ofrece reintentar (US6, escenario 2). `World.setReview` vuelve a descartar avisos inválidos (003/FR-015).
- **Meta propia rota** (D72): si la meta tiene `failedCriteria` y la IA no la señaló, la aplicación añade un aviso fijo del contenido sobre `timeAndGoalCoherence` (US3, escenario 3). Así se cumple aunque la IA lo olvide.
- **Fallos**: servidor caído, lento (45 s) o sin cupo: PIX lo dice (frase de texto) y ofrece "Reintentar", "Modo guía" o "Seguir sin IA". Aviso de IA no aceptado: se ofrece el modo guía directamente (US6, escenario 5).
- **Modo guía** (D38): una sola pregunta para copiar (`guide.js`, tipo `review`) y una respuesta para pegar, validada con `validateReview`.
- **Sin IA**: `continueWithoutAi` → `World.skipReview()`; el jugador elige mercados y plataformas de la lista fija o los escribe; el resumen muestra "sin revisión de la IA" (FR-036).
- **Pantalla**: una tarjeta por pieza (como la maqueta). Una pieza es "Sólida" con su frase, o "Con aviso" con la explicación de cada aviso que la nombra. Un aviso que nombra dos piezas sale en las dos tarjetas y se decide una sola vez. Si no hay avisos, el Generalista dice `boss.generalist.noWarnings` y se pasa a mercados y plataformas.

### 4. Corregir o seguir (US4, FR-018 a FR-022)

- "Seguir así" → `keepWarning` → `acceptObservation`; guarda.
- "Corregir" → `fixWarning` devuelve la zona de la pieza; la vista lleva al jugador allí con el viaje de luz (recomendación P-1). El aviso queda abierto. En la zona se usa el flujo normal de cambiar (006/FR-018). Al aprobar, si no quedan piezas por revisar, PIX ofrece "Volver con el Generalista".
- Si la pieza cambió, `onPieceChanged` borra la revisión (`reviewStatus = none`) sin tocar la pelea: al volver a la sala, el Generalista dice `boss.generalist.reviewAgain` y se pide una revisión nueva. Si no cambió, al volver se ve la misma revisión con el aviso abierto.
- Con piezas que quedaron por revisar, PIX las nombra y el jefe espera apagado (US4, escenario 3).
- Ningún aviso bloquea: con todos decididos, "Ver mercados y plataformas".

### 5. Mercados y plataformas (FR-016, 004/FR-036)

- Paso nuevo entre la revisión y el resumen (la maqueta solo los mostraba como ejemplo). El Generalista dice `boss.generalist.markets`.
- Dos grupos de chips: mercados y plataformas. Con IA, vienen marcados los que dedujo; con la lista fija (P-6) el jugador marca o desmarca, y puede escribir uno propio (2 a 40 caracteres, filtro de promesas). Al menos uno por grupo y como mucho tres. Botón "Confirmar" → `confirmMarkets` → `confirmDeducedData`; guarda.

### 6. Resumen y cierre (US5, FR-023 a FR-033, D143)

- Resumen como en la maqueta (D143): tarjetitas por pieza con su color de rasgo, nicho con su último nivel y la ruta debajo, audiencia como mini ficha, mercados y plataformas como chips, avisos aceptados y, si toca, "sin revisión de la IA". Contenido real de las piezas vigentes.
- Salir sin aprobar deja el mundo abierto; al volver a la sala se abre el resumen sin pelea ni revisión (FR-024).
- "Aprobar el resumen" → `approveSummary` (una sola vez aunque se toque dos veces: el botón se desactiva y el dominio devuelve `false` la segunda) → `World.approveSummary`, `world3d.skills` con `impulse`, guardar, orden `worldClosed`.
- Con `worldClosed` la vista: el Generalista se "forja" y se disuelve (`boss.generalist.forged`); momento de luz completa (`lightMoment.start('full')`, D126); se enciende la cápsula del influencer (P-5); se enciende el portal; aparece la tarjeta "¡Nueva habilidad: Impulso!" y la isla de prueba. PIX: `boss.pix.closed`.
- La tarjeta "Tu influencer" ya muestra "Luz 5 de 5" y `pixClosed` con `closed: true` (D127); se añade el botón "Resumen del Mundo 1" (P-3), que abre `summaryOf` en solo lectura.

### 7. Portal al Mundo 2 (D64, D136)

- Con el mundo cerrado, el portal este de la sala (`layout.plazaPortals`) se ve encendido también al recargar. Al acercarse, PIX dice `boss.pix.portal` la primera vez y `boss.pix.portalAgain` después; el jugador sigue en la sala.

### 8. Impulso (US8, D91, D135)

- Ya hecho en la maqueta: `tickImpulse` + `body.dash` + efectos. Se mueve a `impulse-math.js` y lo monta `zone-view.js` en todo el mundo (no solo en la sala) cuando `world3d.skills` incluye `impulse`. Con el mundo abierto, tocar "Saltar" en el aire no hace nada.
- La isla de prueba (`LEDGE`) pasa a `layout.js` como `impulseLedge`, visible solo con la habilidad; sus 3 chispas se guardan como recogidas. Ninguna parte obligatoria del Mundo 1 la necesita (prueba de `layout.test.js`).
- Si el mundo vuelve a "pendiente de revisión", la habilidad se conserva (D91).

## Guardado (FR-039, FR-040, US7, D39)

**Momentos en que se guarda** (cada uno un `save` de la sesión, como los de `zone-flow.js`): cada golpe al jefe (si se aprueba P-2), pelea ganada con sus 10 chispas, presentación vista, revisión recibida (IA o guía), revisión saltada sin IA, cada aviso aceptado, mercados y plataformas confirmados, mundo cerrado (con la habilidad), chispas de la isla.

**No repetir una pelea ganada**: `World.bossFight` es `won` y `recordBossFight` no lo cambia nunca más; `stateOf` no devuelve `fight` ni `intro` si está ganada, tampoco tras corregir ni con el mundo de nuevo en "pendiente de revisión".

**Recargar a mitad**: el paso se deduce del estado guardado, no de una pantalla guardada:

| Al recargar | Qué ve |
|---|---|
| Pelea a medias | La sala con el Generalista y la pelea desde el principio, con los golpes ya dados (P-2); sin repetir la presentación |
| Pelea ganada, revisión sin respuesta | Se pide de nuevo (no queda a medias) |
| Revisión recibida | La misma revisión con los avisos ya aceptados; no se pide a la IA |
| Mercados confirmados, resumen sin aprobar | El resumen |
| Mundo cerrado | Luz completa, cápsula, portal encendido e Impulso (SC-009) |

El punto de retorno (`resume`) sigue siendo la sala (`screen: 'map'`), como hoy.

**T060**: `tests/application/resume.test.js` pasa de `test.todo` a una prueba que acepta un aviso y cierra el mundo y comprueba que ambos guardan.

## Frases a grabar (D137, D140, D144)

Los mensajes del jefe que ya están en la maqueta **se quedan tal cual** (D144). Faltan frases para momentos que la maqueta no tenía (apagado, volver, esperar la revisión, sin avisos, mercados, revisión repetida y cierre): van como **borrador** y las revisa el PM en `contenido.md` antes de que el dueño las vea. Lo que lleva nombres de piezas o zonas, o texto de la IA, no se graba: sale como texto con la voz del dispositivo (D60, D66).

**El Generalista** (voz de Álvaro Bermúdez, D140), 12 frases:

| Clave | Texto | Estado |
|---|---|---|
| `boss.generalist.appear` | Quiero hablarle a todo el mundo. A todos. A la vez. Sobre todo. | Maqueta (D144) |
| `boss.generalist.hit1` | Auch. Eso era un trozo de «todos los temas». | Maqueta (D144) |
| `boss.generalist.hit2` | Me estoy quedando sin temas… y casi sin forma. | Maqueta (D144) |
| `boss.generalist.lowLife` | Un tema. Solo uno. ¿Cómo se hace eso? | Maqueta (D144) |
| `boss.generalist.defeated` | Vale. Me ordeno. Veamos qué forjaste. | Maqueta (D144) |
| `boss.generalist.dormant` | Todavía no. Te falta ordenar algo antes de que hablemos. | Borrador |
| `boss.generalist.again` | Sigo aquí. Con todos mis temas a cuestas. | Borrador |
| `boss.generalist.reviewing` | Déjame mirar lo que forjaste, pieza por pieza. | Borrador |
| `boss.generalist.noWarnings` | No encuentro nada que señalarte. Tus piezas encajan. | Borrador |
| `boss.generalist.markets` | Por tu audiencia, creo que hablarías en estos lugares y estas plataformas. Tú confirmas. | Borrador |
| `boss.generalist.reviewAgain` | Cambiaste algo. Lo miro otra vez, sin pelear. | Borrador |
| `boss.generalist.forged` | Ahora sí tienes forma. Yo ya no hago falta. | Borrador |

**PIX** (voz de Norah, D60), 10 frases, todas de la maqueta (D144): `boss.pix.intro`, `glow`, `fail`, `won`, `reviewDone`, `impulse`, `impulseFirst`, `portal`, `portalAgain` y `closed` (textos en `src/content/es.js`, bloque `boss.pix`).

**No se graban** (texto y voz del dispositivo): pieza por revisar o faltante con su zona, errores de la IA, la revisión, los mercados y plataformas, y el resumen.

**Costo estimado**: 22 frases × unos 26 créditos (TTS) = **unos 570 créditos**, más un margen de regrabación de unos 100: **unos 570 a 670 créditos**. El precio exacto se consulta en Magnific y **no se graba nada sin el sí del dueño**. Archivos: `assets/audio/pix/boss.pix.*.mp3` y `assets/audio/generalist/boss.generalist.*.mp3`, comprimidos con `scripts/shrink-audio.py` (64 kbps) y empaquetados con `scripts/pack-audio.js` (se amplía a la carpeta nueva). Hasta grabarlas, cada frase sale como texto.

## Recomendaciones para las marcas [Propuesto]

Cada una es una propuesta para que el dueño la apruebe o la cambie. Al aprobarlas, el PM las registra como decisiones (siguiente `Dnn`) y quita la marca en la spec.

| # | Marca de la spec | Recomendación |
|---|---|---|
| P-1 | "Corregir": viaje como luz y "Volver con el Generalista" (US4, FR-020) | Aprobar: fundido a luz de 1 s (reutiliza el efecto del momento de luz nueva) hasta la entrada de la zona de la pieza; al aprobar allí, si no quedan piezas por revisar, PIX ofrece el botón "Volver con el Generalista", que lleva a la sala con el mismo fundido. Si el jugador no lo toca, puede volver andando. |
| P-2 | Recarga a mitad de pelea: daño guardado (US7, FR-040) | Aprobar: se guardan los golpes en cada pisotón; al recargar, la pelea empieza de nuevo con esos golpes ya dados y sin repetir la presentación. |
| P-3 | Botón "Resumen del Mundo 1" en "Tu influencer" (US5, escenario 5) | Aprobar: botón visible solo con el mundo cerrado; abre el resumen en solo lectura, con las piezas vigentes y sin "Aprobar". |
| P-4 | Luz completa que vuelve a la silueta normal si se cambia una pieza tras cerrar (US5, escenario 6) | Aprobar: ya es lo que hace el código (la luz completa depende de "mundo cerrado"); vuelve al repetir la revisión y aprobar el resumen. Impulso no se pierde. |
| P-5 | Cápsula concreta (FR-029) | Aprobar: la cápsula de la sala más cercana al portal encendido (lado este), con una copia quieta de la silueta de luz del jugador dentro y luz cian y violeta. Las otras tres quedan para los mundos siguientes. |
| P-6 | Lista fija de mercados y plataformas sin IA (FR-016) | Aprobar en el contenido: mercados "España", "México", "Colombia", "Argentina", "Chile", "Perú", "Estados Unidos (en español)" y "Todo el mundo hispanohablante"; plataformas "Instagram", "TikTok", "YouTube", "Facebook", "LinkedIn", "X", "Twitch" y "Pinterest". Siempre con "Escribir otro". El PM la revisa contra F01. |
| P-7 | Visitantes y dron durante la pelea | **Aprobado con cambio (D146, D147):** los visitantes se desvanecen; los drones de spam se quedan en la pelea, más numerosos y más rápidos, como dificultad extra. |
| P-8 | Detalles de la pelea (plataformas de luz, fragmentos, cámara) (US2, FR-006) | Aprobar los de la maqueta probada (D138): sin plataformas de luz (el jefe baja al suelo), fragmentos que caen con marca en el suelo, anillos que se abren desde el reactor, cámara normal del juego; valores de `BOSS` en `boss-math.js`. |
| P-9 | (Nuevo, del plan) Cómo aparecen las 10 chispas (FR-031 dice "al vencer"; la maqueta las sumaba al cerrar) | Seguir la spec: al vencerlo caen 10 chispas que vuelan solas al marcador durante su disolución (3 s) y se guardan junto con la pelea ganada. |

## Pruebas

| Qué se prueba | Archivo | Requisito |
|---|---|---|
| Inventario idéntico antes y después de pelea, revisión, avisos y mercados | `tests/application/boss-flow.test.js` | FR-009, FR-015, SC-001 |
| Sin pelea con pieza faltante o por revisar; `denyBoss` con la pieza correcta | `boss-flow.test.js` | FR-002, SC-004 |
| Cerrar aceptando todos los avisos; cerrar una sola vez con doble toque; salir sin aprobar deja abierto | `boss-flow.test.js`, `tests/domain/world.test.js` | FR-022, FR-024, SC-002, SC-003 |
| Pelea ganada no se repite (también tras corregir y en "pendiente de revisión"); golpes guardados | `boss-flow.test.js`, `session-3d.test.js` | FR-009, FR-040 |
| 10 chispas una sola vez; fallo con porcentaje de D48 | `boss-flow.test.js` | FR-031, FR-007 |
| Revisión con servidor (adaptador simulado), modo guía, sin IA; aviso de IA no aceptado → guía | `boss-flow.test.js` | US6, FR-035, FR-036, SC-007 |
| Meta propia rota → aviso fijo aunque la IA no lo diga | `boss-flow.test.js` | US3 escenario 3 |
| `validateReview`: forma, piezas de otro mundo fuera, cifras y promesas fuera, mercados de 1 a 3 | `tests/adapters/review-ai.test.js` | FR-013, FR-014, FR-017 |
| Servidor: `reviewWorld` admitido, instrucción y criterios del servidor, forma inválida rechazada, solo piezas viajan | `tests/functions/ia.test.js` | FR-034, FR-038 |
| Recarga en cada paso (tabla de "Guardado") | `tests/application/resume.test.js`, `session-3d.test.js` | US7, SC-008, SC-009 |
| **T060**: aceptar un aviso y cerrar el mundo guardan la partida | `tests/application/resume.test.js` | FR-039 |
| Partida vieja sin datos del jefe se abre con la pelea pendiente | `session-3d.test.js` | Casos borde |
| Pelea pura (pisotón, golpe de lado, `impactOf`, golpes iniciales) e Impulso (una vez por salto, bloqueado sin habilidad) | `tests/engine/boss-math.test.js`, `impulse-math.test.js` | FR-006, FR-030a |
| Isla de Impulso fuera de lo obligatorio; lista fija y frases sin promesas | `layout.test.js`, `zones-content.test.js`, `pix-voice.test.js` | D91, FR-016, FR-044 |
| `boss-math.js` e `impulse-math.js` no importan aplicación, dominio ni three.js; solo `main.js` conecta | `tests/architecture.test.js` | Principio III |

**Revisión en teléfono** (qa, navegador de pruebas en 390x844, y el dueño en su teléfono): encuentro completo con la IA de demostración, con el servidor, con el modo guía y sin IA; ninguna tarjeta desborda y los botones miden 48 px o más (SC-010); 30 cuadros por segundo en la pelea (SC-012); tiempo del encuentro (SC-005); recarga en cada paso; parpadeo con "menos movimiento". SC-011 pide personas reales y no se marca con pruebas automáticas.

## Decisiones de diseño clave

1. **El paso del encuentro se deduce del estado guardado.** No se guarda "en qué pantalla estaba": `stateOf` lo calcula con `bossFight`, `reviewStatus`, avisos, `deducedConfirmed` y `status`. Así una recarga nunca deja el encuentro a medias.
2. **Revisión por criterio, pantalla por pieza.** El dominio sigue con los avisos por criterio de F01 (004/FR-035) y la pantalla los agrupa por pieza, como la maqueta aprobada. Para que cada pieza sólida tenga su frase, `ReviewResult.solid` pasa de "por criterio" a "por pieza". Es el único cambio de contrato del puerto de IA.
3. **La aplicación pone las reglas que no dependen de opinión.** Pieza faltante o por revisar, meta rota y mercados válidos se comprueban sin IA; la IA solo opina.
4. **El servidor pone la instrucción y los criterios.** El navegador solo manda ids y piezas; como en 008, nunca texto para la IA.
5. **La maqueta se convierte, no se reescribe.** `boss-math.js` sigue siendo la lógica de la pelea y `boss-encounter.js` hereda el dibujo y los efectos. La maqueta `?jefe=1` se retira al final (o queda como demostración sin guardar, si el dueño lo prefiere).
6. **Impulso es del jugador, no del jefe.** Su lógica sale de `boss-math.js` y se monta en todo el mundo con `world3d.skills`.

## Orden por fases

0. **Contenido y aprobaciones (pm, dueño):** `contenido.md` con las 7 frases nuevas del Generalista, la lista fija (P-6), textos de error y del paso de mercados; aprobación de P-1 a P-9 y de este plan. Costo de la voz con el dueño.
1. **Base común (arquitecto, backend, qa):** `contracts/jefe.md`; `events.js` y `ports.js`; `World.solid`; `game-session.js` con `world3d.boss` y `skills`; `boss-flow.js`. Pruebas primero, incluida T060.
2. **IA (backend, seguridad):** `buildReviewPrompt`, `validateReview`, operación `reviewWorld` en `operations.js` y el servidor (`shape.js`, `trusted.js`, `ia-core.js`, `ai-instructions.js`), modo guía y demostración. Revisión de seguridad obligatoria.
3. **Vista (frontend):** `impulse-math.js`; `boss-encounter.js` desde la maqueta; pantallas de revisión, mercados, resumen y solo lectura; isla, cápsula, portal, visitantes; botón en "Tu influencer".
4. **Integración (arquitecto revisa, frontend programa):** `main.js` y `zone-view.js`; recorrido completo en el navegador de pruebas.
5. **Voz y cierre:** grabar las 22 frases tras el sí del dueño; retirar la maqueta y `generalista.glb` con su sí; revisión en teléfono; `ESTADO.md`; publicación con el sí del dueño.

## Reparto entre subagentes

| Subagente | Modelo | Es dueño de |
|---|---|---|
| backend | Sonnet | `domain/world.js`, `application/` (`boss-flow.js`, `game-session.js`, `zone-flow.js`), `adapters/ai/`, `functions/_lib/` |
| frontend | Sonnet | `presentation/` (boss-encounter, pantallas, impulse-math, zone-view, tarjeta), `content/`, `index.html`, `assets/` (empaquetar) |
| qa | Sonnet | `tests/` y revisión en tamaño teléfono |
| arquitecto | Opus | `contracts/jefe.md`, `events.js`, `ports.js`, `main.js`, `tests/architecture.test.js`; revisa la integración |
| seguridad | Opus | Operación `reviewWorld` en el servidor, validación, texto de la IA en pantalla, datos que viajan |
| pm | Opus | `contenido.md`, revisión contra F01 y F11, registro de decisiones, `ESTADO.md` |
| sesión principal | — | Graba las frases con Magnific tras el sí del dueño |

Regla: dos subagentes nunca editan el mismo archivo a la vez. `main.js` y `zone-view.js` se tocan en una sola tarea de integración.

## Riesgos

| Riesgo | Efecto | Qué se hace |
|---|---|---|
| `zone-view.js` (1.108 líneas) crece más | Difícil de mantener | Todo el encuentro en `boss-encounter.js`; `zone-view.js` solo lo monta y le pasa lo que necesita |
| La IA del servidor tarda o falla en la revisión (ya pasó en la zona 3) | Jugador atascado | Espera con "Cancelar", reintentar, modo guía y seguir sin IA siempre visibles (SC-006) |
| La IA mete cifras o promesas en los avisos | Contradice F11 y D66 | Validador estricto, filtro de promesas y de cifras; revisión de seguridad |
| Cambiar `ReviewResult.solid` rompe la demostración y sus pruebas | Pruebas en rojo | Se cambia en una sola tarea con la demostración y sus pruebas |
| Recargar en mitad de un paso deja el encuentro incoherente | Pérdida o repetición | Paso deducido del estado guardado y prueba de recarga en cada paso |
| La pelea baja de 30 cuadros por segundo en el teléfono con el modelo y los efectos | Mala experiencia | Medir en la Fase 4; primero bajar fragmentos y ondas, luego simplificar los efectos de la figura |
| El parpadeo del holograma pasa de 3 destellos por segundo | Accesibilidad (FR-042) | Tope en `boss-figure.js` y modo "menos movimiento"; prueba pura del ritmo |
| Partidas viejas sin datos del jefe | Error al cargar | Lectura tolerante y prueba |
| El costo de la voz sube | Gasto no previsto | Precio exacto antes del lote y sí del dueño; si no, texto |

## Puntos a confirmar con el dueño

1. Este plan y las recomendaciones P-1 a P-9.
2. Las 7 frases nuevas del Generalista (borrador, tras revisión del PM).
3. El costo exacto de grabar las 22 frases antes de grabar.
4. Retirar la maqueta `?jefe=1` y el modelo `generalista.glb` al final.

## Complexity Tracking

Sin excepciones a la constitución: no hay dependencias nuevas ni capas nuevas. El servidor ya existe (008); solo se añade una operación a su lista blanca.
