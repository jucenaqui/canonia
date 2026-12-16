# Tasks: Mundo 1 — Zonas 2 a 5 (nicho, audiencia, tiempo y meta a 90 días)

**Input**: documentos de diseño en `specs/007-mundo-1-zonas/`

**Prerequisites**: [plan.md](plan.md) (aprobado, D74), [spec.md](spec.md) (aprobada, D73), [contracts/zonas-jugables.md](contracts/zonas-jugables.md), base 3D publicada ([006](../006-motor-3d/tasks.md)).

**Estado**: aprobadas (D74, fase 2b en D80). Revisado el 2026-12-16: quedan sin marcar las revisiones independientes, la integración final y la publicación (T052, hoy el juego se publica en canonia.pages.dev, D100).

**Tests**: obligatorias (principio IV). Se escriben antes que el código que prueban y deben fallar antes de implementar. Las pruebas de la zona 1 (`zone-flow.test.js`, `world1-zones.test.js`, `zone-income.test.js`) deben seguir en verde en cada tarea.

**Regla de modelos (D57)**: todo el código, también los cambios pequeños, lo hace Sonnet (`frontend`, `backend`, `qa`). Opus (`pm`, `arquitecto`, `seguridad`) planea y revisa. Arte y voz los hace la sesión principal con Magnific, con el costo confirmado por el dueño antes de cada lote (D68, D69).

## Formato: `[ID] [P?] [Historia] (dueño) Descripción`

- **[P]**: se puede hacer en paralelo con otras tareas [P] de su fase (archivos distintos, sin dependencia entre ellas).
- **[Historia]**: historia de la spec 007 (`[US1]` zona 2, `[US2]` zona 3, `[US3]` zona 4, `[US4]` zona 5, `[US5]` cambiar y revisar, `[US6]` sin IA directa).
- **(dueño)**: `frontend`, `backend` o `qa` (Sonnet); `pm`, `arquitecto` o `seguridad` (Opus, solo revisan o redactan documentos); `sesión principal` (Magnific y publicación).
- Cada tarea nombra los archivos que toca. Nadie edita archivos fuera de su reparto ([plan.md](plan.md), "Reparto entre subagentes").

---

## Fase 1: Base común

**Propósito**: contratos, sesión, IA, flujo de zona generalizado, tarjeta con estructura y contenido redactado. **⚠️ Bloquea a las zonas.**

- [x] T001 (pm) Redactar `specs/007-mundo-1-zonas/contenido.md` con todo el contenido fijo, tomado de F01 y revisado contra la regla anti-garantías de F11: lecturas del radar de los 9 nichos (interés y competencia en `low`/`medium`/`high`, como orientación general), escalera de ejemplo del yunque por nicho, temas sugeridos por nicho, la pregunta jugada de "Recomiéndame", campos de la persona propia, bloques de la semana y horas despiertas de referencia, los pisos de 2, 5 y 10 h con su rutina y publicaciones por semana, indicadores ligados a cada fuente de ingreso, al menos dos metas trampa, metas buenas de ejemplo, plantillas de respaldo por fuente de ingreso y piso, y las 36 a 40 frases fijas de PIX con su clave. El dueño puede revisarlo antes de grabar. *Nota T002: añadir los indicadores que valen con una fuente de ingreso propia ("Otra") y la regla de la meta recomendada cuando la IA no deja ninguna válida (contrato, A10 y "Hueco que debe resolver el PM").*
- [x] T002 (arquitecto) Revisar `specs/007-mundo-1-zonas/contracts/zonas-jugables.md` contra `events.js`, `ports.js` y `zone-flow.js` actuales; anotar ajustes en el contrato antes de T004. *Hecha (2026-11-28): 13 ajustes A1 a A13 aplicados en el contrato, sección "Revisión del arquitecto (T002)". Las notas "T002" de abajo dicen qué cambia en cada tarea.*
- [x] T003 [P] (qa) Pruebas en `tests/application/events-3d.test.js` y `tests/application/session-3d.test.js`: evento `signalCollected`; `chosenForApprovalData` acepta exactamente una de `optionId`, `ownText` o `choice`; comandos `showProposals`, `proposalsFailed`, `announceBoss`; la sesión guarda y recupera `world3d.signals` y `world3d.zoneProposals`, y una partida anterior se abre con `[]` y `{}`. *Nota T002: `proposalsRequested` y `goalChecked` ya no son eventos (A5); `zoneProposals` con forma inválida se descarta sin hacer ilegible la partida y los campos sobreviven a `toSavedGame` (A12); actualizar los `deepEqual` de `world3d` existentes.*
- [x] T004 (backend) Implementar T003 en `src/application/events.js` y `src/application/game-session.js`. *Nota T002: los dos campos nuevos van dentro de `readWorld3dState` (A12); no tocar `setInterests` ni la lectura de `interests` (A13).*
- [x] T005 [P] (qa) Pruebas en `tests/adapters/zone-items-ai.test.js`: `validateNichePaths` (2 a 4, distintos, uno recomendado), `validatePersonas` (4 a 6, `fit` y `fitReason`, campos desconocidos como `null`), `validateGoals` (3, una recomendada, campos del detector); todo texto con promesa se descarta (D66); texto del jugador como dato; `GUIDE_KINDS` nuevos en `guidePrompt` y `readGuideAnswer`; la IA de demostración devuelve respuestas válidas de las tres formas. *Nota T002: `validateGoals` acepta 3 a 5 y no aplica el detector (A10); los tipos de guía nuevos salen solo de `GUIDE_KINDS` (A11).*
- [x] T006 (backend) Implementar T005: `proposeZoneItems` en `src/application/ports.js` (opcional) y en `src/adapters/ai/claude-sample-adapter.js`; peticiones en `src/adapters/ai/prompts.js` con las reglas de FR-049; validadores en `src/adapters/ai/validate.js`; guía en `src/adapters/ai/guide.js`; respuestas en `src/adapters/ai/demo-ai-adapter.js`. Las peticiones llevan señales en lugar de intereses (D71). *Nota T002: no añadir los tipos nuevos a `ZONE_TASKS` (A11); los ids de los elementos no se toman de la IA (A6).*
- [x] T007 [P] (qa) Pruebas en `tests/application/zone-flow-played.test.js` y `tests/application/zone-proposals.test.js`: ninguna acción de juego aprueba (SC-003); `prepareApproval` arma el borrador y no toca el inventario; `approveZoneChoice` y `changeZoneChoice` aceptan el borrador; las propuestas se reutilizan si su `basedOn` no cambió y se piden de nuevo si cambió; un reintento y después `proposalsFailed` con `canGuide` y `canOwn`; respuesta pegada inválida descartada sin mostrarse. *Nota T002: aprobar con `{ choice, edits }` vuelve a armar la pieza y rechaza una meta trampa aunque la llamada se construya a mano (A4); `{ type: 'current' }` confirma una pieza por revisar sin propuestas (A7); cambiar solo `extras` es un cambio válido (A9); las operaciones de catálogo devuelven `notCatalog` en zonas `played`; reintento solo con `badAnswer` o `failed`; `basedOn` incluye el `input`.*
- [x] T008 (backend) Implementar T007: `zoneKind: 'played'` en `src/application/zone-flow.js` (sin cambiar la zona 1) y `src/application/zone-proposals.js` (`requestProposals`, `readProposalsGuideAnswer`, guardado con `basedOn`). *Nota T002: `rulesData` en `ZoneContent` (A2), registro `application/zones/index.js`, `extras.choiceId` (A8), `prepareApproval` sin escrituras, ids `p1`… puestos aquí (A6), filtro del detector y relleno con respaldo en `goals` (A10). Ver en el contrato la lista de sitios de `zone-flow.js` que leen `options`.*
- [x] T009 [P] (qa) Ampliar `tests/architecture.test.js`: todo `src/presentation/world3d/games/` (juego y lógica, nota T002, A3) no importa nada de `src/application/` ni de `src/domain/`; `src/application/zones/` no importa presentación ni three.js.
- [x] T010 (frontend) Generalizar `src/presentation/world3d/zone-runtime.js` (objetos declarados por el contenido: tipo, modelo o forma simple, posición, radio de alcance), crear `src/presentation/world3d/zone-games.js` (registro de juegos de zona) y hacer que `src/presentation/world3d/zone-view.js` delegue en él las zonas `played`. La zona 1 sigue igual. *Nota T002: los juegos reciben callbacks, nunca `zoneFlow` (A3); la delegación va antes de `chosenOptionOf`, `openScreen`, `startMinigame` y `onAction`; `setChosen` tolera ids que no son máquinas (A8); los modelos nuevos no deben retener la pantalla de carga (`requiredModels`).*
- [x] T011 (frontend) Tarjeta de aprobación para piezas con estructura en `src/presentation/screens/zone.js`: varios campos, campos editables (etiqueta pública y niveles del nicho), avisos (`warnings`) y "Confirmar" para una pieza "por revisar" (FR-045). Todo con `textContent`. *Nota T002: la tarjeta muestra el `draft` de `prepareApproval` y al aprobar devuelve solo `{ choice, edits }` con los campos de `draft.editable` (A4); "Confirmar" usa `{ type: 'current' }` (A7).*
- [x] T012 (frontend) Registrar las cuatro zonas `played` en `src/content/world-1/zones.js` (con `nextZoneId`, `plaza` para la zona 5), las posiciones de sus objetos en `src/content/world-1/layout.js` sin mover plataformas ni puentes, y las frases de `contenido.md` en `src/content/world-1/pix-lines.js`. Depende de T001.
- [x] T013 [P] (qa) Crear `tests/engine/zones-content.test.js` (forma del contenido de las cuatro zonas: 9 nichos oficiales exactos, lecturas en tres niveles, al menos dos trampas, pisos 2/5/10 con rutina, plantillas de respaldo para cada fuente de ingreso y piso; cada bloque se activa cuando llega el archivo de su zona) y ampliar `tests/engine/layout.test.js`: los objetos de las zonas 2 a 5 no tapan el camino, los puentes ni el centro de la zona; ampliar `tests/engine/pix-voice.test.js` o crear una prueba de que todas las claves nuevas tienen texto y ninguno contiene una promesa.

**Checkpoint**: una zona `played` vacía se puede entrar, la tarjeta con estructura aprueba y cambia, y las pruebas de la zona 1 siguen en verde. Revisión del arquitecto (contrato, capas) antes de seguir.

---

## Fase 2: Zona 2 · Nicho — radar y yunque [US1] (P1) — **reemplazada por la Fase 2b (D77 a D79)**

*El dueño rechazó esta experiencia tras probarla (D77) y aprobó la escalada (D79). Lo hecho aquí se retira en T064 a T066. T016 y T019 quedan canceladas: su trabajo pasa a T060 y T069.*

**Objetivo**: encontrar el nicho con señales, radar, yunque y caminos de la IA, y aprobarlo.

**Prueba independiente**: con una fuente de ingreso aprobada de antemano y la IA de demostración, se recorre la zona hasta aprobar un camino; el inventario tiene el nicho con sus tres niveles y su etiqueta pública y se abre el puente a la zona 3.

- [x] T014 [P] [US1] (qa) *(parte de aplicación hecha: `tests/application/niche-rules.test.js`, 17 pruebas; presentación hecha: `tests/engine/niche-logic.test.js`, 7 pruebas)* Pruebas en `tests/application/niche-rules.test.js` y `tests/engine/niche-logic.test.js`: lecturas del radar del contenido; escalera del yunque (principal, subnicho, micro nicho) con torres que bajan en el ejemplo; pieza nicho con `mainNiche`, `subNiche`, `microNiche` y `publicLabel` (2 a 40 caracteres); "Otro" se aprueba sin caminos; "Recomiéndame" sin IA elige entre las señales recogidas por la regla visible; recoger y lanzar no aprueban ni suman chispas.
- [x] T015 [US1] (backend) Crear `src/application/zones/niche-rules.js`. *Hecho: registrado en `ZONE_RULES`; elección `{ type: 'path', proposalId }` u `{ type: 'own', ... }`; expone también `recommend`, `ladder` y `reading` puros.*
- [ ] ~~T016~~ *(cancelada, D79; pasa a T060)* [P] [US1] (frontend) Crear `src/content/world-1/zone-niche.js` desde `contenido.md`: 9 señales con sus lecturas, escalera de ejemplo por nicho, temas sugeridos, pregunta de "Recomiéndame", objetos y textos. Retirar `WORLD_1_INTERESTS` de `src/content/world-1/zones.js` (D71). *Nota T002: no en esta tarea; se retira en T045 junto con `main.js`, que lo importa (A13).*
- [x] T017 [US1] (frontend) Crear `src/presentation/world3d/games/niche-logic.js` y `niche-game.js`: señales que se llevan (una en la mano) y se lanzan, radar con luces y torres, yunque, caminos como pasarelas con cartel, terminal "Otro", punto "No sé, recomiéndame" con su pregunta jugada.
- [x] T018 [P] [US1] (frontend) Crear `src/presentation/screens/anvil.js`: elegir o escribir el tema del yunque y escribir el nicho propio de "Otro"; tema sin sentido → frase amable de PIX.
- [ ] ~~T019~~ *(cancelada, D79; pasa a T069)* [US1] (qa) Revisión en tamaño teléfono de la zona 2 con la IA de demostración y sin IA.

**Criterios de aceptación de la zona 2** (spec, US1 y FR-012 a FR-020):
- Presentación de PIX la primera vez; se ven 9 señales, "Otro" y "No sé, recomiéndame".
- Recoger una señal no suma chispas ni decide nada; queda como contexto.
- El radar muestra interés y competencia en tres niveles y PIX dice que es orientación general.
- El yunque muestra los tres niveles y las torres bajan en cada paso.
- Aparecen de 2 a 4 caminos con ventaja y riesgo, uno recomendado, coherentes con la fuente de ingreso.
- Subir a un camino abre la tarjeta con niveles y etiqueta pública editables; solo "Aprobar" fija la pieza.
- Al aprobar: nicho en el inventario, zona encendida, puente a la zona 3 abierto.
- "Otro" permite aprobar el nicho propio sin elegir caminos; "Recomiéndame" pregunta como mucho una cosa.

---

## Fase 2b: Zona 2 rediseñada — escalada de la especialidad [US1] (P1) (D77 a D79)

**Objetivo**: llevar al juego la escalada aprobada en la maqueta: nueve puestos, torre con subnichos y micro nichos en tandas de la IA, "Ver otras opciones" / "Anteriores" / "Escribir la mía", caídas para probar otro camino y bandera con etiqueta pública en la cima; y retirar el juego viejo de señales, radar, yunque y caminos.

**Prueba independiente**: con una fuente de ingreso aprobada de antemano y la IA de demostración, se elige un puesto, se sube a un subnicho y a un micro nicho, se pide una tanda nueva y se vuelve a la anterior, se llega a la cima y se aprueba; el inventario tiene los tres niveles y la etiqueta pública y se abre el puente a la zona 3. Se repite sin IA (respaldo y "Escribir la mía") y en modo guía.

**Antes de empezar**: aprobación del dueño de la spec (US1, FR-012 a FR-020d), este plan, el contrato y `contenido.md` sección 2, y respuesta a las preguntas Z2-1 a Z2-6. Los requisitos marcados *Propuesto* no se programan sin esa respuesta.

- [x] T053 (pm) Reescribir la zona 2 en `spec.md`, `plan.md`, `contracts/zonas-jugables.md`, `contenido.md` y este archivo. *Hecha el 2026-11-30; pendiente de aprobación del dueño.*
- [x] T054 (arquitecto) Revisar la sección "Zona 2: escalada" del contrato contra el código actual (`zone-flow.js`, `zone-proposals.js`, `niche-rules.js`, `game-session.js`, `ports.js`, `adapters/ai/*`, `zone-view.js`, `zone-games.js`): forma de `zoneProposals.niche`, `deckKey`, ids, elección `climb`, retirada de `signals` sin romper partidas guardadas. Anotar ajustes en el contrato antes de T056 y T058. *Hecha (2026-11-30): ajustes E1 a E14 aplicados en el contrato ("Revisión del arquitecto (T054)") y en el plan; añade T073. Backend (T055 a T058) y frontend (T059 a T061, T073) pueden ir en paralelo con la API del contrato; T062 espera a T058.*
- [x] T055 [P] [US1] (qa) Pruebas primero en `tests/adapters/niche-batch-ai.test.js`: `validateNicheBatch` (forma y longitudes; `competition` solo `high`/`medium`/`low`; repetidas dentro de la respuesta y de `exclude` descartadas con nombre normalizado; IA directa toma 3 y falla con menos de 2; modo guía acepta 3 a 9 y reparte en tandas; una recomendada por tanda, ninguna si se descartó; promesas descartadas, D66); la petición lleva `exclude`, `mainNiche` y `subNiche` como dato (`asData`) y las reglas de FR-049; `GUIDE_KINDS.NICHE_BATCH` en `guidePrompt` (pide 9) y `readGuideAnswer`; la IA de demostración da tandas distintas que respetan `exclude`. Deben fallar antes de T056. *Nota T054: firma `validateZoneItems(kind, value, { request, mode })` y `listProblem('nicheBatch', …)` (E5); el adaptador no reparte en tandas ni corrige la estrella; `stallRecommend` (un elemento, `stallId` de `input.stallIds`) no es tipo de guía: `guidePrompt('stallRecommend')` falla (E6); la petición no lleva `signals` ni piezas distintas de `incomeSource`.*
- [x] T056 [US1] (backend) Implementar T055: `nicheBatch` (y `stallRecommend` opcional) en `src/application/ports.js`, `src/adapters/ai/prompts.js`, `validate.js`, `guide.js`, `claude-sample-adapter.js` y `demo-ai-adapter.js`. Ids no tomados de la IA (A6). Depende de T054. *Nota T054: `GUIDE_KINDS.NICHE_BATCH` y la constante nueva `AI_ITEM_KINDS.STALL_RECOMMEND` en `ports.js` (E6); `GUIDE_KINDS.NICHE_PATHS` y `nichePaths` conviven hasta T065.*
- [x] T057 [P] [US1] (qa) Pruebas primero en `tests/application/niche-climb.test.js` y `tests/application/session-3d.test.js`: `requestNicheBatch` (primera tanda guardada sin llamar a la IA; `fresh` excluye todo lo visto del mazo; límite de 5 tandas → `exhausted` sin llamar a la IA; respaldo con `fromFallback` sin guardarse; reintento solo con `badAnswer`/`failed`; cambio de fuente de ingreso invalida `basedOn`); `nicheBatchAt` puro; `readNicheBatchGuideAnswer`; `prepareApproval` con `climb` (ids guardados, `own`, "Otro" con `ownMain`, `invalidChoice`) y con `own` de tres niveles; pieza (`content` sin etiqueta, `extras`, `choiceId`, `origin` en sus cuatro casos); cambiar solo la etiqueta no deja "por revisar" a audiencia ni meta; `recommendStall` sin IA con la regla visible (visitados o los nueve, empates); ninguna acción de la escalada aprueba (SC-003); la sesión guarda y lee la forma nueva de `zoneProposals.niche`, descarta una forma inválida sin romper la partida e ignora `signals` viejas. Deben fallar antes de T058. *Nota T054: la API recibe `deck` (no `deckKey`) y devuelve `deckKey` (E4); `exhausted` con 5 tandas devuelve `batch: null` sin llamar a nada; el respaldo se guarda en el mazo con `source: 'fallback'` y cuenta para las 5; modo guía → tanda de respaldo con `guide`, o `guideMode` si no queda; forma viva por puestos y al guardar solo `stalls[current]` sin `ownSubs` ni `micro:own:*` (E1, E3); un `micro: { id }` de otro subnicho da `invalidChoice`; `own` exige tres niveles; solo `publicLabel` editable; `origin` con `catalog` (E7); `enterZone` y `restoreWorld` de la zona 2 no fallan con la forma nueva y no emiten `showProposals` (E2); las pruebas del juego viejo (`path`, `collectSignal`) siguen en verde.*
- [x] T058 [US1] (backend) Implementar T057 en `src/application/zones/niche-rules.js`, `src/application/zone-proposals.js`, `src/application/zone-flow.js` (solo lo de la zona 2) y `src/application/game-session.js` (`readWorld3dState`, A12). Depende de T054 y T056. *Nota T054: también `src/application/proposal-shape.js` (lector `readNicheClimbState`, `PROPOSAL_KINDS` con `nicheBatch`, E1) y las ramas de `zoneContext`, `playedState`, `restoreWorld` y `requestProposals` (E2). Solo añade: no borra `path`, `ladder`, `collectSignal` ni `nichePaths` (E13); `readWorld3dState` devuelve `signals: []`.*
- [x] T059 [P] [US1] (qa) Pruebas primero en `tests/engine/climb-logic.test.js` (pisos y transiciones; caída voluntaria → piso de abajo, salto fallido → mismo piso, piso base → piso base; barra "tanda n de total" y "Anteriores" desactivado en la primera; plataforma propia en el centro con las otras dos intactas; la cima pide abrir la tarjeta por callback y nunca aprueba; competidores por nivel de la tabla del contenido; caídas sin `registerFailure` ni contador de ayuda, D80; caída detectada a 4 m bajo el piso; con 5 tandas `exhausted` repasa desde la primera; tanda de 1 o 2 opciones; la torre aprobada se rehace desde `extras`), `tests/architecture.test.js` (`games/climb-*` no importa `application/` ni `domain/`), `tests/engine/zones-content.test.js` (9 puestos con nombre oficial exacto y nombre corto, "Otro" y "Recomiéndame"; lecturas en tres niveles; seis subnichos de respaldo por puesto y nueve ángulos; tablas de competidores y de ventaja y riesgo), `tests/engine/layout.test.js` (los 11 objetos no tapan los pasillos ni los puentes; la torre queda fuera de la zona, sin tocar zonas, puentes, `plazaBoxes`, chispas ni el dron de la sala; hueco de 6 m o más, mayor que el salto máximo calculado con `PHYSICS3D` y con el ajuste de la ayuda; el anexo `zoneAnnexes` cubre la torre y no pisa ninguna zona; el dron de la torre recorre solo el piso base; puestos y modelos de la torre con `optional: true`) y `tests/engine/pix-voice.test.js` (las claves `niche.climb.*` y `niche.stall.*` tienen texto y ninguno contiene una promesa).
- [x] T060 [P] [US1] (frontend) Contenido desde `contenido.md` sección 2: reescribir `src/content/world-1/zone-niche.js` (puestos, lecturas, notas, respaldo, competidores, ventaja y riesgo tipo, textos de pantalla, pregunta de "Recomiéndame"), los objetos de la zona 2 y las cajas de la torre en `src/content/world-1/layout.js`, el `rulesData` de la zona 2 en `src/content/world-1/zones.js`, y las claves nuevas en `src/content/world-1/pix-lines.js`. No borra todavía lo viejo (T066). *Nota T054: `layout.nicheTower` (piso base, portal), el dron en `layout.enemies` y `layout.zoneAnnexes` (E9); `rulesData.stalls` se añade sin quitar `signals` ni `ladders`, y **no** cambia `proposalKind` (eso va en T062, E13). "Otro" no tiene subnichos de respaldo (E14).*
- [x] T061 [US1] (frontend) Crear `src/presentation/world3d/games/climb-logic.js` (máquina de estados pura de la escalada) hasta poner T059 en verde. Depende de T059 y T060.
- [x] T062 [US1] (frontend) Crear `src/presentation/world3d/games/climb-game.js` y registrarlo en `src/presentation/world3d/zone-games.js` en lugar del juego viejo de la zona 2: puestos con letrero, torre que se rehace, plataformas que suben y se hunden, competidores, dron del piso base, portal "Volver a los puestos", carteles solo de los pisos de arriba, bandera de lienzo (solo texto, FR-051), llamadas a `requestNicheBatch` / `nicheBatchAt` / `recommendStall` por callbacks de `zone-view.js` (A3) y tarjeta abierta con `prepareApproval` (A4). Zona aprobada con la bandera izada (FR-020d). Depende de T058 y T061. *Nota T054: usa los ganchos de T073 (`stage`, `placePlayer`, `setAction`, `onFrame`, `onFall`, E8); las plataformas de la torre no son oclusores ni se desvanecen (E11); reglas de rendimiento de E12; en el mismo cambio, `proposalKind: 'nicheBatch'` en `zones.js` y `createClimbGame` en lugar de `createNicheGame` en `src/main.js` (E13). Depende también de T073.*
- [x] T063 [P] [US1] (frontend) Crear `src/presentation/screens/climb.js` (barra de tandas, "Escribir la mía", formulario de "Otro" con "Subir a su torre" y "Aprobar así", pregunta de "Recomiéndame", modo guía de la escalada) y ajustar `src/presentation/screens/zone.js` para la tarjeta "Iza tu bandera" (tres niveles con su barra, ventaja, riesgo, etiqueta pública editable, aviso de "sin medir"). Todo con `textContent`.
- [x] T073 [P] [US1] (frontend) Ganchos del mundo para la torre (contrato, E8 a E10), con pruebas primero de `qa` en `tests/engine/` donde la lógica sea pura: `src/presentation/world3d/world.js` (`onFrame` con `body` y `actionPressed`; caída interceptable antes de `onFail`; `placeAt` con giro), `zone-runtime.js` y `zone-view.js` (anexo de zona `layout.zoneAnnexes` tratado como la zona `niche` sin volver a saludar; `stage`, `addSolid`/`removeSolid`, `placePlayer`, `setAction`, `onFrame`, `onFall` en el contexto de los juegos; caídas resueltas por el juego sin `registerFailure` ni `recordFailure`; golpes del dron en el anexo sin `recordFailure`), y `zone-games.js` (reparto de `onFrame` y `onFall`). Las zonas 1, 3, 4 y 5 no cambian de comportamiento. Puede empezar ya: no depende de backend.
- [x] T064 (qa) Retirar o adaptar las pruebas del juego viejo (señales, radar, yunque, caminos: `niche-rules.test.js`, `niche-logic.test.js`, las de `nichePaths` en `zone-items-ai.test.js`, `signalCollected` en `events-3d.test.js`) sin bajar la cobertura de lo que sigue vivo. Depende de que T062 esté en verde. *Hecha el 2026-11-30 con T065 y T066 (bitácora): ya no existen `niche-rules.test.js` ni `niche-logic.test.js`; `events-3d.test.js` excluye `signalCollected`.*
- [x] T065 (backend) Retirar el código viejo de `application/` y `adapters/ai/` según la tabla "Qué se retira" del contrato (`collectSignal`, escritura de `signals`, `ladder`, elección `path`, `nichePaths`, `GUIDE_KINDS.NICHE_PATHS`, `signalCollected` en `events.js`). Depende de T064. *Nota T065 (2026-11-30): retirado en `application/` y `adapters/ai/`, incluido `GUIDE_KINDS.NICHE_PATHS` en `ports.js` (archivo del arquitecto, edición mínima); `choiceIdOf` aún acepta `path` porque `tests/fixtures/played-fixture.js` y `zone-flow-played.test.js` lo usan con reglas propias.*
- [x] T066 (frontend) Retirar el juego viejo de `presentation/` y `content/`: `games/niche-game.js`, `games/niche-logic.js`, `screens/anvil.js`, señales, radar, yunque y pasarelas de `layout.js` y `zone-niche.js`, y las 7 frases sin uso de `pix-lines.js`; borrar sus 7 audios de `assets/audio/pix/` y volver a empaquetar (`scripts/pack-audio.js`). Depende de T064; en paralelo con T065 (archivos distintos). *Nota T066: hecho; `openGuideScreen` (usado por las zonas 3 y 5) pasó de `screens/anvil.js` a `screens/guide-screen.js`; `rulesData.niches` sale ahora de `NICHE_STALLS`. La comprobación en navegador a 375 × 812 queda pendiente (no se pudo levantar el servidor desde el subagente).*
- [x] T067 (sesión principal) Consultar en Magnific el precio exacto de grabar con Norah las 14 frases `niche.climb.*` (y las 9 `niche.stall.*` si el dueño las quiere, Z2-6) y **pedir el sí del dueño al costo** (estimado 320 a 350, más unos 175).
- [x] T068 (sesión principal) Grabar, comprimir (`scripts/shrink-audio.py`) y empaquetar (`scripts/pack-audio.js`) las frases aprobadas en `assets/audio/pix/<clave>.mp3`. Depende de T060 y T067. Sin audio, PIX las muestra escritas.
- [ ] T069 [US1] (qa) Revisión independiente en tamaño teléfono (375 × 812) de la zona 2 con la IA de demostración, sin IA (respaldo y "Escribir la mía") y en modo guía: llegar a la cima, otras opciones, anteriores, caídas, "Otro" en sus dos caminos, "Recomiéndame", aprobar, volver a la zona aprobada y cambiar; medir cuadros por segundo con todos los competidores (plan, rendimiento) y el tiempo de la zona (FR-009, SC-001). Depende de T062, T063, T065 y T066.
- [ ] T070 (seguridad) Revisar la petición `nicheBatch` (lista `exclude` y textos propios como dato, FR-049, FR-050), la validación y el filtro de promesas, la bandera y los carteles como texto (FR-051) y los textos fijos nuevos (SC-007).
- [ ] T071 (arquitecto) Revisar capas, contrato y que solo "Aprobar" escribe la pieza nicho; confirmar que no queda código del juego viejo.
- [x] T072 (sesión principal, **solo si el dueño lo pide en Z2-4**) Generar un modelo propio de puesto (imagen y 3D, reutilizado 9 veces), con el precio exacto confirmado antes (estimado 1.000 a 1.150); `frontend` lo coloca después en `layout.js`.

**Criterios de aceptación de la zona 2 rediseñada** (spec, US1 y FR-012 a FR-020d):
- Presentación de PIX la primera vez; se ven 9 puestos con su nombre, "Otro" y "No sé, recomiéndame".
- Acercarse a un puesto da su nota como orientación general y "Subir"; no decide nada.
- El piso base tiene competidores y tres subnichos enfrente; cada plataforma muestra competencia, ventaja, riesgo y una estrella por tanda.
- Subir reduce la gente; micro nichos del subnicho pisado; la cima aparece al pisar un micro nicho.
- "Ver otras opciones" trae tres nuevas sin repetir; "Anteriores" vuelve; "Escribir la mía" pone una plataforma propia "sin medir".
- Dejarse caer devuelve al piso de abajo para probar otro camino.
- La tarjeta de la bandera muestra los tres niveles y deja editar la etiqueta pública; solo "Aprobar" fija la pieza; la bandera se iza y se abre el puente a la zona 3.
- Sin IA, la zona se termina con el respaldo o "Escribir la mía"; en modo guía, con una pregunta por piso.
- No queda nada de señales, radar, yunque ni caminos en el juego.

---

## Fase 3: Zona 3 · Audiencia — plaza y cápsula [US2] (P2)

**Objetivo**: hablar con las personas de la plaza, llevar una principal (y si quiere una secundaria) a la cápsula y aprobar.

**Prueba independiente**: con fuente de ingreso y nicho aprobados de antemano y la IA de demostración, se lleva una principal y una secundaria a la cápsula y se aprueba; se comprueba el contenido de la pieza.

- [x] T020 [P] [US2] (qa) Pruebas en `tests/application/audience-rules.test.js` y `tests/engine/audience-logic.test.js`: cápsula (la primera es principal, la segunda secundaria, nunca más de dos; sacar, cambiar y reordenar); sin principal `prepareApproval` devuelve `noPrimary`; persona no iluminada en la cápsula da aviso, no bloqueo; campos que faltan quedan en `pendingFields`; persona propia se trata igual; hablar e iluminar no aprueban. *Hecha: `audience-rules.test.js` (12) y `audience-logic.test.js` (11).*
- [x] T021 [US2] (backend) Crear `src/application/zones/audience-rules.js`. *Hecho: registrado en `ZONE_RULES`.*
- [x] T022 [P] [US2] (frontend) Crear `src/content/world-1/zone-audience.js` desde `contenido.md`: objetos, campos de "Otra persona" y textos. *Hecho (base previa; se añadieron textos de ficha, cápsula, formulario y rótulos de la pieza).*
- [x] T023 [US2] (frontend) Crear `src/presentation/world3d/games/audience-logic.js` y `audience-game.js`: personas con globo (visitantes con color propio o forma simple), iluminar con la frase de PIX, llevar a la cápsula, "Aprobar" solo con principal. *Hecho: se habla y desde la ficha se lleva a la cápsula; la que brilla tiene aro y disco dorado.*
- [x] T024 [P] [US2] (frontend) Crear `src/presentation/screens/persona.js`: ficha corta (edad, país, qué busca, cuánto puede gastar) y formulario de "Otra persona".
- [ ] T025 [US2] (qa) Revisión en tamaño teléfono de la zona 3 con la IA de demostración y sin IA. *Revisión hecha por quien programó (375×812, demostración, modo guía y persona propia); falta la revisión independiente de `qa`.*

**Criterios de aceptación de la zona 3** (spec, US2 y FR-021 a FR-028):
- Aparecen de 4 a 6 personas distintas, cada una con su globo; mientras la IA trabaja, PIX cuenta un dato útil.
- Hablar muestra la ficha corta; se iluminan solo las que el nicho puede ayudar, con la razón de PIX.
- Cápsula con una principal y como mucho una secundaria; se pueden sacar, cambiar y reordenar.
- Sin principal no hay "Aprobar" y PIX explica por qué; una no iluminada se puede llevar con aviso.
- Al aprobar: audiencia en el inventario con principal y secundaria, puente a la zona 4 abierto.
- "Otra persona" aparece en la plaza y se trata igual. No se piden mercados ni plataformas.

---

## Fase 4: Zona 4 · Tiempo — balanza y torre [US3] (P2) — en paralelo con la Fase 3

**Objetivo**: estimar el tiempo con la balanza (opcional), subir al piso que se puede sostener y aprobar, sin IA.

**Prueba independiente**: sin IA, se usa la balanza, se sube a un piso y se aprueba; la pieza guarda horas y rutina, y los bloques no se enviaron a ninguna parte.

- [x] T026 [P] [US3] (qa) Pruebas en `tests/application/time-rules.test.js` y `tests/engine/time-logic.test.js`: horas libres de la balanza; piso señalado sin elegirlo; cero o menos y más de 10 horas; otra cantidad → rutina del piso más cercano; pieza con `hoursPerWeek`, `floor` y `routine`; con un espía del puerto de IA y de la partida guardada, los bloques no aparecen en ninguna petición ni en el guardado (SC-006); la zona no llama a la IA.
- [x] T027 [US3] (backend) Crear `src/application/zones/time-rules.js`.
- [x] T028 [P] [US3] (frontend) Crear `src/content/world-1/zone-time.js` desde `contenido.md`: bloques, horas despiertas de referencia, pisos de 2, 5 y 10 h con su rutina, cajas de choque de la torre y textos.
- [x] T029 [US3] (frontend) Crear `src/presentation/world3d/games/time-logic.js` y `time-game.js`: balanza que se inclina, torre con tres pisos que se pisan, rutina del piso al llegar, terminal "Otra cantidad".
- [x] T030 [P] [US3] (frontend) Crear `src/presentation/screens/balance.js`: poner horas a los bloques de la semana y escribir otra cantidad de horas. Los bloques solo viven en la memoria de la pantalla y de `time-logic.js`.
- [ ] T031 [US3] (qa) Revisión en tamaño teléfono de la zona 4.
  - Nota (frontend, 2026-11-30): revisión propia a 375x812 hecha (balanza, otra cantidad, piso, tarjeta, aprobar y puente a la zona 5; la pantalla de la torre se abrió a mano). Falta la revisión independiente de QA, y en teléfono real.

**Criterios de aceptación de la zona 4** (spec, US3 y FR-029 a FR-035):
- PIX dice que es mejor poco y constante, y ofrece la balanza ("No estoy seguro, ayúdame a estimarlo").
- La balanza muestra las horas libres y señala un piso sin elegirlo; no es obligatoria.
- Cada piso muestra su rutina fija (publicaciones, grabar, editar, responder).
- Otra cantidad de horas se acepta y muestra la rutina del piso más cercano.
- Al aprobar: tiempo en el inventario con horas y rutina, puente a la zona 5 abierto.
- Ninguna parte usa la IA; los bloques no salen del dispositivo ni se guardan.

---

## Fase 5: Zona 5 · Meta a 90 días — detector [US4] (P3)

**Objetivo**: separar metas buenas de trampas con el detector, elegir una de tres metas y aprobar; abrir la plaza y anunciar al jefe.

**Prueba independiente**: con las cuatro piezas anteriores aprobadas y la IA de demostración, se pasan metas por el detector, se elige una de las tres y se aprueba; se abre el puente a la plaza.

- [x] T032 [P] [US4] (qa) Pruebas en `tests/application/goal-rules.test.js` y `tests/engine/goal-logic.test.js`: los cuatro criterios del detector (número, 90 días, publicaciones por semana dentro del piso aprobado, indicador ligado a la fuente de ingreso); las trampas se rompen siempre y `prepareApproval` devuelve `trapGoal`; las metas de la IA que no pasan se descartan; metas de respaldo rellenadas con lo aprobado para cada fuente de ingreso y piso; con 2 horas las tres metas caben; meta propia rota se aprueba con `failedCriteria` y aviso (D72); ninguna meta dice "garantizado".
- [x] T033 [US4] (backend) Crear `src/application/zones/goal-rules.js` (`detect`, trampas, pieza meta, respaldo).
- [x] T034 [P] [US4] (frontend) Crear `src/content/world-1/zone-goal.js` desde `contenido.md`: metas trampa (al menos dos), metas buenas de ejemplo, plantillas de respaldo, indicadores por fuente de ingreso y textos.
- [x] T035 [US4] (frontend) Crear `src/presentation/world3d/games/goal-logic.js` y `goal-game.js`: metas flotantes, detector que rompe (efecto de imagen con errores) o ilumina, PIX dice el criterio que falta, tres metas propuestas con una recomendada, terminal "Mi meta"; tras aprobar, `announceBoss` y puente a la plaza.
- [x] T036 [P] [US4] (frontend) Crear `src/presentation/screens/goal-form.js`: meta propia con indicador, número, plazo y publicaciones por semana (con el valor del piso aprobado ya puesto).
- [ ] T037 [US4] (qa) Revisión en tamaño teléfono de la zona 5 con la IA de demostración y sin IA.
  - Nota (frontend, 2026-11-30): T032 a T036 hechas. Revisión propia a 375x812 con IA de demostración y sin IA (modo guía y meta propia): se aprueba, se abre el puente a la plaza y PIX anuncia al jefe. Falta la revisión independiente de QA y en teléfono real.

**Criterios de aceptación de la zona 5** (spec, US4 y FR-036 a FR-042, FR-056):
- Hay metas repartidas, al menos dos trampa; las trampa se rompen y nunca se pueden aprobar.
- El detector dice qué criterio falta o ilumina los que cumple.
- Tras pasar una meta, aparecen tres metas buenas coherentes con lo aprobado, una recomendada; con 2 horas todas caben.
- La tarjeta muestra meta, número, fecha y fuente de ingreso; ninguna meta se presenta como resultado garantizado.
- La meta propia pasa por el detector; si se rompe, PIX dice qué falta y se puede aprobar igual (D72).
- Al aprobar: meta en el inventario, zona encendida, puente a la plaza abierto y PIX anuncia al jefe (el jefe aún no aparece, D70).

---

## Fase 6: Arte y voz (D68, D69)

**Propósito**: los tres modelos nuevos y las frases de PIX con la voz de Norah. Puede empezar en cuanto `contenido.md` (T001) esté revisado; las zonas no esperan a esta fase.

- [x] T038 (sesión principal) Consultar en Magnific el precio exacto de los modelos (torre y detector; el radar ya no se genera, D79: imagen con Nano Banana y 3D con Tripo) y **pedir el sí del dueño al costo** (estimado 2.000 a 2.300 créditos sin el radar). *Hecha: el radar no se generó (D79); el dueño aprobó el costo de la torre (D111, 1.035 créditos) y del detector y la zona 5 (2026-12-09, unos 4.140 créditos).*
- [x] T039 (sesión principal) Generar los tres modelos con la dirección de arte de D41; originales en `docs/arte/3d/modelos/`; comprimir con `scripts/shrink-glb.py` a `assets/models/radar.glb`, `torre.glb`, `detector.glb`; empaquetar con `scripts/pack-models.js`. Depende de T038. *Hecha: `assets/models/torre.glb` y `detector.glb` (más pedestales y tablero de la zona 5), originales en `docs/arte/3d/modelos/`; sin radar (D79).*
- [x] T040 (sesión principal) Con la lista final de frases de `pix-lines.js` (T012), consultar el precio exacto de la grabación con la voz de Norah y **pedir el sí del dueño al costo** (estimado 800 a 1.400 créditos). *Hecha: aprobada la grabación de 40 frases por 978 créditos (D75).*
- [x] T041 (sesión principal) Grabar las frases en `assets/audio/pix/<clave>.mp3`, comprimir con `scripts/shrink-audio.py` y empaquetar con `scripts/pack-audio.js`. Depende de T040. *Hecha el 2026-11-29 (40 frases con Norah); después se grabaron también las de la escalada, la audiencia y la práctica de la zona 5.*
- [x] T042 (frontend) Colocar los tres modelos en sus zonas (orientación, escala, la torre con sus cajas de choque del contenido) y comprobar que las frases nuevas suenan con su clave. Depende de T039 y T041. *Hecha: torre en la zona 4 (D111) y arco detector en la zona 5 con colisión ajustada (2026-12-09); las frases suenan por su clave.*

**Checkpoint**: cada zona tiene su objeto principal reconocible y PIX habla con la misma voz que en la zona 1. Sin modelos o sin audio, todo sigue jugable con formas simples y texto.

---

## Fase 7: Integración y revisión [US5] [US6]

- [ ] T043 [P] [US5] (qa) Pruebas en `tests/application/world1-review.test.js`: con las cinco piezas aprobadas, cambiar la fuente de ingreso deja por revisar nicho, audiencia y meta; cambiar el nicho, audiencia y meta; cambiar el tiempo, solo la meta (SC-004); la zona por revisar muestra la respuesta anterior y confirmar pasa por "Aprobar"; cambiar una pieza mientras otra zona está sin aprobar descarta sus propuestas dependientes.
- [ ] T044 [P] [US6] (qa) Pruebas de punta a punta sin IA directa en `tests/application/zone-proposals.test.js` (ampliado): las cuatro zonas se completan con el modo guía, y de nuevo solo con respuestas propias y contenido de respaldo (SC-005); al recargar a mitad de zona se vuelve a su entrada con las propuestas conservadas (FR-054).
- [ ] T045 (frontend) Conectar todo en `src/main.js`: `zone-proposals`, reglas de las cuatro zonas, juegos registrados, `announceBoss`. *Nota T002: `main.js` copia el contenido de cada zona a `rulesData` (A2) y aquí se retira `WORLD_1_INTERESTS` (A13).* Corregir lo que fallen T043 y T044 en los archivos de su reparto (backend en `application/` y `adapters/`).
- [ ] T046 (arquitecto) Revisar capas, contrato y `main.js`; confirmar que solo el botón "Aprobar" escribe en el inventario.
- [x] T047 (qa) Correr todas las pruebas (`node --test`) y la de arquitectura; anotar el número real de pruebas. *Hecha el 2026-12-16: 1000 pruebas, 999 pasan, 0 fallan, 1 pendiente (la del jefe); la prueba de arquitectura pasa.*
- [ ] T048 (seguridad) Revisión: peticiones y validación de la IA (FR-047, FR-049), texto mostrado siempre como texto (FR-051), datos del jugador solo por el canal de IA (FR-050), bloques de la balanza fuera de toda petición y del guardado (SC-006), ningún texto fijo con promesa (SC-007).
- [ ] T049 (pm) Revisar los textos finales del código (`zone-*.js`, `pix-lines.js`) contra `contenido.md`, F01 y F11, y que el contenido salga de la factoría.
- [ ] T050 (qa) Revisión en tamaño teléfono del Mundo 1 completo (zonas 1 a 5 seguidas) y prueba del dueño en su teléfono con la página publicada en privado; medir el tiempo de cada zona (SC-001, SC-002) sin marcar como cumplidos los criterios que piden personas reales (SC-008 a SC-010).
- [ ] T051 (pm) Actualizar `ESTADO.md`, la especificación y, si hace falta, `README.md`.
- [x] ~~T052~~ *(superada, D132: el juego se publica en canonia.pages.dev)* (sesión principal) Publicar el juego dentro de Claude en el mismo enlace.

---

## Dependencias y orden

- **Fase 1** bloquea a todas las zonas. Dentro de ella: T001 → T012; T003 → T004; T005 → T006; T007 → T008 (T008 necesita T004 y T006); T010 y T011 pueden ir en paralelo con el backend.
- **Fase 2** (zona 2) va primero: es P1 y su pieza la necesitan las zonas 3 y 5. **Fase 2b** la sustituye (D79): T054 → T056 y T058; T055 → T056; T057 → T058; T059 → T061; T060 → T061; T058, T061 y T073 → T062; T073 en paralelo desde ya (solo presentación); T062 en verde → T064 → T065 y T066 (en paralelo); T060 y T067 → T068; T069 al final con T070 y T071. T072 solo con el sí del dueño. Las zonas 3 a 5 ya hechas no esperan a la Fase 2b.
- **Fases 3 y 4** van en paralelo: archivos distintos y la zona 4 no depende de ninguna pieza. Los registros comunes (`zones.js`, `layout.js`, `pix-lines.js`) ya quedaron hechos en T012, así que no se tocan a la vez.
- **Fase 5** necesita las Fases 2 y 4 (nicho y tiempo para el detector y las metas).
- **Fase 6** puede empezar tras T001 y T012; T042 espera a T039 y T041.
- **Fase 7** al final; T045 después de T043 y T044.
- En cada fase: pruebas (qa) antes que reglas (backend) y que juego (frontend); reglas antes que juego.

## Estrategia

1. **Base común** y **zona 2**: con eso ya se puede jugar fuente de ingreso y nicho. Conviene enseñárselo al dueño aquí.
2. **Zonas 3 y 4** en paralelo, después **zona 5**.
3. **Arte y voz** en paralelo, cada lote con su costo confirmado.
4. **Integración, revisión y publicación** con el sí del dueño.
5. **Después (D70)**: especificación del jefe del Mundo 1.

## Notas

- Total: **73 tareas en 8 fases** (52 del plan aprobado, de las que T016 y T019 se cancelan, más 21 de la Fase 2b: T053 a T073, una de ellas opcional; T073 la añadió la revisión del arquitecto, T054). Antes: (13 de base común, 6 de la zona 2, 6 de la zona 3, 6 de la zona 4, 6 de la zona 5, 5 de arte y voz y 10 de integración y revisión).
- Todo commit, subida, unión a `main` y publicación requiere el sí explícito del dueño.
- Lo que una tarea descubra que no está en la especificación se reporta al PM; no se construye.
- Los criterios que piden personas o teléfonos reales no se marcan como cumplidos con pruebas automáticas.
- **Ajustes de la zona 2 tras la prueba del dueño (2026-12-01, D83 a D85, frontend):** (1) torre aprobada o "por revisar" ya no es un callejón: la barra ofrece "Probar otro camino" y rehace la torre del puesto para escalar y cambiar (FR-011, FR-020d); el marcador ya no pinta de verde una zona "por revisar". (2) Los competidores empujan suave al personaje sin sacarlo de la plataforma (`crowdPush`). (3) El dron pasea al azar por su plataforma (`createWander`, `area` en `layout.enemies`; D83). (4) El cartel de la plataforma que se pisa se hace pequeño y baja (D85). (5) El portal "Volver a los puestos" se cruza caminando, solo al entrar al hueco desde fuera (D84, `createDoorway`). Pruebas en `tests/engine/climb-logic.test.js`, `enemy-math.test.js` y `climb-screens.test.js`. Pendiente de la prueba del dueño en teléfono real.
