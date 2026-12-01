# Contrato: zonas con juego propio (Mundo 1, zonas 2 a 5)

**Feature**: 007-mundo-1-zonas · **Plan**: [plan.md](../plan.md), "Contratos"

**Estado**: revisado por el arquitecto (T002, 2026-11-28) contra `events.js`, `ports.js`, `zone-flow.js`, `game-session.js`, `adapters/ai/*`, `zone-view.js`, `zone-runtime.js` y `screens/zone.js`. Los ajustes ya están aplicados en las tablas de abajo; la sección final "Revisión del arquitecto (T002)" explica cada uno y lo que deben cuidar las tareas.

**Cambio del 2026-11-30 (D77 a D80; revisado por el arquitecto en T054, ajustes E1 a E14):** la zona 2 pasa a ser la escalada de la especialidad. Lo que este contrato dice de señales, radar, yunque y caminos (`signalCollected`, `collectSignal`, `world3d.signals`, `nichePaths`) queda **reemplazado** por la sección final "Zona 2: escalada de la especialidad". Las zonas 3 a 5 no cambian.

Amplía [006/contracts/eventos-3d.md](../../006-motor-3d/contracts/eventos-3d.md) y el puerto de IA de [005/contracts/puertos.md](../../005-version-jugable-minima/contracts/puertos.md). Lo que no aparece aquí sigue igual. Lo programa `backend` (Sonnet) en `src/application/events.js` y `ports.js`; lo revisa `arquitecto`.

## Regla de oro (sin cambios)

**Ningún evento del mundo 3D aprueba, cambia ni descarta una pieza.** Recoger una señal, lanzarla al radar, forjar en el yunque, hablar con una persona, llevarla a la cápsula, colocar bloques, subir a un piso y pasar una meta por el detector solo informan o abren la tarjeta. Fijar una pieza sigue siendo exclusivo del botón "Aprobar" de `screens/zone.js`, que `zone-view.js` traduce en `approveZoneChoice` o `changeZoneChoice` (constitución, principio I; 007/FR-005). Los juegos de `presentation/world3d/games/` **no reciben** `zoneFlow` ni ninguna función que apruebe (ajuste A3).

## Tipos de zona

`ZoneContent` (definido en `src/application/zone-flow.js`) gana el campo **`zoneKind`** (ajuste A1: no `kind`, que ya usan `request.kind` y los objetos del layout):

- `'catalog'` (por defecto si falta): la zona 1, sin cambios de forma ni de comportamiento.
- `'played'`: zonas 2 a 5. No usa `options`, `criteria`, `ratings`, `sheetFields` ni `recommendation`. Trae:
  - `rules`: id de sus reglas en `application/zones/` (`'niche'`, `'audience'`, `'time'`, `'goal'`). La aplicación resuelve el id con un registro propio (`application/zones/index.js`); el contenido solo da el texto.
  - `proposalKind`: `'nichePaths'`, `'personas'`, `'goals'` o `null` (zona 4).
  - `rulesData`: los datos fijos que necesitan las reglas, copiados del contenido por `main.js` (ajuste A2): ids y lecturas de los 9 nichos, pisos 2/5/10 con sus publicaciones por semana y rutina, indicadores por fuente de ingreso, metas trampa y de respaldo, etc. La aplicación no importa `content/`.
  - `nextZoneId`: `audience`, `timeAvailable`, `goal90Days` y `'plaza'` para la zona 5. Se escribe explícito: `nextZoneOf()` de `zones.js` excluye a propósito el puente a la plaza.
  - `introTextId` como en 006.

## Elección estructurada (`ZoneChoice`)

Lo que el juego entrega a la vista cuando el jugador quiere aprobar. Nunca incluye datos que no deban salir (por ejemplo, los bloques de la balanza).

| Zona | `choice` |
|---|---|
| `niche` | ~~`{ type: 'path', proposalId }`~~ (retirada, D79; convive hasta T065) · `{ type: 'climb', stallId, ownMain?, sub, micro }` · `{ type: 'own', mainNiche, subNiche, microNiche, publicLabel? }` (tres niveles obligatorios, E7). Ver "Zona 2: escalada". |
| `audience` | `{ type: 'capsule', primaryId, secondaryId? }` (ids de propuestas o de personas propias, `own-1`, `own-2`…) |
| `timeAvailable` | `{ type: 'floor', floor: 2 \| 5 \| 10 }` · `{ type: 'own', hoursPerWeek }` |
| `goal90Days` | `{ type: 'proposal', proposalId }` · `{ type: 'fallback', templateId }` · `{ type: 'own', indicator, target, deadlineDays, weeklyPosts, text? }` |
| todas | `{ type: 'current' }`: confirmar la pieza "por revisar" tal como está (FR-045, ajuste A7). |

Las personas propias de la zona 3 viven en el estado del juego hasta aprobar; para aprobar, `choice` lleva además `ownPersonas: { [id]: { name, age?, country?, seeks?, spending? } }` con solo las que están en la cápsula.

Las metas con `trap: true` del contenido no tienen `ZoneChoice`: no pueden llegar a la tarjeta (007/FR-040).

`proposalId` es el id que **pone la aplicación** a cada elemento validado (`p1`, `p2`…), nunca uno que venga de la IA (ajuste A6).

## Del mundo 3D a la aplicación (eventos nuevos o ampliados)

| Evento | Datos | Cuándo | Qué hace la aplicación |
|---|---|---|---|
| ~~`signalCollected`~~ (se retira, D79) | `{ zoneId: 'niche', signalId }` | El jugador recoge una señal. | `zone-flow` lo escucha (autoBind) y llama a `collectSignal`: la añade a `world3d.signals` si es uno de los 9 ids de `rulesData` y no estaba (D71). No suma chispas. **No aprueba.** |
| `chosenForApproval` | `{ zoneId, choice }` (además de `{ zoneId, optionId }` y `{ zoneId, ownText }` de 006) | Subir a un camino, "Aprobar" en la cápsula, estar en un piso, elegir una meta. | **Solo informa** (como hoy: nadie en la aplicación lo escucha). La vista pide el borrador con `prepareApproval` y abre la tarjeta ella misma (ajuste A4). **No aprueba.** |

**Ya no son eventos** (ajuste A5): `proposalsRequested` y `goalChecked`. La vista necesita su resultado (propuestas, modo guía, criterios del detector), y el bus no devuelve respuestas; por eso se llaman directamente, igual que hoy `explainOtherOption` y `recommendOption`:

- `zoneProposals.requestProposals(zoneId, input, { fresh? })`: yunque terminado (zona 2), entrada en la zona 3, primera meta pasada por el detector (zona 5) o "Reintentar" (`fresh: true`).
- `zoneFlow.checkGoal(zoneId, goalRef)`: una meta cruza el detector. Puro, sin guardar.

`chosenForApprovalData(zoneId, choice)` de `events.js` se amplía con la tercera forma: exactamente una de `optionId`, `ownText` o `choice` (objeto con `type` de texto); si no, `null`. Las pruebas actuales de las dos formas de 006 no cambian.

## De la aplicación al mundo 3D (comandos nuevos)

| Comando | Datos | Efecto en el mundo |
|---|---|---|
| `showProposals` | `{ zoneId, items, fromCache }` | Coloca los caminos, personas o metas como objetos de la zona (007/FR-008). `items` ya validados, filtrados y con su `id` puesto por la aplicación. Lo emite `requestProposals` al tener éxito y `restoreWorld` para las propuestas guardadas de zonas no aprobadas. |
| `proposalsFailed` | `{ zoneId, reason, canGuide, canOwn }` | PIX explica sin mensajes técnicos y el mundo destaca la terminal de respuesta propia (FR-047). |
| `announceBoss` | `{ worldId }` | PIX dice que llega el jefe del mundo; el jefe aún no aparece (D70, FR-056). Solo lo emite `commit` la **primera** vez que se aprueba la zona 5 (no al cambiarla ni en `restoreWorld`). No confundir con `showBoss` de 006, que no se emite en esta feature. |

Regla para la vista: los comandos actualizan **el mundo** (objetos, luces, PIX); el valor que devuelve `requestProposals` sirve **a las pantallas** (por ejemplo, abrir el modo guía). La vista no reacciona dos veces al mismo resultado.

Se reutilizan `openBridge` (con `zoneId: 'plaza'` tras la zona 5), `lightZone`, `setChosen` y `say`. En zonas `played`, `setChosen.optionId` es el `choiceId` guardado en la pieza (ajuste A8): `proposalId`, `own`, `'2'`/`'5'`/`'10'`, `templateId`; `zone-runtime` debe tolerar un id que no sea una máquina de opción.

## Casos de uso nuevos o cambiados (`zone-flow.js`, `zone-proposals.js`)

| Caso de uso | Devuelve | Requisito |
|---|---|---|
| `collectSignal(signalId)` | `{ ok: true, signals, duplicate }` · `{ ok: false, reason: 'unknownSignal' }` | FR-012, FR-013, D71 |
| `requestProposals(zoneId, input, { fresh? })` | `{ ok: true, items, fromCache, fromFallback }` · `{ ok: false, reason, canGuide, canOwn, guide?: { kind, request }, switchedToGuide? }` | FR-016, FR-021, FR-038, FR-046 a FR-049, FR-054 |
| `readProposalsGuideAnswer(zoneId, input, rawText)` | igual que arriba | US6, escenarios 2 y 3 |
| `checkGoal(zoneId, goalRef)` (`goalRef` = `{ goalId }` del contenido, `{ proposalId }` o `{ own: {...} }`) | `{ ok: true, passed, trap, criteria: { number, date, fitsTime, tiedToIncome }, missing: string[] }` · `{ ok: false, reason }` | FR-037, FR-039, FR-040 |
| `prepareApproval(zoneId, choice)` | `{ ok: true, draft: { content, extras, origin, warnings, editable } }` · `{ ok: false, reason }` (`'noPrimary'`, `'trapGoal'`, `'invalidChoice'`, `'unknownProposal'`, `'notCatalog'`…) | FR-018, FR-025, FR-027, FR-035, FR-042, D72 |
| `approveZoneChoice(zoneId, { choice, edits? })` / `changeZoneChoice(zoneId, { choice, edits? })` en zonas `played`; en la zona 1, las formas de 006 sin cambios | como en 006 | FR-005, FR-044, FR-045 |

- `prepareApproval` no escribe nada: ni inventario ni sesión.
- **La aprobación no recibe el borrador** (ajuste A4): recibe la misma `choice` y las ediciones permitidas (`edits`: `publicLabel`, `mainNiche`, `subNiche`, `microNiche` en la zona 2; nada en las demás). `commit` vuelve a llamar a `prepareApproval`, aplica y valida `edits`, y aprueba. Así la presentación no puede fijar un contenido, unos extras o un origen que las reglas no hayan armado, y una meta trampa no se aprueba aunque alguien construya la llamada a mano.
- `draft.editable` dice qué campos ofrece editar la tarjeta. `warnings` lleva lo que la tarjeta debe mostrar: persona no iluminada en la cápsula, criterios que no cumple la meta propia (D72), campos pendientes.
- Las operaciones de catálogo (`inspectOption`, `recordMinigame`, `recommendOption`, `explainOtherOption`, `readOtherGuideAnswer`) devuelven `{ ok: false, reason: 'notCatalog' }` en una zona `played`; `enterZone` devuelve un estado propio de la zona `played` (estado de la pieza, `choiceId` actual, propuestas guardadas válidas) y no lee `options`.

### Forma de la pieza al aprobar

- `content`: resumen legible de 2 a 500 caracteres (dominio sin cambios). **Debe contener todo lo que, al cambiar, debe dejar "por revisar" a las piezas que dependen**: el dominio solo marca dependientes cuando cambia `content`, no cuando cambian solo los `extras` (ajuste A9).
- `extras`: solo texto plano (`cleanExtras` del dominio lanza con otro tipo). Listas como texto separado por comas (`pendingFields`, `failedCriteria`, `countries`); números como texto (`hoursPerWeek`, `floor`, `target`, `weeklyPosts`, `deadlineDays`).
- `extras.choiceId`: id de lo aprobado, para `setChosen` y para que `restoreWorld` y la vista sepan qué mostrar sin leer `options`.
- `origin`: uno de `PIECE_ORIGIN` (`ai`, `aiEdited`, `player`, `catalog`); lo decide la regla, nunca la vista.
- `changeZoneChoice` y `sameChoice`/`useChange` comparan **`content` y `extras`** en zonas `played` (cambiar solo la etiqueta pública es un cambio válido).

## Puerto de IA: operación opcional `proposeZoneItems`

```text
proposeZoneItems(request, { signal, fresh }) → { ok: true, items } | AiError
```

`request`: `{ kind, worldId, instruction, pieces: { incomeSource, niche?, audience?, timeAvailable? }, signals: string[], input }`. Se añade a `AI_OPTIONAL_OPERATIONS`. Sin ella (o en modo guía), la zona usa el modo guía o el respaldo. `pieces` lleva solo lo aprobado de las piezas que la zona necesita; `signals`, los nombres de los nichos recogidos (no los ids); `input`, lo del juego (tema del yunque, respuesta de "Recomiéndame"), siempre marcado como dato con `asData`. Nunca lleva bloques de la balanza.

| `kind` | Cada elemento | Cantidad que valida el adaptador |
|---|---|---|
| ~~`nichePaths`~~ (se retira, D79; lo sustituye `nicheBatch`) | `{ mainNiche, subNiche, microNiche, publicLabel, advantage, risk, recommended }` | 2 a 4, distintos, exactamente uno recomendado |
| `nicheBatch` | ver "Zona 2: escalada" | IA directa: 2 o 3 nuevas; modo guía: 3 a 9 (validador con la petición, E5) |
| `stallRecommend` | `{ stallId, reason }` (no es tipo de guía, E6) | exactamente 1 |
| `personas` | `{ name, balloon, age, sex, countries, interests, problems, desires, spending, seeks, fit, fitReason }` (campos desconocidos como `null`, nunca inventados) | 4 a 6, distintas |
| `goals` | `{ text, indicator, target, deadlineDays, weeklyPosts, incomeLink, recommended }` | 3 a 5, exactamente una recomendada |

Validación (`src/adapters/ai/validate.js`): forma y límites de longitud; textos limpios con `cleanText`; cualquier elemento con `containsPromise` en alguno de sus textos se descarta (D66); si quedan menos del mínimo, `AiError` con motivo `badAnswer`.

**El detector no está en el adaptador** (ajuste A10): el adaptador no conoce el piso ni los indicadores aprobados. En `goals`, la aplicación pasa cada meta por `goal-rules.detect` y descarta las que no pasan; si quedan menos de tres, completa con metas de respaldo del contenido; si la recomendada se descartó, no se marca ninguna como recomendada por la IA y se usa la regla de respaldo del contenido. *Propuesta del arquitecto; el PM la confirma en `contenido.md` o en la spec.*

**Reintento** (`requestProposals`): un solo reintento, y solo si el motivo es `badAnswer` o `failed`. `cancelled` no reintenta. `unavailable` pasa la partida a modo guía como hoy (`noteUnavailable`) y devuelve `switchedToGuide`. Tras el reintento fallido: `proposalsFailed` con `canGuide` y `canOwn`.

Modo guía: `GUIDE_KINDS` de `ports.js` gana `NICHE_PATHS: 'nichePaths'`, `PERSONAS: 'personas'`, `GOALS: 'goals'` (los mismos valores que `request.kind`). `guidePrompt(kind, request)` y `readGuideAnswer(kind, request, rawText)` de `adapters/ai/guide.js` los aceptan con el mismo validador que la IA directa. **Una sola fuente de nombres** (ajuste A11): los tipos nuevos se leen de `GUIDE_KINDS`; no se añaden a `ZONE_TASKS` (`prompts.js`) ni a `ZONE_GUIDE_KINDS` (`zone-flow.js`), que siguen solo para la zona 1.

## Datos que guarda la sesión

`world3d` gana:

- `signals: string[]`: ids de los nichos oficiales recogidos, sin repetir.
- `zoneProposals: { [zoneId]: { kind, items, basedOn } }`, donde `basedOn = { pieces: { [pieceId]: content }, input }`.

Reglas (ajuste A12):

- **`readWorld3dState` también se usa al guardar** (`toSavedGame` la llama como copia limpia): si no se añaden ahí los dos campos, se pierden en silencio en cada guardado.
- Lectura **tolerante, sin lanzar**: si faltan o vienen mal, `[]` y `{}` (como `zonesPresented`), no como `sparks`, que hoy hace ilegible la partida. Una zona de `zoneProposals` con forma inválida se descarta sola.
- Comprobación de forma en la aplicación al leer: `kind` conocido, de 1 a 6 elementos, todos los textos cadenas de como mucho 300 caracteres, ids `p1`…`p6`, `basedOn` con cadenas de como mucho 500. La aplicación no puede importar `containsPromise` (está en `adapters/`); lo guardado ya pasó el filtro y siempre se muestra como texto.
- `basedOn` guarda las piezas de las que dependía la petición **y el `input`** (tema del yunque, respuesta de "Recomiéndame"): si el jugador forja otro tema, los caminos guardados no sirven. Las señales no entran en `basedOn`.
- `SAVED_GAME_VERSION` no cambia. `playerContext.interests` se sigue leyendo de partidas viejas aunque ya no se use (ajuste A13).
- Los bloques de la balanza, el estado de la cápsula, la escalera del yunque y las personas propias sin aprobar **no** se guardan. Tras recargar a mitad de zona, el jugador vuelve a la entrada con las propuestas guardadas; si estaba en el modo guía sin pegar la respuesta, vuelve a pedir las propuestas (la pregunta se rearma con lo guardado).

---

## Revisión del arquitecto (T002, 2026-11-28)

Ajustes ya aplicados arriba, con su motivo. Cada tarea afectada lo lleva anotado en [tasks.md](../tasks.md).

| # | Ajuste | Motivo en el código actual | Tareas |
|---|---|---|---|
| A1 | `ZoneContent.zoneKind` en lugar de `kind`. | `kind` ya significa otra cosa en `request.kind` (IA), en los objetos del layout (`option`, `other`, `recommend`) y en `onAction` de `zone-view.js`. | T008, T012 |
| A2 | Las zonas `played` traen `rulesData`; `main.js` copia el contenido a `ZoneContent`. | `application/` no puede importar `content/` (prueba de arquitectura), y las reglas necesitan pisos, indicadores, trampas y los 9 ids de nicho. | T008, T012, T045 |
| A3 | Los juegos de `games/` (no solo `*-logic.js`) no importan `application/`; reciben de `zone-view.js` callbacks que solo informan o piden abrir la tarjeta. | Hoy la prueba solo prohíbe la aplicación a `minigames/`. Si un `*-game.js` recibiera `zoneFlow`, podría aprobar sin pasar por la tarjeta. | T009, T010, T017, T023, T029, T035 |
| A4 | `chosenForApproval` solo informa; la vista llama a `prepareApproval` y abre la tarjeta; aprobar recibe `{ choice, edits }` y vuelve a armar la pieza. | Hoy nadie escucha `chosenForApproval`: la tarjeta la abre `zone-view.js`, no la aplicación. Pasar el borrador de vuelta dejaría a la presentación decidir contenido, extras y origen. | T003, T007, T008, T011 |
| A5 | `proposalsRequested` y `goalChecked` pasan a llamadas directas; los comandos `showProposals` y `proposalsFailed` se quedan. | El bus de `events.js` no devuelve respuestas, y la vista necesita el resultado (modo guía, criterios). Es el mismo patrón de `explainOtherOption` y `recommendOption`. Enlazar el evento y además llamar al método ejecutaría dos veces la petición a la IA. | T003, T004, T007, T008 |
| A6 | Los ids de las propuestas los pone la aplicación (`p1`…). | La IA no es fuente fiable de ids, y `choiceId` y `setChosen` dependen de ellos tras recargar. | T006, T008 |
| A7 | `choice: { type: 'current' }` para "Confirmar" una pieza por revisar. | Tras cambiar una pieza anterior, las propuestas de la zona se descartan (`basedOn` cambió) y el `proposalId` original ya no existe; sin esta forma no se puede confirmar la respuesta anterior (FR-045). | T007, T008, T011, T043 |
| A8 | `extras.choiceId` en cada pieza `played`; `setChosen` usa ese id. | `currentOf` y `restoreWorld` hoy derivan el `optionId` buscando el texto en `zone.options`; en las zonas `played` daría `null` y el mundo no sabría qué encender. | T008, T010 |
| A9 | `content` resume todo lo que debe propagar "por revisar"; `sameChoice`/`useChange` comparan también `extras` en zonas `played`. | `Inventory.approve` solo marca dependientes si cambia `content`; `commit` hoy rechaza como `sameChoice` un cambio que solo toca `extras` (por ejemplo, la etiqueta pública). | T007, T008, T043 |
| A10 | El detector vive en la aplicación; el adaptador valida 3 a 5 metas y la aplicación filtra y completa con respaldo. | El adaptador no conoce el piso ni la fuente aprobados. Pedir "exactamente 3 que pasen el detector" al validador no se puede cumplir allí. | T005, T006, T008, T033 |
| A11 | Una sola lista de tipos de guía: `GUIDE_KINDS` de `ports.js`. | Hoy hay tres listas paralelas (`GUIDE_KINDS`, `ZONE_TASKS`, `ZONE_GUIDE_KINDS`); una cuarta copia invita a que se desalineen. | T005, T006 |
| A12 | `signals` y `zoneProposals` se añaden en `readWorld3dState`, con lectura tolerante y comprobación de forma. | `toSavedGame` pasa por `readWorld3dState`: lo que no esté allí no se guarda. Las pruebas de `session-3d.test.js` comparan `world3d` con `deepEqual` y hay que actualizarlas en T003. | T003, T004 |
| A13 | `WORLD_1_INTERESTS` y `setInterests` se retiran solo en la integración (T045), a la vez que `main.js`; la lectura de `interests` de partidas viejas se mantiene. | `main.js` importa `WORLD_1_INTERESTS` y lo pasa a la sesión. Si T016 lo borra antes, la página no carga. La zona 1 sigue enviando `playerContext.interests` (vacío en 3D) sin cambios. | T016, T045 |

### Riesgo de romper la zona 1 (puntos concretos)

Además de que las pruebas de la zona 1 sigan en verde, estos sitios leen `options` sin comprobar y fallan con una zona `played`:

- `zone-flow.js`: `currentOf`, `zoneState`, `inspectOption`, `recommendOption`, `buildOtherRequest`, `restoreWorld` → ramificar por `zoneKind` antes de tocar `options`.
- `zone-view.js`: `chosenOptionOf` (`zone?.options.find` lanza si la zona existe sin `options`), `openScreen` (exige `zoneScreens[zoneId]`), `startMinigame` y `onAction` → las zonas `played` se delegan a `zone-games.js` antes de llegar ahí.
- `zone-runtime.js`: el nombre del cartel lee `content[zoneId].options`, `.other.name` y `.recommend.name` → los objetos de las zonas `played` se declaran con su propio tipo y texto.
- `loading.js`: `requiredModels(WORLD_1_LAYOUT)` exige todos los modelos de `zoneObjects`; con `radar`, `torre` y `detector` en el layout, la pantalla de carga esperaría a los tres. Pasar `zoneIds` o marcarlos como no esenciales (SC-011).
- `zones.js`: `toZoneContent` es solo para la zona 1; las zonas `played` se construyen con otra función, y `zoneText` solo lee `WORLD_1_ZONE_SCREENS` (las frases nuevas van en `pix-lines.js`).

### Capas

Sin cambios en las reglas: `application/zones/*` importa solo `domain/` y su propia capa; `zone-proposals.js` importa `ports.js` y `events.js`; `content/world-1/zone-*.js` no importa nada y escribe `proposalKind` y `rules` como texto (la prueba de contenido comprueba que coinciden con `GUIDE_KINDS`). La prueba de arquitectura gana: `presentation/world3d/games/**` no importa `application/` ni `domain/`; `application/zones/**` no importa `three` ni `presentation/`.

### Hueco que debe resolver el PM antes de T033 y T034

El detector necesita "indicadores ligados a la fuente de ingreso", pero la pieza `incomeSource` guarda el **texto** de la opción, no su id, y puede ser una fuente propia ("Otra"). La regla propuesta: la aplicación busca el id comparando el texto con las opciones de la zona 1 (como hace `currentOf`); si es una fuente propia, valen los indicadores generales que defina `contenido.md`. Falta en `contenido.md` (T001): la lista de indicadores para fuente propia y la regla de la recomendada cuando la IA no la da (A10).

---

## Notas de implementación (T003 a T008, 2026-11-28)

Cambios decididos por el coordinador y detalles que fijó el backend. Lo programado está en `src/application/` y `src/adapters/ai/`.

1. **Metas: campos estructurados y filtro de promesas solo en texto libre.** Una meta se valida por sus campos (`indicator` de la lista, `target` numérico mayor que 0, `deadlineDays`, `weeklyPosts`). El texto visible de la meta lo arma el juego a partir de esos campos; `text` e `incomeLink` son descripciones libres y opcionales. El filtro de lenguaje de promesa (`garantiz`, `vas a ganar`, `dinero fácil`, cifras de dinero) se aplica a todo texto libre; el número de seguidores **no** descarta una meta (`containsPromiseLanguage`). `containsPromise` general sigue igual para el resto de textos.
2. **Lista de indicadores** (`GOAL_INDICATORS` en `validate.js`): `followers`, `posts`, `sales`, `subscribers`, `custom`, `portfolioPieces`, `brandPitches`, `deals`, `linkClicks`, `waitlist`. `other` pasa a llamarse `custom`.
3. **Sin reintento propio.** La aplicación no reintenta sola una llamada a la IA (regla de `backend`): una petición, una llamada. El reintento lo pide el jugador volviendo a llamar a `requestProposals(zoneId, input, { fresh: true })`. `proposalsFailed` y el resultado traen `canRetry` (`true` solo con `badAnswer` o `failed`). Esto sustituye al "un solo reintento" automático de la sección "Puerto de IA".
4. **Resultado de `requestProposals`**: además de lo anterior, `reason: 'guideMode'` (modo guía sin respaldo; no emite `proposalsFailed`), `'unavailable'` (el puerto no trae `proposeZoneItems`) y `canRetry`. Si la zona tiene `fallbackItems` en sus reglas (metas de respaldo), se devuelve `{ ok: true, fromFallback: true, items }` y se muestra; el respaldo no se guarda como respuesta de la IA.
5. **Interfaz de las reglas** (`application/zones/index.js`): `prepare(ctx, choice, edits)`, `detect?(ctx, goalRef)`, `refineProposals?(ctx, items, input)`, `fallbackItems?(ctx, input)`. `ctx = { zone, rulesData, pieces: { [id]: { content, extras, status } }, proposals, input, signals }`. El registro `ZONE_RULES` está vacío hasta T015, T021, T027 y T033; `createZoneFlow` y `createZoneProposals` aceptan `rules` para sustituirlo en pruebas.
6. **Datos del contenido que la aplicación lee**: `rulesData.niches: [{ id, name }]` (las nueve señales, para `collectSignal` y los nombres de la petición) y `proposalPieces` (opcional: piezas que alimentan las propuestas; si falta, las dependencias de la pieza; la zona de la meta debe declararlo para incluir la audiencia).
7. **Otros**: `prepareApproval(zoneId, choice, edits?)`; `restoreWorld` vuelve a mostrar las propuestas guardadas y vigentes de las zonas sin aprobar; `enterZone` en una zona `played` devuelve `{ zoneKind, status, choiceId, currentText, currentExtras, proposalKind, proposals, signals }`.

---

## Zona 2: escalada de la especialidad (D77 a D80, 2026-11-30)

**Estado**: revisado por el arquitecto (T054, 2026-11-30) contra el código actual (`zone-flow.js`, `zone-proposals.js`, `proposal-shape.js`, `game-session.js`, `zones/niche-rules.js`, `ports.js`, `adapters/ai/*`, `zone-view.js`, `zone-games.js`, `zone-runtime.js`, `world.js`, `physics3d.js`, `scene.js`, `camera-math.js`, `route-math.js`, `layout.js`) y la maqueta aprobada (`docs/arte/3d/maquetas/maqueta/escalada.js`). Las respuestas Z2-1 a Z2-6 están decididas (D80). Los ajustes E1 a E14 ya están aplicados abajo; la tabla final explica cada uno. Requisitos: spec 007, US1 y FR-012 a FR-020d.

### Regla de oro (igual)

Acercarse a un puesto, subir a una torre, saltar a una plataforma, pedir otras opciones, volver a las anteriores, escribir la propia, caer, llegar a la cima y abrir la tarjeta de la bandera **no aprueban**. El juego (`games/climb-*.js`) recibe callbacks que solo piden opciones, mueven al personaje o piden abrir la tarjeta; nunca `zoneFlow`, `zoneProposals` ni la sesión (A3). Solo "Aprobar" en la tarjeta llama a `approveZoneChoice` / `changeZoneChoice`.

### Elección (`ZoneChoice`) de la zona 2

| Forma | Cuándo |
|---|---|
| `{ type: 'climb', stallId, ownMain?, sub, micro }` | "Izar mi bandera" en la cima. `stallId` es uno de los 9 ids de puesto u `'other'` (entonces `ownMain` lleva el nicho principal escrito, 2 a 80). `sub` es `{ id }` (opción guardada del mazo `sub` de ese puesto) u `{ own: texto, refined? }` (3 a 80). `micro` es `{ id }` (opción guardada del mazo de micro nichos **de ese subnicho**) u `{ own: texto, refined? }` (3 a 120). **D87, `refined?: { competition, advantage, risk }`**: la lectura de la IA cuando convirtió lo escrito (`refineOwnOption`, plataforma "A partir de tu idea"); `own` lleva ya el nombre de la IA. Si es válido (`competition` high/medium/low/unknown y ventaja y riesgo con texto), la pieza guarda esa competencia en `subCompetition`/`microCompetition`, la ventaja y el riesgo del micro nivel en `pathAdvantage`/`pathRisk`, y `origin` es `aiEdited`; el aviso `unmeasured` solo queda si algún nivel no tiene ni opción ni `refined`. Si falta o no vale, se ignora: texto propio, competencia `unknown` y `origin` `player` como antes. |
| `{ type: 'own', mainNiche, subNiche, microNiche, publicLabel? }` | "Aprobar así" en "Otro": **los tres niveles obligatorios** (FR-019; antes `subNiche` y `microNiche` eran opcionales, E7). |
| `{ type: 'current' }` | Confirmar la pieza "por revisar" (A7, sin cambios). |

`edits` permitidos: solo `publicLabel` (2 a 40). `draft.editable = ['publicLabel']`. Un `micro: { id }` que no pertenezca al mazo del `sub` elegido da `invalidChoice` (E7). `draft.warnings` incluye `'unmeasured'` si el subnicho o el micro nicho es propio. `prepareApproval` nunca recibe textos de la vista salvo los `own` y `ownMain` de la elección.

### Pieza `niche` al aprobar

- `content`: "Nicho principal › Subnicho › Micro nicho" (sin la etiqueta: cambiarla no deja "por revisar" a audiencia ni meta, D75, A9).
- `extras` (todo texto): `mainNiche`, `subNiche`, `microNiche`, `publicLabel`, `pathAdvantage`, `pathRisk` (los del micro nicho; los tipo del contenido si es propio), `stallId`, `subCompetition`, `microCompetition` (`high`, `medium`, `low` o `unknown`), `choiceId` = `"<stallId>/<subId u own>/<microId u own>"` (A8; como mucho 26 caracteres, cabe en `CHOICE_ID_MAX`). Con `type: 'own'`, `stallId = 'other'` y `choiceId = 'own'`.
- **La vista dibuja la torre aprobada con `extras`, no con las opciones guardadas** (que pueden haberse sustituido): nombres y competencias de los tres niveles y la etiqueta (FR-020d, E7).
- `publicLabel` por defecto: la sugerida del micro nicho; si es propio o de respaldo, el texto recortado a 40 por palabras (la regla `deriveLabel` actual).
- `origin` (E7): `ai` si el subnicho y el micro nicho vienen de opciones `source: 'ai'` (o una de IA y otra de respaldo), el puesto es oficial y la etiqueta no cambió; `aiEdited` si hay al menos una opción de IA y además algo propio (`ownMain`, un nivel `own`) o la etiqueta cambió; `player` si no hay ninguna opción de IA y hay algo propio o la etiqueta cambió (incluye "Otro" directo); `catalog` si los dos niveles son de respaldo, el puesto es oficial y la etiqueta no cambió.

### Casos de uso (`zone-proposals.js` y `niche-rules.js`)

Un **piso** se describe con `deck = { stallId, ownMain?, level: 'sub' | 'micro', parentId?, parentOwn? }` (`parentId` u `parentOwn`, solo en `micro`: el subnicho pisado). La aplicación lo traduce a un `deckKey` dentro del puesto: `'sub'`, `'micro:<subId>'` o `'micro:own:<n>'` (E4).

| Caso de uso | Devuelve | Notas |
|---|---|---|
| `zoneProposals.requestNicheBatch(deck, { fresh? })` | `{ ok: true, deckKey, batch, batchIndex, total, exhausted, fromCache, fromFallback, fallbackReason?, guide? }` · `{ ok: false, reason, canGuide, canOwn, canRetry, guide?, switchedToGuide? }` | Sin `fresh`: si el mazo tiene tandas, devuelve la primera sin llamar a la IA (`fromCache`). Con `fresh` (o mazo vacío): pide una tanda nueva excluyendo todo lo visto del mazo. Si el mazo ya tiene **5 tandas** (FR-020b, D80), no llama a nada y devuelve `{ ok: true, exhausted: true, batch: null, total: 5 }`: el juego repasa con `nicheBatchAt`. Una sola petición en curso por zona: la nueva cancela la anterior (`cancelled`, el juego la ignora). Sin reintento automático (nota 3): `canRetry`. |
| `zoneProposals.readNicheBatchGuideAnswer(deck, rawText)` | igual que arriba | Lee lo pegado del modo guía (3 a 9 opciones), lo reparte en tandas de 3 y las añade al mazo. |
| `zoneProposals.nicheBatchAt(stallId, deckKey, batchIndex)` | `{ ok: true, batch, batchIndex, total }` · `{ ok: false, reason: 'unknownDeck' }` | "Anteriores", "Ver otras opciones" sobre tandas ya traídas y el repaso tras agotar. Puro: sin IA ni guardado. |
| `zoneProposals.refineOwnOption(deck, text)` (D86) | `{ ok: true, fromFallback, item: { name, competition, advantage, risk, publicLabel? } \| null }` · `{ ok: false, reason: 'unknownZone' \| 'invalidDeck' \| 'invalidOwn' \| 'cancelled' }` | "Escribir la mía": la IA convierte el texto del jugador en UN subnicho (o micro nicho, según el piso) bien formado con su competencia estimada. Reutiliza `nicheBatch` con `input.count = 1` y `input.seed` = el texto, ya limpio (3 a 80 en sub y 3 a 120 en micro). Puro: no guarda ni aprueba, no emite `proposalsFailed`. Sin IA, en modo guía, si falla o si la respuesta no vale (o repite un nombre del mazo), `item: null` y `fromFallback: true`: la plataforma se queda con el texto propio y la competencia sin medir. Una petición en curso por mazo. |
| `zoneProposals.recommendStall({ answer, visitedStallIds })` | `{ ok: true, stallId, reason, fromAi }` · `{ ok: false, reason: 'invalidAnswer' }` | Una pregunta (`passion` / `standOut`, contenido 2.7). Con IA: `stallRecommend` (abajo). Sin IA, si falla o en modo guía: la regla visible `niche-rules.recommendStall` sobre los puestos visitados (o los 9). No guarda, no aprueba, no sube. |
| `zoneFlow.prepareApproval('niche', choice, edits)` | como en el contrato general | Valida `stallId`, ids, pertenencia del micro al subnicho, longitudes. |

`batch` es una lista de 1 a 3 opciones `{ id, name, competition, advantage, risk, publicLabel?, recommended, source }` (`source`: `'ai'` o `'fallback'`). En el modo guía la última tanda puede traer 1 o 2.

**Modo guía** (`session.aiMode === 'guide'` o IA no disponible): `requestNicheBatch` devuelve la siguiente tanda de **respaldo** con `fromFallback: true`, `fallbackReason` y `guide = { kind: 'nicheBatch', request }` para que la pantalla ofrezca "Preguntar a mi IA" (una pregunta por piso que pide hasta 9). Si no queda respaldo (puesto "Otro", o respaldo agotado), devuelve `{ ok: false, reason: 'guideMode', guide, canOwn: true }`. "Escribir la mía" está siempre disponible.

**Respaldo** (sin IA, error o modo guía): la siguiente tanda del contenido que aún no esté en el mazo (comparando nombres normalizados), con la regla de "Respaldo sin IA" de abajo. **Se guarda en el mazo** marcada `source: 'fallback'` (sin estrella, nunca presentada como de la IA) y cuenta para las 5 tandas (E4). El puesto "Otro" no tiene subnichos de respaldo en el contenido: sin IA, su piso base se completa con "Escribir la mía" o el modo guía (FR-048 se cumple igual).

Las opciones propias ("Escribir la mía") viven en el estado del juego hasta aprobar y llegan en la elección (`{ own }`). Excepción necesaria: al pedir micro nichos de un subnicho propio, su texto viaja en `deck.parentOwn` y la aplicación lo anota en el bloque vivo (`ownSubs`) para poder resolver después los ids de ese mazo; **no se guarda en disco** (E3).

### Puerto de IA: `proposeZoneItems` con `kind: 'nicheBatch'` y `'stallRecommend'`

```text
request = {
  kind: 'nicheBatch', worldId, instruction,
  pieces: { incomeSource },                        // solo la fuente de ingreso aprobada (D80)
  input: {                                         // todo marcado como dato (asData) en la petición
    level: 'sub' | 'micro',
    mainNiche,                                     // nombre oficial del puesto, o ownMain
    subNiche?,                                     // solo en 'micro': nombre del subnicho pisado (opción o propio)
    exclude: string[],                             // nombres vistos en ese mazo + propios escritos en ese piso; máx. 20, cada uno ≤ 120
    count                                          // IA directa: 3 · modo guía: min(9, (5 − tandas del mazo) × 3)
  }
}
```

`signals` deja de enviarse (D80, E6). Hasta la retirada (T065) el campo sigue existiendo en `ZoneItemsRequest` con `[]` para no romper `personas` y `goals`; `prompts.js` ya omite la línea si está vacío.

Cada elemento de `nicheBatch`:

| Campo | Regla |
|---|---|
| `name` | texto 3 a 80 (`sub`) o 3 a 120 (`micro`) |
| `competition` | `'high'`, `'medium'` o `'low'` (orientación de la IA, se rotula así) |
| `advantage`, `risk` | texto 3 a 140 cada uno |
| `publicLabel` | solo `micro`: texto 2 a 40; si falta o es inválido, la aplicación usa el nombre recortado a 40 |
| `recommended` | booleano |

**D86, `input.seed?: string`** (solo `refineOwnOption`): el texto del jugador, como dato (mismo trato que `exclude`: se delimita como dato, se limpia y se acota, y pasa el filtro de promesas; si no pasa, la petición no sale y el adaptador devuelve `failed`). Con `seed` la tarea es convertir la idea en UN subnicho (o micro nicho) fiel a lo escrito; el validador acepta 1 elemento (en vez de 2 o 3) y devuelve como mucho uno. La IA de demostración devuelve el mismo texto bien escrito (mayúscula inicial, sin punto final) con una competencia estable según el texto.

La petición (`prompts.js`, `buildNicheBatchPrompt`) pide: opciones realmente distintas entre sí y de `exclude`; más concretas que el nivel de arriba; coherentes con la fuente de ingreso; sin consejo médico, financiero ni legal profesional, sin títulos inventados ni datos de personas reales (F11); sin promesas (`NO_PROMISES`); una recomendada por cada grupo de tres. Nunca pide ni envía cifras de seguidores ni de dinero.

Validación en el adaptador (`validate.js`, `validateNicheBatch`, E5). **Firma nueva**: `validateZoneItems(kind, value, { request, mode })`, con `mode` `'direct'` o `'guide'`; `readGuideAnswer` y `proposeZoneItems` pasan la petición; las tres formas existentes ignoran el tercer argumento.

1. Forma y límites; textos limpios con `cleanText`; un elemento con `containsPromise` en cualquier texto se descarta (D66).
2. Se descarta todo elemento cuyo nombre normalizado (minúsculas, sin tildes, espacios simples) coincide con uno de `request.input.exclude` o con otro anterior de la misma respuesta.
3. `direct`: los 3 primeros válidos; con menos de 2 → `badAnswer`. `guide`: de 3 a 9 válidos; con menos de 3 → `badAnswer`. `listProblem` gana la entrada `nicheBatch` para el `detail`.
4. El adaptador **no** reparte en tandas ni corrige la estrella: devuelve la lista en orden con `recommended` tal como vino.

En la aplicación (`niche-rules.refineBatch`, puro): se vuelve a descartar lo que coincida con lo visto del mazo (defensa), se reparte en tandas de 3 en orden, se deja **como mucho una** recomendada por tanda (la primera; si no hay ninguna, la tanda va sin estrella; el juego no inventa una), se completa `publicLabel` en `micro`, se pone `source: 'ai'` y los ids (A6): `s1`…`s15` en el mazo `sub`; `s<n>m1`…`s<n>m15` en `micro:s<n>`; `o<n>m1`…`o<n>m15` en `micro:own:<n>`.

Modo guía: `GUIDE_KINDS.NICHE_BATCH = 'nicheBatch'` (A11). `guidePrompt('nicheBatch', request)` con el `count` de arriba; `readGuideAnswer('nicheBatch', request, raw)` con el mismo validador en modo `guide`. `GUIDE_KINDS.NICHE_PATHS` convive hasta T065.

`stallRecommend` (opcional, E6): `request = { kind: 'stallRecommend', worldId, instruction, pieces: { incomeSource }, input: { answer, visited: string[] (nombres oficiales), stallIds: string[] (los 9 ids válidos) } }` → `{ ok: true, items: [{ stallId, reason }] }` con exactamente un elemento; `stallId` debe estar en `input.stallIds`; `reason` 3 a 160, sin promesas. No es un tipo de guía: su nombre vive en una constante nueva de `ports.js`, `AI_ITEM_KINDS = { STALL_RECOMMEND: 'stallRecommend' }`, no en `GUIDE_KINDS`. Si falta en el puerto, falla o la partida está en modo guía, se usa la regla sin IA.

### Respaldo sin IA (`niche-rules.fallbackBatch`)

Desde `rulesData` (contenido, sección 2):

- **Subnichos**: los seis temas de respaldo del puesto (contenido 2.5) en dos tandas de 3; competencia **un nivel por debajo** de la del puesto (alto → medio, medio → bajo), con la ventaja y el riesgo tipo de ese nivel.
- **Micro nichos**: "{subnicho}: {ángulo}" con los nueve ángulos del contenido en tres tandas; competencia `unknown`; ventaja y riesgo tipo de `unknown` (respaldo de micro nicho); etiqueta = el subnicho recortado a 40.
- Sin estrella. `source: 'fallback'`.

### Datos que guarda la sesión (E1, E3)

Forma **viva** de `world3d.zoneProposals.niche` (la escriben `zone-proposals.js` y la lee `niche-rules` vía `ctx.climb`):

```text
{
  kind: 'nicheBatch',
  basedOn: { pieces: { incomeSource }, input: {} },
  current: stallId,                         // último puesto cuyo mazo se pidió (o 'other')
  ownMain?: string,                         // si se escaló "Otro" (2 a 80)
  stalls: {
    [stallId]: {
      items: { [id]: { name, competition, advantage, risk, publicLabel?, recommended, source } },
      decks: { [deckKey]: string[][] },     // tandas en orden, listas de ids; máx. 5 tandas por mazo
      ownSubs?: { [n]: string }             // subnichos propios con micro nichos pedidos (solo vivo)
    }
  }
}
```

- **Al guardar** (`readWorld3dState`, que también usa `toSavedGame`, A12) se conserva solo `stalls[current]`, sin `ownSubs` ni mazos `micro:own:*`, y sin elementos que no cite ningún mazo conservado. El resto de puestos visitados se conserva **en vivo** mientras dure la visita (FR-020c) y se pierde al recargar.
- **Al leer** (`proposal-shape.js`, lector propio `readNicheClimbState`, E1): tolerante, nunca lanza; forma inválida → se descarta solo `niche`. Límites: `current` uno de los 9 ids u `'other'`; `ownMain` ≤ 80 (obligatorio si `current === 'other'`); como mucho 7 mazos (`sub` + 6 `micro:s<n>`); cada mazo de 1 a 5 tandas de 1 a 3 ids; ids `^s([1-9]|1[0-5])$` o `^s([1-9]|1[0-5])m([1-9]|1[0-5])$`; `name` ≤ 120, `advantage` y `risk` ≤ 140, `publicLabel` ≤ 40; `competition` uno de los cuatro niveles; `source` `'ai'` o `'fallback'`. `readProposalsState` actual descartaría esta forma en silencio (exige `items` lista con ids `p1`…`p6`): el lector de `niche` va aparte, y `PROPOSAL_KINDS` gana `nicheBatch` (pierde `nichePaths` en T065).
- `basedOn.pieces` distinto de lo aprobado (cambió la fuente de ingreso) → el bloque entero deja de valer y se sustituye en la siguiente petición.
- Si cambia `ownMain`, se borran los mazos de `'other'`.
- `world3d.signals` deja de escribirse: desde T058 `readWorld3dState` devuelve siempre `signals: []` (ignora lo guardado, partidas viejas incluidas, sin error); el campo desaparece en T065. `SAVED_GAME_VERSION` no cambia.
- No se guardan: la tanda que se está viendo, las opciones propias, los puestos visitados, la posición en la torre. Tras recargar, el jugador vuelve a la entrada de la zona (D39; `spawnPoint` ya usa la entrada, no la posición).

### Cambios en el código genérico de las zonas `played` (E2)

`currentProposals`, `zoneContext`, `playedState`, `restoreWorld` y `requestProposals` suponen hoy `items` como lista (`saved.items.map`) y fallarían con la forma nueva:

- `zoneContext`: `proposals = []` cuando `kind === 'nicheBatch'`, y `ctx.climb` = copia del bloque vivo si su `basedOn` sigue valiendo, o `null`. `ctx.signals` pasa a `[]` y se retira en T065.
- `playedState` (lo que devuelve `enterZone`): `proposals: null` y `climb: { current, ownMain } | null` para la zona 2.
- `restoreWorld`: no emite `showProposals` para la zona 2 (las tandas las pide el juego al llegar a cada piso).
- `requestProposals('niche', …)` con `proposalKind: 'nicheBatch'` → `{ ok: false, reason: 'useNicheBatch' }`.

### Eventos y comandos

- `signalCollected` y `collectSignal` se retiran en T065 (hasta entonces conviven).
- No hay eventos nuevos (A5): pedir tandas, repasar y recomendar son llamadas directas; la tarjeta la abre la vista con `prepareApproval` (A4).
- `chosenForApproval` con `{ zoneId: 'niche', choice }` informa al abrir la tarjeta, como hoy.
- `showProposals` **no** se emite para la zona 2 (las tandas van en el valor devuelto: la vista no reacciona dos veces). `proposalsFailed` sí, para PIX, cuando `ok: false` y no es `guideMode` ni `cancelled`.
- `setChosen` en la zona 2 recibe el `choiceId` (A8): la vista enciende el puesto `stallId` (objeto `choosable: true` con id = `stallId`) y, al subir a su torre, dibuja el camino aprobado desde `extras` con la bandera izada (FR-020d).

### Lo que la vista da al juego de la escalada (presentación, E8)

`zone-view.js` arranca el juego con el `ZoneGameContext` de siempre, más:

| Callback o hook | Qué hace |
|---|---|
| `requestNicheBatch(deck, opts)`, `nicheBatchAt(stallId, deckKey, i)`, `readNicheBatchGuideAnswer(deck, raw)`, `recommendStall(input)` | Llaman a los casos de uso de arriba y devuelven su resultado. Nunca lanzan: sin `zoneProposals`, `{ ok: false, reason: 'failed', canGuide: false, canOwn: true }`. |
| `guideBridge({ guide, deck })` | Como hoy, pero para la zona 2 envía lo pegado a `readNicheBatchGuideAnswer(deck, raw)`. |
| `stage = { scene, loader, addFadeable, addSolid(box), removeSolid(box) }` | Para construir la torre: mallas en la escena y cajas de choque en `world.boxes`. **Las plataformas de la torre no van a `occluders`** ni a `addFadeable` (suben y se hunden: harían saltar la cámara, E11). |
| `placePlayer({ x, y, z }, { yaw? })` | `world.placeAt` (deja ese punto como sitio seguro) + giro de cámara + `snapCamera`. Para "Subir", "Bajar un piso", el portal y las caídas. |
| `setAction(label \| null)` | Rótulo del botón de acción mientras el personaje está en la torre ("Bajar un piso", "Izar mi bandera", "Volver a los puestos"). |
| juego `onFrame({ dt, time, body, actionPressed })` | Lo llama la vista en cada cuadro mientras el cuerpo está en el anexo de la torre. `body` es una copia de solo lectura (`x`, `y`, `z`, `vy`, `onGround`). `world.js` debe pasar `body` y `actionPressed` a su `onFrame` (hoy solo pasa `dt`). |
| juego `onFall(body) → { x, y, z } \| null` | La vista lo consulta antes de `handleFailure` cuando el mundo detecta una caída al vacío con el sitio seguro dentro del anexo. Si devuelve un punto: `placePlayer` y **ni `registerFailure` ni `recordFailure`** (FR-020a, D80). |

Se retiran del contexto en T066: `reportSignal`, `initialSignals`, `recommendSignal`, `ladderOf`, `radarOf`.

### Torre: sitio, anexo, caídas, cámara y rendimiento (presentación, E9 a E12)

- **Sitio** (`layout.js`): piso base con `top` igual al de la zona (1), centro en x 26, z ≤ −45,5; la torre ocupa aprox. x 16 a 36 y z −38 a −71. **Hueco de 6 m o más** entre el borde norte de la zona (z −32) y el sur del piso base: el salto máximo (`2 × JUMP_SPEED / GRAVITY × SPEED` ≈ 4,75 m más el radio, también con el ajuste de la ayuda) no lo cruza en ningún sentido. Nada de la torre toca zonas, puentes, `plazaBoxes`, chispas ni el recorrido del dron de la sala. `layout.test.js` lo comprueba con los valores de `PHYSICS3D`.
- **Lo fijo** va en el layout (`layout.nicheTower`): piso base, portal "Volver a los puestos" y el dron del piso base (en `layout.enemies`, `base` = altura del piso + 0,4; D49 sin cambios). Lo variable (subnichos, micro nichos, cima, carteles, competidores) lo crea y destruye el juego con `stage`.
- **Anexo de zona**: `layout.zoneAnnexes = [{ zoneId: 'niche', x, z, w, d }]` con la huella de la torre. `zone-runtime` y `zone-view` lo tratan como la zona `niche` para `onZoneEntered`, el saludo de PIX, el HUD y el haz de guía: volver por el portal **no** cuenta como entrar de nuevo (no repite `niche.firstApproach`). No tiene objetos con foco. `route-math` no lo incluye en la ruta: la ayuda nunca lleva a un piso de la torre (FR-010).
- **Caídas** (D80): el juego detecta `body.y < piso.top − 4` (antes del `FALL_LIMIT` de −10) y decide: se dejó caer sin saltar, "Bajar un piso" o "Probar otro camino" → piso de abajo; saltó y falló → mismo piso; desde el piso base o con la zona aprobada → piso base. Sin chispas ni ayuda. El `onFall` cubre lo que se escape. Los competidores empujan solo en horizontal y nunca hacia fuera del borde.
- **Dron**: un golpe en el piso base sí quita chispas (D49, D80), pero **no** alimenta el contador de la ayuda (`recordFailure`) si el sitio seguro está en el anexo.
- **Cámara**: `camera-math.js` no cambia. Al subir se coloca al personaje mirando al norte (`yaw` 0) con `snapCamera`. La niebla (30 a 80 m) deja ver la cima desde el piso base (unos 25 m). Las sombras siguen al personaje (`scene.js`), no hace falta tocarlas. El salto del juego se corta al soltar (mínimo 0,4 m) y la maqueta daba el salto completo con un toque: los saltos de la torre (1,5 m de subida y 2 a 2,3 m de hueco) piden mantener pulsado. **No se cambia la física sin el sí del dueño**; se mide en T069.
- **Rendimiento** (24 competidores como mucho, contenido 2.3): clones estáticos sin animación, dos materiales compartidos (no un material por persona), sin `castShadow`, paseo simple sin física; competidores y carteles de los pisos de abajo ocultos (`visible = false`); al hundirse una plataforma se liberan su geometría, materiales y textura de cartel. Los puestos (`maquina.glb`) y los modelos de la torre van con `optional: true`, para no retener la pantalla de carga (`requiredModels`, SC-011). Objetivo: 30 cuadros por segundo o más a 375 × 812 (T069); si no llega, se quitan primero los competidores del piso de abajo.

### Orden de retirada sin romper las otras zonas (E13)

1. **T058** solo añade: escalada, lector nuevo, `signals: []` al leer. `path`, `ladder`, `recommendSignal`, `collectSignal`, `nichePaths` y `requestProposals('niche')` siguen funcionando para el juego viejo.
2. **T060** solo añade contenido (`stalls`, respaldo, competidores, anexo, torre); no cambia `proposalKind` ni borra lo viejo.
3. **T062** cambia `proposalKind` de la zona 2 a `'nicheBatch'` y registra `createClimbGame` en `main.js` en lugar de `createNicheGame`, en el mismo cambio.
4. **T064** pruebas; luego **T065** (aplicación y adaptadores) y **T066** (presentación, contenido y audio) en paralelo.

Las zonas 3 y 5 solo leen de la pieza nicho `extras.publicLabel` y `content` (sin cambios de nombre) y envían `signals: []` hasta T065. La zona 1 no toca nada de esto.

### Qué se retira del código (con la escalada ya en verde)

| Capa | Se retira |
|---|---|
| `application/` | `collectSignal`, `recommendNiche`, `nicheLadder`, `nicheRadar` de `zone-flow.js`; `world3d.signals` (estado inicial, lectura, `zoneContext`, `playedState`, `signalNames`); `ladder`, `radarReading`, `recommendSignal` y la elección `path` de `niche-rules.js`; `signalCollected` de `events.js`; `nichePaths` de `PROPOSAL_KINDS`; `signals` de `ZoneItemsRequest` |
| `adapters/ai/` | `buildNichePathsPrompt`, `validateNichePaths`, `cleanPath`, su guía y su respuesta de demostración; la línea de señales de `prompts.js`; `GUIDE_KINDS.NICHE_PATHS` |
| `presentation/` | `games/niche-game.js`, `games/niche-logic.js`, `screens/anvil.js`, los objetos de señales, radar, yunque y pasarelas; del contexto de los juegos, `reportSignal`, `initialSignals`, `recommendSignal`, `ladderOf`, `radarOf` |
| `content/` | señales, escalera del yunque y temas en `zone-niche.js`, objetos viejos de la zona 2 en `layout.js`, las 7 frases sin uso de `pix-lines.js` |
| `assets/` | los 7 audios sin uso (`assets/audio/pix/niche.*.mp3`, contenido sección 8) y su empaquetado |
| `tests/` | las pruebas de señales, radar, yunque y caminos, sustituidas por las de la escalada |

### Revisión del arquitecto (T054, 2026-11-30)

| # | Ajuste | Motivo en el código actual | Tareas |
|---|---|---|---|
| E1 | Forma de `zoneProposals.niche` por puestos (`current`, `stalls[stallId].items/decks`) y lector propio `readNicheClimbState`. | `readProposalsState` exige `items` lista con ids `p1`…`p6` y como mucho 6: la forma de la propuesta del PM se habría descartado en silencio en cada guardado. Los ids `s1`… se repetían entre puestos. | T057, T058 |
| E2 | `zoneContext`, `playedState`, `restoreWorld`, `currentProposals` y `requestProposals` se ramifican para `nicheBatch`; las reglas reciben `ctx.climb`. | Todas hacen `saved.items.map`: con `items` como objeto lanzan al entrar en la zona y al restaurar el mundo. | T057, T058 |
| E3 | Lo "solo en memoria" vive en el bloque **vivo** de `world3d` y se filtra al guardar. | `zoneFlow` y `zoneProposals` son instancias distintas que solo comparten la sesión: `prepareApproval` no podría resolver los ids de micro nichos de un subnicho propio ni los de otro puesto visitado. `toSavedGame` ya pasa por `readWorld3dState`, que hace de filtro. | T057, T058 |
| E4 | API por `deck` (no por `deckKey` de texto), `exhausted` sin tanda, respaldo guardado con `source: 'fallback'`, una petición en curso por zona. | El modo guía y el respaldo necesitan rearmar la petición (nombres, `exclude`); `prepareApproval` necesita resolver opciones de respaldo por id; el límite de 5 tandas de D80 cuenta todas. | T055 a T058, T062 |
| E5 | `validateZoneItems(kind, value, { request, mode })`; el adaptador valida y quita repetidas, la aplicación reparte en tandas y deja una estrella por tanda. | Hoy el validador no recibe la petición (no conoce `exclude` ni si es modo guía). Repartir y poner ids es de la aplicación (A6, A10). | T055, T056, T057, T058 |
| E6 | `pieces: { incomeSource }`, sin `signals`; `stallRecommend` fuera de `GUIDE_KINDS` (`AI_ITEM_KINDS`). | D80 (Z2-2). `stallRecommend` no tiene modo guía; meterlo en `GUIDE_KINDS` haría que `guidePrompt` lo aceptara. | T055, T056 |
| E7 | Elección `climb` con pertenencia micro → sub; `own` con tres niveles; solo `publicLabel` editable; `origin` en cuatro casos con respaldo; la torre aprobada se dibuja desde `extras`. | `niche-rules.prepare` actual deja editar los tres niveles y acepta "Otro" con un solo nivel (FR-019 nuevo pide tres para "Aprobar así"). Las tandas guardadas pueden cambiar después de aprobar. | T057, T058, T062, T063 |
| E8 | Contexto nuevo del juego: casos de uso de la escalada, `stage`, `placePlayer`, `setAction`, `onFrame` con cuerpo y acción, `onFall`. | Hoy los juegos no tienen cuadro a cuadro, ni cajas de choque a cualquier altura (`solidBox` usa la altura de la zona), ni forma de mover al personaje. `zone-runtime` solo da foco y acción dentro de una zona. | T062, T073 |
| E9 | Torre en el layout con hueco de 6 m o más, base fija con portal y dron, y **anexo de zona**. | Fuera de `layout.zones`, `zone-runtime` pone `inZone = null`: al volver por el portal se dispararía `onZoneEntered` (y PIX repetiría su frase) cada vez. Con el salto máximo de 4,75 m, un hueco menor se podría saltar. | T059, T060, T073 |
| E10 | Caídas resueltas por el juego antes del `FALL_LIMIT`, y `onFall` como red; sin `registerFailure` ni contador de ayuda en la torre; el dron sí quita chispas. | `world.js` llama `onFail('fall')` en cada caída y `zone-view` descuenta el 25 % y cuenta para la ayuda (D48); D80 lo exceptúa en la torre. | T059, T061, T062, T073 |
| E11 | Plataformas de la torre fuera de `occluders` y `fadeables`; giro al norte al subir; el salto de la torre se mide y no se cambia sin el dueño. | `scene.js` sube o acerca la cámara si un oclusor la tapa: con plataformas que suben y se hunden, saltaría. La maqueta daba salto completo con un toque y el juego no. | T062, T069 |
| E12 | Reglas de rendimiento para los 24 competidores y modelos opcionales. | Un material clonado por persona y sombras duplican el dibujo en teléfono; `requiredModels` retendría la carga por `maquina.glb`. | T060, T062, T069 |
| E13 | Orden de retirada: añadir primero, cambiar `proposalKind` y registro del juego en el mismo paso (T062), borrar al final. | El juego viejo usa `collectSignal`, `requestProposals('niche')` y `path`; cambiarlos antes deja la zona 2 rota a mitad de rama. | T058, T060, T062, T064 a T066 |
| E14 | Hueco de contenido: el puesto "Otro" no tiene subnichos de respaldo. | Sin IA, su piso base solo se completa con "Escribir la mía" o el modo guía. Cumple FR-048; si el dueño quiere respaldo para "Otro", lo redacta el PM en `contenido.md` 2.5. No se inventa. | T060 |

**Capas**: sin cambios. `zones/niche-rules.js` sigue puro (solo `domain/` y su carpeta); `proposal-shape.js` importa solo `ports.js`; `games/climb-*.js` no importa `application/` ni `domain/` (la prueba de arquitectura ya cubre `games/**`, A3). `zone-view.js` es el único que conecta el juego con los casos de uso.
