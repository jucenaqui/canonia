# Contrato: el jefe del Mundo 1 (el Generalista)

**Feature**: 010-jefe-mundo-1 · **Plan**: [plan.md](../plan.md), "Contratos", "Guardado" y "Decisiones de diseño" · **Tareas**: T003 (este archivo), T004 a T012

**Estado**: escrito por el arquitecto (T003, 2026-12-16) y revisado contra `events.js`, `ports.js`, `game-session.js`, `zone-flow.js`, `domain/world.js`, `domain/observation.js` y `adapters/ai/demo-ai-adapter.js` actuales. Los ajustes respecto al plan y a `tasks.md` están en la sección final "Revisión del arquitecto (T003)" (J1 a J12) y ya están aplicados en las tablas.

Amplía [006/contracts/eventos-3d.md](../../006-motor-3d/contracts/eventos-3d.md), [007/contracts/zonas-jugables.md](../../007-mundo-1-zonas/contracts/zonas-jugables.md) y el puerto de IA de [005/contracts/puertos.md](../../005-version-jugable-minima/contracts/puertos.md). Lo que no aparece aquí sigue igual. Lo programa `backend` (Sonnet) en `src/application/` y `src/domain/world.js`; `events.js` y `ports.js` los revisa el arquitecto antes de que se usen (T008).

## Regla de oro

**Nada del encuentro aprueba, cambia ni descarta una pieza** (constitución, principio I; FR-009, FR-015, FR-045). La pelea, la revisión, los avisos, los mercados y el resumen solo informan o deciden sobre el **mundo** (`World`), nunca sobre el inventario. `boss-flow.js` no llama a `inventory.approve`, `inventory.change` ni a nada que escriba una pieza; "Corregir" solo devuelve a dónde ir, y el cambio lo hace el flujo normal de la zona (`zone-flow.js`, única escritura del inventario). Lo comprueban `boss-flow.test.js` (inventario idéntico antes y después, SC-001) y la prueba de arquitectura (T011).

Capas (T011): `application/boss-flow.js` importa `domain/` y `application/` (puertos, eventos); no importa `presentation/`, `adapters/` ni `content/`. Lo que necesita del contenido (ids de recompensa, aviso fijo de meta rota) y del adaptador (filtro de promesas) se lo pasa `main.js` al crearlo:

```text
createBossFlow({ session, ai, events, content: { worldId, rewardSparkIds, brokenGoalWarning }, isPromise, autoBind = true })
```

- `rewardSparkIds`: los 10 ids del premio (`boss-w1-reward-1` … `boss-w1-reward-10`) (J5).
- `brokenGoalWarning`: `{ criterionId: 'timeAndGoalCoherence', pieceId: 'goal90Days', explanation }`, texto de `contenido.md` (D72).
- `isPromise(text) → boolean`: `containsPromise` de `adapters/`, inyectado por `main.js` para filtrar lo que escribe el jugador en mercados y plataformas (FR-017).

## Paso del encuentro: `bossFlow.stateOf(worldId)`

Llamada directa, **pura**: no escribe, no guarda y no emite. Es la única fuente de verdad para la vista: qué figura mostrar (ninguna, apagada, encendida, disuelta) y qué pantalla abrir. Se deduce **siempre del estado guardado** (plan, decisión 1); no se guarda "en qué pantalla estaba".

Orden de deducción (la primera regla que se cumple gana):

| # | Condición (estado guardado) | `step` | Datos extra |
|---|---|---|---|
| 1 | `world.status === 'closed'` | `closed` | — |
| 2 | `world.canFaceBoss(inventory)` falla con `missingPiece`, la pelea está pendiente y alguna puerta (`gate`) del mundo nunca se resolvió | `hidden` | — |
| 3 | `canFaceBoss` falla con `missingPiece` (resto de casos: partida vieja o rara) | `missing` | `pieceIds`, `zoneIds` |
| 4 | `canFaceBoss` falla con `needsReview` | `needsReview` | `pieceIds`, `zoneIds`, `fightWon` |
| 5 | `world.bossFight === 'pending'` y `boss:<worldId>` no está en `world3d.zonesPresented` | `intro` | `hits` |
| 6 | `world.bossFight === 'pending'` | `fight` | `hits` |
| 7 | `world.reviewStatus === 'none'` | `review` | `phase: 'request'`, `again` |
| 8 | Revisión hecha o saltada y algún aviso `open` | `review` | `phase: 'decide'`, `skipped`, `solid`, `observations` |
| 9 | Todos los avisos decididos y `deducedConfirmed === false` | `markets` | `suggested: { markets, platforms }`, `reviewed` |
| 10 | `deducedConfirmed === true` | `summary` | `reviewed` |

Forma de la respuesta: `{ ok: true, worldId, step, fightWon, ...datos }` · `{ ok: false, reason: 'unknownWorld' }`.

- `pieceIds` en el orden del mundo; `zoneIds[i]` es la zona de `pieceIds[i]` (la puerta cuyo `pieceId` coincide; los ids de puerta son los de zona).
- `hits`: golpes guardados, 0 a 2 (`world3d.boss.hits[worldId]`, 0 si falta).
- `again`: `true` si la pelea está ganada y ya hubo una revisión antes (se sabe porque `world.deducedData` tiene `markets`; ver J9). La vista dice entonces `boss.generalist.reviewAgain` en vez de `boss.generalist.reviewing`.
- `solid`: `{ pieceId, explanation }[]`; `observations`: `{ criterionId, pieceIds, explanation, status }[]` con **todos** los avisos (también los ya aceptados), para mostrar la misma revisión al recargar (US7).
- `skipped` / `reviewed`: `reviewStatus === 'skipped'` / `=== 'done'`. Con `reviewed: false` el resumen lleva la marca "sin revisión de la IA" (FR-036).
- `suggested`: lo deducido por la IA (`world.deducedData`), o listas vacías si no hubo IA. La lista fija de mercados y plataformas (P-6) la pone la vista desde `content/`; la aplicación no la conoce.
- Una pelea ganada **nunca** vuelve a `intro` ni `fight` (reglas 5 y 6 exigen `pending`), tampoco tras corregir ni con el mundo en "pendiente de revisión" (FR-009, 003/FR-021).
- Con el mundo en `pendingReview` (se cambió una pieza tras cerrar, P-4) el paso sale de las reglas 4 y 7 a 10 como si estuviera abierto.

## Del mundo 3D a la aplicación (eventos: solo informan)

| Evento | Datos | Cuándo lo emite la vista | Qué hace `boss-flow` (autoBind) |
|---|---|---|---|
| `bossPresented` (nuevo) | `{ worldId }` | Termina, se salta o se interrumpe la presentación (D62). | `session.markZonePresented('boss:' + worldId)` (guarda). Repetido: no hace nada. |
| `bossHit` (nuevo) | `{ worldId, hits }` | Primer y segundo pisotón válido (`hits` 1 o 2). El tercero **no** emite `bossHit` (J4). | Si la pelea está pendiente y `hits` es entero 1 o 2: guarda `max(guardado, hits)` en `world3d.boss.hits[worldId]` y guarda la partida (P-2, FR-040). Si no, lo ignora. |
| `bossDefeated` (ya existe en `ENGINE_EVENTS`; pasa a `WORLD3D_EVENTS`) | `{ worldId, skipped: false }` | Tercer pisotón. `skipped` es **siempre** `false` (D142). | Con `skipped !== false` lo ignora. Si `recordBossFight('won')` devuelve `true`: suma las 10 chispas del premio una sola vez, borra `world3d.boss.hits[worldId]`, guarda y emite `bossRewarded`. Repetido: no hace nada. |

Se reutilizan sin cambios: `zoneEntered` (ver "Entrar a la sala"), `playerFailed { reason: 'enemy' }` (la vista sigue llamando a `session.registerFailure('enemy')` como hoy, D48) y `levelPaused` / `levelResumed` (la pelea se detiene; no hay evento propio).

`bossReached` y `startBossFight` del motor 2D **no** se usan en el mundo 3D: no se añaden a sus listas.

### Entrar a la sala

La vista emite `zoneEntered { zoneId: 'plaza' }` al entrar en la sala **y al cargar una partida que empieza en ella** (T022 lo comprueba; hoy no está garantizado, J3). `boss-flow` lo escucha y emite **una** orden según `stateOf`:

| `step` | Orden |
|---|---|
| `missing`, `needsReview` | `denyBoss` |
| `intro`, `fight`, `review`, `markets`, `summary` | `showBoss` |
| `hidden`, `closed` | ninguna |

Las órdenes solo disparan la reacción del mundo (aparecer, frase de PIX); la vista sigue leyendo `stateOf` para saber qué dibujar. Recibir dos veces la misma orden no debe duplicar efectos.

## Llamadas directas (la vista espera resultado)

Regla A5 de la 007: evento si solo informa, llamada directa si la vista necesita el resultado. Todas comprueban que `stateOf` esté en el paso que les toca; si no, `{ ok: false, reason: 'wrongStep', step }` sin escribir nada. Las que escriben guardan con `session.saveNow()` y devuelven su resultado en `save`.

| Llamada | Paso exigido | Devuelve | Escribe |
|---|---|---|---|
| `requestReview(worldId, { signal })` | `review/request` | `{ ok: true, step }` · `ReviewFailure` | `World.setReview` y guarda (FR-039) |
| `guideReviewPrompt(worldId)` | `review/request` | `{ ok: true, text }` · `{ ok: false, reason: 'failed' }` | Nada |
| `readGuideReview(worldId, rawText)` | `review/request` | como `requestReview` | como `requestReview` |
| `continueWithoutAi(worldId)` | `review/request` | `{ ok: true, step: 'markets', save }` | `World.skipReview()` y guarda |
| `keepWarning(worldId, criterionId)` | `review/decide` | `{ ok: true, step, save }` · `{ ok: false, reason: 'unknownWarning' \| 'notOpen' }` | `World.acceptObservation` y guarda |
| `fixWarning(worldId, criterionId, pieceId?)` | `review/decide` | `{ ok: true, pieceId, zoneId }` · `{ ok: false, reason: 'unknownWarning' \| 'notOpen' \| 'pieceNotInWarning' }` | **Nada** (J7) |
| `confirmMarkets(worldId, { markets, platforms })` | `markets` | `{ ok: true, step: 'summary', save }` · `{ ok: false, reason: 'invalidMarkets' \| 'invalidPlatforms', invalid: string[] }` | `World.confirmDeducedData` y guarda |
| `approveSummary(worldId)` | `summary` | `{ ok: true, closed: true, save }` · `{ ok: false, reason: 'alreadyClosed' \| <motivo de canClose> }` | Cierra, añade `impulse` a `world3d.skills`, guarda y emite `worldClosed` |
| `summaryOf(worldId)` | `summary` o `closed` | `{ ok: true, summary }` · `{ ok: false, reason: 'wrongStep' }` | Nada (solo lectura, P-3) |

### `requestReview` y el modo guía

- Arma la `ReviewRequest` (abajo) con las piezas **vigentes**. Nada más del jugador (FR-038).
- Si `session.aiMode` es `guide` (aviso de IA no aceptado o IA no disponible), no llama a la IA: devuelve `{ ok: false, reason: 'guideMode', canGuide: true, canSkip: true, canRetry: false }` (US6, escenario 5).
- Si no, llama a `ai.reviewWorld(request, { signal })` con una señal que se corta con la del jugador ("Cancelar") **o** a los 45 s (`REVIEW_TIMEOUT_MS = 45000`). Un corte por tiempo se devuelve como `failed`; uno del jugador, como `cancelled`.
- `unavailable` pasa la partida a modo guía (como `noteUnavailable` de `zone-flow.js`) y lo indica con `switchedToGuide: true`.
- **Sin reintento automático**: cada intento puede gastar cupo del servidor. "Reintentar" es del jugador.

`ReviewFailure` = `{ ok: false, reason: 'cancelled' | 'unavailable' | 'busy' | 'failed' | 'badAnswer' | 'guideMode', canRetry, canGuide: true, canSkip: true, switchedToGuide? }`. `canRetry` es `false` con `guideMode` y `cancelled` puede reintentarse. "Modo guía" y "Seguir sin IA" están **siempre** disponibles (SC-006).

Al tener éxito, antes de `World.setReview`, la aplicación normaliza (decisión 3 del plan, sin IA):

1. **Un aviso por criterio** (J8): si llegan dos con el mismo `criterionId`, se unen sus `pieceIds` y se queda la primera explicación. El dominio decide avisos por criterio (`acceptObservation(criterionId)`), así que dos con el mismo criterio dejarían uno sin poder decidirse.
2. **Meta rota** (D72, US3 escenario 3): si la pieza `goal90Days` tiene `extras.failedCriteria` no vacío y ningún aviso `timeAndGoalCoherence` la nombra, se añade (o se amplía el existente con esa pieza) con `brokenGoalWarning.explanation`.
3. Lo sólido de una pieza que tiene algún aviso no se muestra como "Sólida": la pantalla manda el aviso. Una pieza sin frase sólida ni aviso se muestra "Sólida" sin explicación.

`World.setReview` sigue descartando avisos y frases sólidas de piezas que no son del mundo (003/FR-015).

### Mercados y plataformas (`confirmMarkets`)

`markets` y `platforms`: listas de 1 a 3 textos distintos, cada uno de 2 a 40 caracteres tras recortar espacios, sin `isPromise`. Vale tanto lo marcado de la lista fija como lo escrito por el jugador ("Escribir otro"). Se guardan como `World.deducedData = { markets, platforms }` (listas, no texto) con `deducedConfirmed = true`.

### Resumen (`summaryOf`)

`summary = { worldId, pieces: [{ pieceId, content, extras }], markets, platforms, acceptedWarnings: [{ criterionId, pieceIds, explanation }], reviewed, closed }`. Piezas **vigentes** del inventario (FR-026), en el orden del mundo; `extras` trae `publicLabel` del nicho. La vista pone nombres, colores y tarjetitas (D143). Con `closed: true` la pantalla es de solo lectura, sin "Aprobar".

### `approveSummary`

Una sola vez aunque se toque dos veces: la segunda devuelve `alreadyClosed` (el dominio ya devuelve `false`) y no emite ni guarda. Si `canClose` falla, devuelve su motivo sin lanzar (el dominio lanza `DomainError`; `boss-flow` lo comprueba antes). En orden: `World.approveSummary(inventory)`, `world3d.skills` con `impulse` si no estaba, `saveNow()`, emitir `worldClosed { worldId }`.

## De la aplicación al mundo 3D (órdenes)

| Orden | Datos | Quién la emite | Efecto en el mundo |
|---|---|---|---|
| `showBoss` (ya existe) | `{ worldId, step }` | `boss-flow` al entrar a la sala (arriba) | Aparece el Generalista; primera vez, presentación con "Saltar"; si no, `boss.generalist.again` o la frase del paso. |
| `denyBoss` (de `APP_COMMANDS`; pasa a `WORLD3D_COMMANDS`) | `{ worldId, reason: 'missingPiece' \| 'needsReview', pieceIds, zoneIds }` | `boss-flow` al entrar a la sala | Figura apagada (o ninguna si falta pieza); PIX nombra pieza y zona como texto con la voz del dispositivo (no se graba). |
| `bossRewarded` (nueva, J5) | `{ worldId, amount: 10, sparks }` | `boss-flow` tras `bossDefeated` la primera vez | Las 10 chispas caen y vuelan al marcador durante la disolución (P-9); `hud.setSparks(sparks)`. |
| `worldClosed` (de `APP_COMMANDS`; pasa a `WORLD3D_COMMANDS`) | `{ worldId }` | `approveSummary` | El Generalista se forja y se disuelve, luz completa, cápsula, portal, tarjeta de Impulso e isla (FR-025, FR-028 a FR-032). |
| `offerBossReturn` (nueva, J6) | `{ worldId }` | `zone-flow.js` al aprobar o cambiar una pieza | PIX ofrece "Volver con el Generalista"; al tocarlo, viaje como luz a la sala (P-1). Es solo de la vista: no llama a la aplicación. |
| `say` (ya existe) | `{ textId, vars }` | Sin uso nuevo | `boss-flow` no la necesita: las frases del jefe las dice la vista según `stateOf` y las órdenes. |

**`offerBossReturn`** se emite en `commitPlayed` y `commit` de `zone-flow.js`, después de guardar, solo si a la vez: la pieza es de un mundo con `bossFight !== 'pending'`, el mundo no está `closed` y `canFaceBoss` da `ok` (ya no queda ninguna pieza por revisar, FR-021). No la emite `restoreWorld`.

En `events.js` los nombres compartidos con el motor 2D se reutilizan por valor, como ya se hace con `LEVEL_PAUSED`: `WORLD3D_EVENTS.BOSS_DEFEATED = ENGINE_EVENTS.BOSS_DEFEATED`, `WORLD3D_COMMANDS.DENY_BOSS = APP_COMMANDS.DENY_BOSS`, `WORLD3D_COMMANDS.WORLD_CLOSED = APP_COMMANDS.WORLD_CLOSED`. Nuevos: `WORLD3D_EVENTS.BOSS_HIT = 'bossHit'`, `WORLD3D_EVENTS.BOSS_PRESENTED = 'bossPresented'`, `WORLD3D_COMMANDS.BOSS_REWARDED = 'bossRewarded'`, `WORLD3D_COMMANDS.OFFER_BOSS_RETURN = 'offerBossReturn'`.

## Puerto de IA: `reviewWorld`

Sigue siendo operación obligatoria del puerto (`AI_OPERATIONS`). Cambian sus tipos en `ports.js` (único cambio de contrato del puerto, plan, decisión 2):

```text
reviewWorld(request: ReviewRequest, { signal }) → ReviewResult
```

```text
ReviewRequest = {
  worldId: string,
  criteria: { id: string, description: string }[],   // sin cambios
  pieces: Record<pieceId, string>,                    // sin cambios: solo `content` de las cinco piezas
  deduce: ['markets', 'platforms'],
}

ReviewResult =
  | { ok: true,
      solid: { pieceId: string, explanation: string }[],                          // CAMBIA: antes por criterio
      observations: { criterionId: string, pieceIds: string[], explanation: string }[],
      deduced: { markets: string[], platforms: string[] } }                        // CAMBIA: antes Record<string, string>
  | AiError
```

- `criteria` lleva la descripción porque el **modo guía** arma la pregunta en el navegador. El adaptador del servidor **no** la envía: manda solo los ids y el servidor pone instrucción y descripciones (`trusted.js`, FR-034, plan decisión 4).
- `pieces` no lleva `failedCriteria` de la meta (J2): la meta rota la resuelve la aplicación sin IA (arriba). Así a la IA solo viaja el contenido de las piezas (FR-038).
- Límites que hace cumplir `validateReview` (T013): explicaciones de 1 a 280 caracteres; `pieceIds` del mundo; `criterionId` de los criterios pedidos; `markets` y `platforms` de 1 a 3 elementos de 2 a 40 caracteres; texto con promesas o cifras de mercado se descarta (D66, FR-014). Si la forma no cumple: `badAnswer`.
- Modo guía: `GUIDE_KINDS.REVIEW` (ya existe). `guidePrompt('review', request)` y `readGuideAnswer('review', request, rawText)` usan el mismo `validateReview`.
- La demostración (`demo-ai-adapter.js`) pasa a la forma nueva en la misma tarea que cambia el tipo (riesgo del plan): `solid` por pieza y `deduced` con listas.

## Datos que guarda la partida

### `World` (dominio, dentro de `worlds`)

- **`solid`** (nuevo): `{ pieceId, explanation }[]`. `setReview({ observations, solid, deducedData }, inventory)` lo guarda filtrando piezas que no son del mundo y explicaciones vacías. `skipReview()` lo deja vacío. `onPieceChanged()` lo vacía (J9). `toData()` lo incluye; `fromData()` sin `solid`, o con forma inválida, da `[]`.
- `deducedData` pasa a ser `{ markets: string[], platforms: string[] }` cuando lo escribe este flujo. Partidas viejas pueden traer otra forma (`Record<string, string>`): `stateOf` trata como vacío lo que no sean listas de textos.
- `onPieceChanged()` además pone `deducedConfirmed = false` y conserva `deducedData` (J9).
- `canClose()` además exige `deducedConfirmed` (`reason: 'marketsPending'`) (J10).

### `world3d` (sesión)

| Campo | Forma | Lectura tolerante | Cuándo se escribe |
|---|---|---|---|
| `boss` (nuevo) | `{ hits: { [worldId]: 1 \| 2 } }` | Falta o forma mala → `{ hits: {} }`; entradas con valor fuera de 1 o 2 se descartan | `bossHit`; se borra la entrada al ganar |
| `skills` (nuevo) | `string[]` (`['impulse']`) | Falta o no es lista de ids → `[]`; sin duplicados | `approveSummary`; nunca se quita (D91) |
| `zonesPresented` (ya existe) | gana `'boss:world-1'` | sin cambios | `bossPresented` |
| `sparksCollected` / `sparks` (ya existen) | ganan `boss-w1-reward-1..10` y `ledge-1..3` | sin cambios | premio (una sola vez) e isla |

- `readWorld3dState` debe copiar `boss` y `skills`: `toSavedGame` la usa como copia limpia y lo que no copie se pierde en cada guardado (ajuste A12 de la 007).
- `SAVED_GAME_VERSION` **no cambia**. Una partida sin `world3d.boss`, sin `world3d.skills` o sin `World.solid` se abre con valores vacíos y la pelea pendiente.
- El premio se suma con un método de sesión que recoge varias chispas con **un solo guardado** (`collectSparks(ids)` o equivalente): cada id cuenta para los consejos como cualquier chispa y no se repite (J5).
- `resume` no cambia: el punto de retorno sigue siendo la sala (`screen: 'map'`). Las pantallas `bossReview` y `summary` de `SCREENS` se quedan solo para leer partidas del motor 2D.

### Momentos de guardado (FR-039)

Cada golpe 1 y 2, pelea ganada con su premio, presentación vista, revisión recibida (IA o guía), revisión saltada, cada aviso aceptado, mercados confirmados, mundo cerrado con la habilidad y chispas de la isla. T060 (`resume.test.js`) prueba aceptar un aviso y cerrar.

---

## Revisión del arquitecto (T003, 2026-12-16)

Ajustes respecto al plan y a `tasks.md`, ya aplicados arriba. Las tareas afectadas deben seguir este contrato, no el texto anterior.

| # | Ajuste | Motivo | Afecta |
|---|---|---|---|
| J1 | `stateOf` es pura y es la única fuente del paso; las órdenes solo disparan efectos. | Evita dos verdades sobre en qué paso está el encuentro. | T010, T022 |
| J2 | `ReviewRequest.pieces` no cambia (solo `content`); `failedCriteria` no viaja. | La meta rota se resuelve sin IA (decisión 3) y a la IA solo viajan las piezas (FR-038). El plan decía enviar `failedCriteria`. | T008, T013, T015 |
| J3 | La vista debe emitir `zoneEntered { zoneId: 'plaza' }` al entrar y al cargar en la sala. | Hoy no está comprobado que la sala lo emita. | T022 |
| J4 | `bossHit` solo para los golpes 1 y 2; el tercero es `bossDefeated`. | Golpes guardados 0 a 2 (plan, "Datos"); evita guardar "3 golpes" con la pelea aún pendiente. | T004, T010, T022 |
| J5 | Orden nueva `bossRewarded` y premio como 10 ids `boss-w1-reward-1..10` con un solo guardado. | El bus no devuelve respuesta y la vista necesita el total para el marcador. Un único id (`boss-w1-reward`) no sirve con `collectSpark`, que suma 1. | T004, T008, T010, T022 |
| J6 | Orden nueva `offerBossReturn`. | `tasks.md` pide la oferta "Volver con el Generalista" desde `zone-flow.js` pero no le daba nombre ni condición. | T008, T010, T022 |
| J7 | `fixWarning` acepta `pieceId` opcional. | Un aviso puede nombrar dos piezas y la pantalla es por pieza: hay que saber a qué zona ir. | T010, T022 |
| J8 | Un aviso por criterio (la aplicación une duplicados). | `acceptObservation(criterionId)` decide el primero que encuentra; un duplicado quedaría abierto para siempre y bloquearía `canClose`. | T010; conviene que T005 lo pruebe también en el dominio |
| J9 | `onPieceChanged` vacía `solid`, pone `deducedConfirmed = false` y conserva `deducedData`. | Sin esto, tras cambiar una pieza y seguir sin IA, `skipReview` dejaría `deducedConfirmed` en `true` y se saltaría el paso de mercados; conservar `deducedData` permite saber que la revisión es repetida (`again`). | T005, T009 |
| J10 | `canClose` exige `deducedConfirmed` (`marketsPending`). | FR-016 pide confirmación explícita; hoy el dominio cerraría sin ella. | T005, T009 |
| J11 | No hay `world3d.boss.presented`: la presentación usa `zonesPresented` con `boss:world-1`. | `tasks.md` (T004) pide `world3d.boss { hits, presented }`, pero la tabla "Datos" del plan ya usa `zonesPresented` y `markZonePresented` existe. Una sola fuente. | T004, T008 |
| J12 | `deduced` del puerto pasa a listas (`{ markets: string[], platforms: string[] }`). | El plan cambia `deducedData` a listas pero no el tipo de `ReviewResult`. | T008, T013, T014 |

## Revisión del arquitecto de la Fase 1 (T012, 2026-12-17)

Revisados `boss-flow.js`, `events.js`, `ports.js`, `game-session.js`, `zone-flow.js` y `domain/world.js` con sus pruebas. Capas correctas (`boss-flow.js` solo importa `./events.js` y `./ports.js`; lo prueba `architecture.test.js`). Principio I: `boss-flow.js` solo lee el inventario (`piecesOfWorld`, `get`, `pendingIds` vía `canFaceBoss`); `zone-flow.js` solo añade la emisión de `offerBossReturn` después de guardar. Desviaciones aceptadas:

| # | Desviación | Decisión |
|---|---|---|
| J13 | `extras.failedCriteria` de la meta es **texto separado por comas** (`goal-rules.js` hace `missing.join(',')`), no una lista. "No vacío" en la regla de meta rota significa texto con algo tras recortar espacios. | Aceptada: `goal-rules.js` es la fuente y no cambia. |
| J14 | `content.criteriaDescriptions?: Record<criterionId, string>` opcional, inyectado por `main.js` desde `content/`. `ReviewRequest.criteria[i].description` sale de ahí; si falta, el id. | Aceptada: el contrato pide la descripción para el modo guía y la aplicación no puede importar `content/`. T027 debe pasarlo. |
| J15 | `content.brokenGoalWarning` lo inyecta `main.js` (texto de `contenido.md`). Si falta, no se añade el aviso fijo. | Aceptada (ya era la forma de `createBossFlow`). T027 debe pasarlo. |

Firma resultante: `createBossFlow({ session, ai = session.ai, events, content: { worldId, rewardSparkIds, brokenGoalWarning, criteriaDescriptions? }, isPromise = () => false, autoBind = true })`.

Correcciones pequeñas hechas en T012: si el adaptador lanza al cortar el jugador, `requestReview` devuelve `cancelled` (antes `failed`); si `collectSparks` rechaza los ids del premio, la pelea ganada se guarda igual.

### Pendiente fuera de este contrato

- **FR-012 de la spec** dice "por criterio, 'sólido' o 'aviso'"; el plan (decisión 2) y este contrato muestran **lo sólido por pieza** y los avisos por criterio. Conviene que el PM ajuste el texto de FR-012 a lo aprobado en el plan.
- La lista fija de mercados y plataformas y el texto `brokenGoalWarning` salen de `contenido.md` (T001, T002).
