# Implementation Plan: Mundo 1 — Zonas 2 a 5 (nicho, audiencia, tiempo y meta a 90 días)

**Branch**: `007-mundo-1-zonas` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Estado**: aprobado (D74). **Zona 2 replanificada el 2026-11-30 por D77 a D79** (escalada de la especialidad en lugar de señales, radar, yunque y caminos): las secciones marcadas "D79" están pendientes de aprobación del dueño. Las zonas 3 a 5 no cambian.

**Input**: [spec.md](spec.md) (aprobada en D73, con D67 a D72), la base 3D publicada ([006/plan.md](../006-motor-3d/plan.md), [006/contracts/eventos-3d.md](../006-motor-3d/contracts/eventos-3d.md)), el plan de la versión jugable mínima ([005/plan.md](../005-version-jugable-minima/plan.md) y [005/contracts/puertos.md](../005-version-jugable-minima/contracts/puertos.md)), el diseño `docs/diseno/mundo-1-zonas.md` y las fuentes oficiales de F01 (`docs-entrada/05-especificacion-maestra-aiif.md`, sección 4; `docs-entrada/04-prompt-maestro-aiif.md`).

## Summary

Llenar las cuatro plataformas vacías del Mundo 1 con su juego propio (D67): escalada de la especialidad (nicho, D77 a D79; antes radar y yunque), plaza y cápsula (audiencia), balanza y torre (tiempo) y detector de metas (meta a 90 días). Cada zona termina igual que la zona de fuente de ingreso: tarjeta "Aprobar", zona encendida, puente abierto. Al aprobar la zona 5 se abre el puente a la plaza central y PIX anuncia al jefe, que va en su propia spec (D70).

Enfoque: **no se toca el motor**. Se generaliza el flujo de zona de la base 3D para que acepte, además de las zonas de catálogo (zona 1), **zonas con juego propio** cuya respuesta es una pieza con estructura (varios campos). La lógica de cada juego es pura y se prueba sin navegador; su vista vive en `presentation/world3d/games/`. Las propuestas de la IA (caminos de nicho, personas y metas) entran por una única operación nueva del puerto de IA, validada y filtrada de promesas, con modo guía y con respaldo sin IA en el contenido.

## Technical Context

**Language/Version**: JavaScript (ES2022) en módulos, tipos en JSDoc, HTML y CSS, sin compilación (igual que 005 y 006).

**Primary Dependencies**: three.js 0.160.0 (D50), solo en `presentation/world3d/`. **No se añade ninguna dependencia nueva.**

**Storage**: almacenamiento del navegador detrás de `ProgressStore` (D39). La partida gana dos datos en `world3d`: `signals` y `zoneProposals` (ver "Datos").

**Testing**: `node --test` (hoy 410 pruebas en verde tras la Fase 7 de 006). Lógica de los cuatro juegos, reglas de las piezas, validación de la IA y flujo de zonas, sin navegador. Revisión en tamaño teléfono con el navegador de pruebas y prueba del dueño en su teléfono.

**Target Platform**: página dentro de Claude, sobre todo en el teléfono en vertical (006).

**Project Type**: juego web de una sola página, sin servidor.

**Performance Goals**: los de 006: 30 a 60 cuadros por segundo en un teléfono de gama media; cada zona jugable al entrar aunque sus modelos no hayan cargado (SC-011); acción principal de 1 a 2 minutos por zona (FR-009).

**Constraints**: cada archivo publicado de 16 MB como máximo; los modelos y audios viajan empaquetados como `.js` (`scripts/pack-models.js`, `scripts/pack-audio.js`); mundo completo por debajo de 12 MB (006, decisión 6); la IA solo tras una acción del jugador; ningún dato del jugador sale por otro canal que el de la IA que él usa (FR-050).

**Scale/Scope**: 4 zonas, 4 piezas, 2 modelos 3D nuevos (torre y detector; el radar sale con D79), 40 frases grabadas de PIX (D69, D75) más 14 a 23 de la escalada (7 de las 40 quedan sin uso), 3 tipos de propuesta de la IA (`nicheBatch` sustituye a `nichePaths`).

## Constitution Check

*Se revisa antes de las tareas y de nuevo al cerrar la Fase 1 de tareas (base común).*

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. El jugador decide | Recoger, lanzar al radar, forjar en el yunque, llevar a la cápsula, colocar bloques, subir a un piso y pasar por el detector **no aprueban**: solo informan o abren la tarjeta. La única escritura en el inventario sigue en `zone-flow.js` (`commit`), llamada desde el botón "Aprobar". Las metas trampa nunca llegan a la tarjeta (FR-040); la meta propia rota sí, con aviso (D72). | Cumple |
| II. Fidelidad a la factoría | Nueve nichos oficiales de F01; campos de audiencia y objetivos del prompt maestro; tiempo estimado sin que la IA lo invente (F01). Las lecturas del radar, rutinas de cada piso, metas trampa y metas de respaldo se redactan en `specs/007-mundo-1-zonas/contenido.md` y el PM las revisa contra F01 y F11 antes de pasarlas al código. | Cumple |
| III. Arquitectura por capas | Reglas de cada pieza en `application/zones/`; propuestas de la IA en `application/zone-proposals.js` y `adapters/ai/`; juegos en `presentation/world3d/games/`, cuya lógica (`*-logic.js`) no importa aplicación ni dominio, como los minijuegos. three.js sigue solo en `presentation/world3d/`. La prueba de arquitectura se amplía. | Cumple |
| IV. Pruebas obligatorias | Pruebas antes del código para: ninguna acción de juego aprueba (SC-003), "por revisar" exacto (SC-004), cada zona sin IA directa (SC-005), bloques de la balanza fuera de toda petición (SC-006), trampas no aprobables, lo aprobado sobrevive a recargas. | Cumple |
| V. Simplicidad tecnológica | Sin dependencias nuevas ni compilación. Yunque, balanza, señales, globos y metas se dibujan con formas de código (D68). | Cumple |
| VI. Errores con personaje | Respuestas de la IA inválidas, vacías o con promesas se descartan sin mostrarse y PIX ofrece reintentar, modo guía o respuesta propia (FR-047, FR-048). | Cumple |
| VII. Idioma | Textos del jugador en `src/content/world-1/` y `pix-lines.js`; código en inglés. | Cumple |

**Regla de modelos (D57)**: todo el código (incluidos `events.js`, `main.js`, contenido en `src/content/` y pruebas) lo programa **Sonnet** con los subagentes `frontend`, `backend` y `qa`, también los cambios pequeños. Opus (`pm`, `arquitecto`, `seguridad`) solo planea y revisa. El arte y la voz los genera la sesión principal con Magnific, con el costo confirmado por el dueño antes de cada lote (D68, D69).

## Project Structure

### Documentation (this feature)

```text
specs/007-mundo-1-zonas/
├── spec.md                 # Aprobada (D73)
├── checklists/requirements.md
├── plan.md                 # Este archivo
├── contracts/
│   └── zonas-jugables.md   # Eventos, comandos y operación de IA nuevos
├── contenido.md            # (tarea T001, pm) Textos y datos fijos de las 4 zonas, revisados contra F01 y F11
└── tasks.md                # Tareas
```

No se crean `research.md`, `data-model.md` ni `quickstart.md` aparte: las decisiones técnicas están en "Decisiones de diseño", el modelo de datos en "Datos de las cuatro piezas" y la guía de validación en "Pruebas".

### Source Code (repository root)

```text
src/
├── domain/                           # SIN CAMBIOS (piezas, inventario, dependencias)
├── application/
│   ├── zone-flow.js                  # CAMBIA: zonas de dos tipos ('catalog' y 'played'); aprobar una pieza con estructura
│   ├── zone-proposals.js             # NUEVO: pedir, validar, guardar y reusar propuestas de la IA; modo guía; respaldo
│   ├── zones/                        # NUEVO: reglas puras de cada pieza (sin three.js ni DOM)
│   │   ├── niche-rules.js            #   D79: pieza nicho desde la cima o "Otro", respaldo de la escalada, recomendar un puesto sin IA
│   │   ├── audience-rules.js         #   cápsula (principal + secundaria, máx. 2), pieza audiencia, campos pendientes
│   │   ├── time-rules.js             #   horas libres de la balanza, piso más cercano, pieza tiempo
│   │   └── goal-rules.js             #   detector (4 criterios), trampas no aprobables, pieza meta, metas de respaldo
│   ├── events.js                     # CAMBIA: eventos y comandos nuevos (contracts/zonas-jugables.md)
│   ├── game-session.js               # CAMBIA: world3d.signals y world3d.zoneProposals
│   └── ports.js                      # CAMBIA: operación opcional proposeZoneItems y tipos de guía nuevos
├── adapters/ai/
│   ├── prompts.js                    # CAMBIA: peticiones de caminos de nicho, personas y metas
│   ├── validate.js                   # CAMBIA: validadores de las tres formas + filtro de promesas
│   ├── claude-sample-adapter.js      # CAMBIA: proposeZoneItems
│   ├── demo-ai-adapter.js            # CAMBIA: respuestas fijas de las tres formas
│   └── guide.js                      # CAMBIA: guía de los tres tipos nuevos
├── content/world-1/
│   ├── zone-niche.js                 # D79: 9 puestos con lecturas y notas, respaldo de la escalada, competidores por nivel, textos
│   ├── zone-audience.js              # NUEVO: plaza, cápsula, campos de la persona propia
│   ├── zone-time.js                  # NUEVO: bloques de la semana, pisos de 2, 5 y 10 h con su rutina
│   ├── zone-goal.js                  # NUEVO: metas trampa (≥2), metas buenas de ejemplo, plantillas de respaldo, indicadores
│   ├── zones.js                      # CAMBIA: registra las 4 zonas nuevas y su conversión a ZoneContent
│   ├── layout.js                     # CAMBIA: posiciones de los objetos de cada zona (sin mover plataformas)
│   └── pix-lines.js                  # CAMBIA: frases fijas nuevas (claves niche.*, audience.*, timeAvailable.*, goal90Days.*, world.boss*)
├── presentation/
│   ├── world3d/
│   │   ├── zone-view.js              # CAMBIA: delega cada zona con juego propio en su módulo de games/
│   │   ├── zone-runtime.js           # CAMBIA: coloca objetos declarados por el contenido (modelo o forma simple)
│   │   ├── zone-games.js             # NUEVO: registro de juegos de zona (como minigame-registry.js)
│   │   └── games/                    # NUEVO
│   │       ├── climb-game.js   + climb-logic.js      # D79: puestos, torre, tandas, caídas, cima y bandera (sustituyen a niche-game/logic)
│   │       ├── audience-game.js + audience-logic.js  # personas con globo, iluminar, cápsula
│   │       ├── time-game.js    + time-logic.js       # balanza y torre
│   │       └── goal-game.js    + goal-logic.js       # metas, detector, propuestas
│   └── screens/
│       ├── zone.js                   # CAMBIA: tarjeta de aprobación de piezas con estructura y "por revisar"
│       ├── climb.js                  # D79: barra de tandas, "Escribir la mía", "Otro" y pregunta de "Recomiéndame" (sustituye a anvil.js)
│       ├── persona.js                # NUEVO: ficha corta de una persona y "Otra persona"
│       ├── balance.js                # NUEVO: bloques de la semana y "otra cantidad de horas"
│       └── goal-form.js              # NUEVO: meta propia (indicador, número, plazo, publicaciones por semana)
└── main.js                           # CAMBIA: crea zone-proposals y registra las zonas nuevas

assets/models/      radar.glb, torre.glb, detector.glb (nuevos, D68) + empaquetados
assets/audio/pix/   frases nuevas de PIX (D69) + empaquetadas
docs/arte/3d/modelos/  originales de los 3 modelos nuevos

tests/
├── application/  zone-flow-played.test.js, zone-proposals.test.js, niche-rules.test.js,
│                 audience-rules.test.js, time-rules.test.js, goal-rules.test.js, world1-review.test.js
├── adapters/     zone-items-ai.test.js
├── engine/       niche-logic.test.js, audience-logic.test.js, time-logic.test.js, goal-logic.test.js,
│                 zones-content.test.js (contenido de las 4 zonas), layout.test.js (objetos sin tapar el camino)
└── architecture.test.js  (games/*-logic.js no importa aplicación ni dominio)
```

**Structure Decision**: se mantiene la estructura de cuatro capas más contenido de 005 y 006. Lo nuevo de esta feature cabe en tres carpetas nuevas (`application/zones/`, `presentation/world3d/games/` y cuatro pantallas) y en archivos de contenido por zona, como pidió D53.

## Qué se reutiliza y qué es nuevo

| Se reutiliza tal cual | Se generaliza | Es nuevo |
|---|---|---|
| Dominio completo: `Piece` (contenido + extras de texto), `Inventory` con dependencias y "por revisar", `Gate` | `zone-flow.js`: una zona puede ser `catalog` (zona 1) o `played` (zonas 2 a 5); aprobar acepta una pieza con estructura | Reglas de las cuatro piezas (`application/zones/`) |
| Motor 3D, cámara, controles, protagonista, PIX, chispas, dron, ayuda, pausa, carga por prioridad | `zone-runtime.js`: los objetos de la zona salen del contenido (tipo, modelo o forma, posición, radio de alcance) | Cuatro juegos (`games/`) con su lógica pura |
| Presentación de zona (D62), voz de PIX (D61), botón con su cara, frases por clave | `zone-view.js`: registro de juegos de zona | Operación de IA `proposeZoneItems` con tres formas y sus validadores |
| IA directa, modo guía (D37, D38), filtro de promesas `containsPromise` (D66) | `screens/zone.js`: tarjeta con varios campos, campos editables y avisos | Cuatro pantallas pequeñas (yunque, persona, balanza, meta propia) |
| Guardado en el navegador, punto de retorno a la entrada de la zona (D39) | `game-session.js`: guarda señales y propuestas | Contenido de las cuatro zonas y frases de PIX |
| Modelos `capsula`, `terminal`, `visitante-a`, `visitante-b`, `maquina-recomendar`, `plataforma` | — | Modelos `radar`, `torre`, `detector` (D68) |

## Datos de las cuatro piezas

El dominio no cambia: una pieza guarda `content` (texto de 2 a 500 caracteres, lo que muestran la ficha y el jefe) y `extras` (claves de texto). Cada pieza con estructura guarda su resumen legible en `content` y sus campos en `extras`. Las reglas de `application/zones/*-rules.js` arman la pieza y la validan antes de `approvePiece`.

| Pieza (`zoneId`) | `content` (resumen) | `extras` | Depende de | Origen |
|---|---|---|---|---|
| `niche` | "Fitness › Yoga › Yoga para oficinistas con dolor de espalda" | `mainNiche`, `subNiche`, `microNiche`, `publicLabel` (editable antes de aprobar; 2 a 40 caracteres, como en 005), `pathAdvantage`, `pathRisk`; con D79 además `stallId`, `subCompetition`, `microCompetition` | `incomeSource` | `ai`, `aiEdited` (si cambió la etiqueta o hay un nivel propio), `player` ("Otro" o los dos niveles propios) o `catalog` (todo del respaldo) |
| `audience` | "Principal: Laura, 32, México, oficinista… · Secundaria: …" | `primary.age`, `primary.sex`, `primary.countries`, `primary.interests`, `primary.problems`, `primary.desires`, `primary.spending`, y lo mismo con `secondary.*` si la hay; `pendingFields` (lista separada por comas de los campos que la IA no rellenó, FR-027) | `niche` | `ai`, `player` ("Otra persona") o mezcla → `aiEdited` |
| `timeAvailable` | "5 horas a la semana" | `hoursPerWeek` (lo que eligió o escribió), `floor` (`2`, `5` o `10`: piso de la rutina), `routine` (texto fijo del piso) | — | `catalog` (piso) o `player` (otra cantidad) |
| `goal90Days` | "Llegar a 1.000 seguidores en 90 días con 3 publicaciones a la semana" | `indicator` (`followers`, `posts`, `sales`, `subscribers`, `other`), `target` (número), `deadlineDays` (`90`), `weeklyPosts`, `incomeLink` (fuente de ingreso a la que va ligada), `failedCriteria` (vacío o lista, D72) | `incomeSource`, `niche`, `timeAvailable` | `ai`, `catalog` (meta de respaldo) o `player` (meta propia) |

Las dependencias son las de `WORLD_1_PIECES` en `src/content/world-1/zones.js`, ya iguales a 004/FR-030 a FR-033: no cambian.

### Datos que no son pieza

| Dato | Dónde vive | Se guarda | Va a la IA |
|---|---|---|---|
| ~~Señales recogidas (D71)~~ (D79: dejan de escribirse; se leen sin error y se ignoran) | `world3d.signals` | Ya no | Ya no |
| Lecturas de los puestos | Contenido fijo (`zone-niche.js`): interés y competencia `low`/`medium`/`high` por nicho | No hace falta | No |
| Puestos visitados (D79) | Estado del juego durante la visita | No | Solo para "Recomiéndame" (propuesto, Z2-2) |
| Tandas de la escalada (D79) | `world3d.zoneProposals.niche` con `items` y `decks` (contrato) | Sí, las del puesto en curso | — |
| Opciones propias de la escalada (D79) | Estado del juego hasta aprobar | No | Solo como `exclude` de las peticiones de ese piso y como `subNiche` al pedir micro nichos |
| Propuestas de la IA (caminos, personas, metas) | `world3d.zoneProposals[zoneId] = { kind, items, basedOn }` | Sí (FR-054), para no pedirlas otra vez | — |
| Cápsula (principal y secundaria) | Estado del juego hasta "Aprobar" | No | No |
| Bloques de la balanza | Solo en memoria de `time-logic.js` | **No** | **No** (FR-031, SC-006) |
| Metas pasadas por el detector | Estado del juego | No | Solo "pasó al menos una" habilita pedir propuestas |

`basedOn` guarda el contenido de las piezas de las que dependía la petición (por ejemplo, nicho y fuente de ingreso para las personas). Si al volver a la zona alguna cambió, las propuestas se descartan y se piden de nuevo (spec, casos límite).

`SAVED_GAME_VERSION` no cambia: las partidas anteriores se abren con `signals: []` y `zoneProposals: {}` (lectura tolerante, como en 006/T011).

## Contratos

Detalle en [contracts/zonas-jugables.md](contracts/zonas-jugables.md). Resumen:

- **Evento nuevo del mundo 3D a la aplicación:** `signalCollected`. No aprueba.
- **`chosenForApproval` se amplía** con `{ zoneId, choice }`, donde `choice` es la elección estructurada de la zona (camino, cápsula, piso u horas, meta). Sigue sin aprobar y solo informa: la vista pide el borrador con `prepareApproval` y abre la tarjeta.
- **Llamadas directas, no eventos** (revisión T002, ajuste A5): `requestProposals` y `checkGoal`, porque la vista necesita su resultado.
- **Comandos nuevos de la aplicación al mundo 3D:** `showProposals`, `proposalsFailed`, `announceBoss`.
- **Operación opcional nueva del puerto de IA:** `proposeZoneItems(request)` con `kind` = `nichePaths` | `personas` | `goals`, y sus tres tipos de modo guía en `GUIDE_KINDS`.
- **Casos de uso nuevos:** `collectSignal`, `requestProposals`, `checkGoal`, `prepareApproval(zoneId, choice)`, y `approveZoneChoice` / `changeZoneChoice` aceptan `{ choice, edits }` en las zonas con juego propio y vuelven a armar la pieza con las reglas (nunca reciben el borrador).

> **Revisión del arquitecto (T002, 2026-11-28):** el contrato lleva 13 ajustes (A1 a A13) frente al código actual: `zoneKind` y `rulesData` en `ZoneContent`, `extras.choiceId`, elección `current` para confirmar, ids de propuestas puestos por la aplicación, detector solo en la aplicación, una sola lista de tipos de guía, `signals` y `zoneProposals` dentro de `readWorld3dState`, y retirar `WORLD_1_INTERESTS` solo en T045. Detalle y motivo de cada uno en [contracts/zonas-jugables.md](contracts/zonas-jugables.md), "Revisión del arquitecto (T002)".

## Las cuatro zonas: cómo funciona cada una

### Zona 2 · Nicho: escalada de la especialidad (US1, FR-012 a FR-020d) — D79, Z2-1 a Z2-6 decididas en D80

*Revisada por el arquitecto en T054 (2026-11-30) contra el código: ajustes E1 a E14 en el contrato, "Zona 2: escalada". Lo de abajo ya los incorpora.*

Sustituye al diseño de señales, radar y yunque (que se conserva abajo como "versión anterior" para la tarea de retirada). Referencia jugable: la maqueta aprobada (`docs/arte/3d/maquetas/maqueta/escalada.js`). Detalle de datos y textos en `contenido.md`, sección 2; contrato en `contracts/zonas-jugables.md`, "Zona 2: escalada".

- **Objetos en la plataforma de la zona (11):** nueve puestos (`maquina.glb` reutilizada, con letrero, color e ícono de código; un modelo propio es la pregunta Z2-4) en dos filas al norte (5 al fondo y 4 al frente, a 3,8 m), y "Otro" (`terminal.glb`) y "No sé, recomiéndame" (`maquina-recomendar.glb`) junto a la entrada, donde ya están. Los pasillos de los puentes quedan libres (contenido 2.2).
- **Puesto:** al entrar en su aro, PIX dice su nota (`niche.stall.<id>`, o texto si no se graba) y la acción es "Subir". Acercarse no decide nada (FR-013, FR-014).
- **Torre:** al norte de la zona, fuera de su plataforma, sin tocar puentes ni la zona 1; geometría de la maqueta (contenido 2.3). Piso base a la altura de la zona (1), centro en x 26, z −45,5 o más al norte: **hueco de 6 m o más** con la zona, que el salto máximo (≈ 4,75 m) no cruza en ningún sentido (E9). Es una sola torre: al subir a un puesto se rehace con su tema. Lo fijo va en `layout.js` (`nicheTower`: piso base, portal `portal.glb` "Volver a los puestos" y el dron de spam en `layout.enemies`); lo variable (subnichos, micro nichos, cima con mástil y bandera de código, carteles, competidores `visitante-a`/`-b`) lo crea el juego.
- **Anexo de zona (E9):** `layout.zoneAnnexes` declara la huella de la torre como parte de la zona `niche`, para que volver por el portal no cuente como entrar de nuevo (sin repetir saludo, HUD y haz igual). No entra en la ruta de la ayuda (FR-010).
- **Ganchos del mundo (E8, tarea T073):** `world.js` pasa `body` y `actionPressed` a `onFrame` y deja interceptar las caídas; `zone-view.js` da al juego `stage` (escena, cargador, `addSolid`/`removeSolid`), `placePlayer`, `setAction`, `onFrame` y `onFall`. Las plataformas de la torre no son oclusores de la cámara (E11).
- **Tandas:** al llegar a un piso sin tandas, la vista llama a `requestNicheBatch(deck)` (llamada directa, A5); mientras tanto la plataforma muestra "Preparando opciones…" y PIX dice `niche.climb.waiting`. "Ver otras opciones" pide con `fresh` o, si el mazo ya tiene tandas sin ver, usa `nicheBatchAt`; "Anteriores" usa `nicheBatchAt`; las plataformas viejas se hunden y las nuevas suben, y la que se pisa no se mueve (como en la maqueta). Máximo **5 tandas por piso** (D80); después, `exhausted` y repaso. Sin IA o en modo guía, tandas de respaldo guardadas con `source: 'fallback'` (E4).
- **Escribir la mía:** vive solo en `climb-logic.js` hasta aprobar; ocupa el lugar del centro con competencia "sin medir". Si se piden micro nichos de un subnicho propio, su texto va en `deck.parentOwn` y no se guarda en disco (E3).
- **Caídas (D80):** `climb-logic.js` decide el piso de vuelta (FR-020a) en cuanto el cuerpo baja 4 m del piso; `onFall` cubre el resto. Ni `registerFailure` ni contador de ayuda. El dron del piso base sí quita chispas (D49), sin contar para la ayuda (E10).
- **Salto:** el del juego se corta al soltar y la maqueta daba el salto completo con un toque; los saltos de la torre piden mantener. Se mide en T069; no se cambia la física sin el sí del dueño (E11).
- **Cima:** "Izar mi bandera" → `prepareApproval('niche', { type: 'climb', … })` → tarjeta "Iza tu bandera" (`screens/zone.js`, con la etiqueta pública editable) → "Aprobar" → `approveZoneChoice`. La bandera se pinta con la etiqueta aprobada y PIX dice `niche.climb.approved`.
- **"Otro":** formulario de `screens/climb.js`: solo el principal → torre propia (piso base "sin medir") con opciones de la IA o de respaldo para ese tema; los tres niveles → "Aprobar así" (FR-019).
- **"No sé, recomiéndame":** pregunta jugada (contenido 2.7) → `recommendStall`; enciende el puesto recomendado y PIX dice `incomeSource.recommended`. No sube por el jugador (FR-020).
- **Sin IA:** respaldo del contenido (seis subnichos por puesto y micro nichos con ángulos) y "Escribir la mía" en cada piso; modo guía con una sola pregunta por piso que pide nueve opciones (Z2-5).
- **Zona aprobada:** el puesto aprobado se ve encendido; su torre muestra el camino aprobado con la bandera izada; aprobar otra cima es un cambio (FR-020d, 006/FR-046).
- **Rendimiento (E12):** como mucho 24 competidores a la vez (contenido 2.3): clones estáticos sin animación, dos materiales compartidos, sin sombras propias, paseo sin física; los de los pisos de abajo ocultos; al hundirse una plataforma se libera su geometría y su textura. Puestos y modelos de la torre con `optional: true` (no retienen la carga). Si un teléfono de gama media baja de 30 cuadros por segundo, `frontend` quita primero los del piso de abajo.
- **Guardado (E1, E3):** `world3d.zoneProposals.niche` vive por puestos (`current`, `stalls`); al guardar se conserva solo el puesto en curso, sin subnichos propios. `world3d.signals` se ignora al leer desde T058 y desaparece en T065.
- **Retirada sin romper (E13):** T058 y T060 solo añaden; T062 cambia `proposalKind` a `nicheBatch` y registra el juego nuevo en `main.js` en el mismo cambio; T065 y T066 borran al final. Las zonas 3 y 5 solo leen `extras.publicLabel` y `content` de la pieza nicho, que no cambian de nombre.

### Zona 2 · versión anterior (señales, radar y yunque) — se retira con D79

- **Objetos:** 9 señales flotantes (forma de código: esfera de luz con su nombre), radar (modelo nuevo), yunque (forma de código), terminal "Otro" (`terminal.glb`), punto "No sé, recomiéndame" (`maquina-recomendar.glb`), y de 2 a 4 caminos que aparecen como pasarelas cortas con un cartel (forma de código).
- **Recoger y lanzar:** acción sobre una señal = llevarla (máx. una en la mano); acción junto al radar = lanzarla. `signalCollected` guarda la señal como contexto (D71). Las señales no suman chispas (FR-013).
- **Radar:** muestra luces (interés) y torres (competencia) con los niveles del contenido; PIX dice una sola vez que es orientación general (FR-014).
- **Yunque:** con una señal (o con "Otro"), el jugador escribe o elige un tema; `niche-rules.ladder()` arma nicho principal (la señal), subnicho (el tema) y deja el micro nicho para los caminos de la IA. Para enseñar que lo específico destaca, las torres bajan en cada nivel usando el **ejemplo fijo del contenido** de ese nicho (escalera de muestra), que funciona igual sin IA (US6, escenario 4).
- **Caminos:** `requestProposals('niche', input)` (llamada directa, ajuste A5) → `proposeZoneItems({ kind: 'nichePaths' })` con fuente de ingreso, señales, nicho y tema. Cada camino trae los tres niveles, etiqueta pública, ventaja, riesgo y si es el recomendado. Subirse a un camino abre la tarjeta con los niveles y la etiqueta editables (FR-018).
- **"Otro":** el jugador escribe su nicho (y si quiere sus tres niveles); el juego lo toma como punto de partida y puede aprobarlo directamente sin pedir caminos (FR-019). Es la salida sin IA (FR-048).
- **"No sé, recomiéndame":** con IA, la petición de caminos lleva la fuente de ingreso, las señales y la respuesta a **una** pregunta jugada del contenido (FR-020). Sin IA, PIX señala entre las señales recogidas la de mejor lectura del radar (más interés, menos competencia), con la regla visible y sin pesos ocultos.

### Zona 3 · Audiencia (US2, FR-021 a FR-028)

- **Objetos:** de 4 a 6 personas (modelos `visitante-a` y `visitante-b` con color distinto por persona; forma simple si no cargan), cada una con un globo de texto (cartel dibujado en lienzo, solo texto); cápsula (`capsula.glb`); terminal "Otra persona" (`terminal.glb`).
- **Al entrar:** si no hay propuestas guardadas (o su `basedOn` cambió), se piden `personas` con nicho, fuente de ingreso y señales. Mientras tanto la zona muestra que trabaja y PIX cuenta un dato útil (FR-008).
- **Hablar:** acción sobre una persona abre su ficha corta (edad, país, qué busca, cuánto puede gastar) en `screens/persona.js`.
- **Iluminar:** la IA marca en cada persona `fit` y una frase `fitReason`; la zona ilumina las que encajan y PIX dice la razón. Iluminar no elige (FR-023). Una persona propia sin IA aparece "sin evaluar": no se ilumina ni se avisa de desajuste.
- **Cápsula:** `audience-rules.capsule` con `add`, `remove`, `swap`: la primera es principal, la segunda secundaria, nunca más de dos (FR-024). Sin principal no hay botón "Aprobar" y PIX lo explica (FR-025). Llevar una persona no iluminada se permite con aviso de PIX (escenario 8).
- **Pieza:** campos del prompt maestro; los que falten quedan en `pendingFields`, no se inventan (FR-027). Mercados y plataformas no se piden (FR-028).

### Zona 4 · Tiempo (US3, FR-029 a FR-035) — sin IA

- **Objetos:** balanza (forma de código con dos platillos), torre de tres pisos (modelo nuevo; cada piso es una plataforma a la que se sube saltando), terminal "Otra cantidad" (`terminal.glb`).
- **Balanza (opcional):** `screens/balance.js` deja poner horas a bloques (trabajo, familia, descanso, estudio, otros); `time-rules.freeHours()` resta de una semana despierta fija del contenido y señala el piso más cercano por debajo sin elegirlo (FR-029 a FR-031). Cero o menos: PIX lo dice con tacto y sugiere revisar o el piso de 2 h. Más de 10: señala el de 10 y deja escribir la cantidad.
- **Torre:** al subir a un piso se ve su rutina fija del contenido (publicaciones por semana y tiempo para grabar, editar y responder) (FR-032). Estar en un piso y pulsar la acción abre la tarjeta.
- **Otra cantidad:** el jugador escribe horas (1 a 40); se muestra la rutina del piso más cercano (FR-033).
- **Privacidad:** los bloques nunca salen de `time-logic.js`; la tarjeta solo recibe `hoursPerWeek` y `floor` (SC-006).

### Zona 5 · Meta a 90 días (US4, FR-036 a FR-042)

- **Objetos:** detector (modelo nuevo, un arco que se cruza), metas flotantes (carteles con forma de código: al menos dos trampa y dos buenas de ejemplo del contenido), terminal "Mi meta" (`terminal.glb`).
- **Detector:** pasar una meta por el arco llama a `checkGoal` (`goal-rules.detect`), que comprueba los cuatro criterios con datos, no con lectura de texto libre: `target` es un número > 0; `deadlineDays` es 90; `weeklyPosts` ≤ publicaciones por semana del piso aprobado; `indicator` está entre los indicadores que el contenido liga a la fuente de ingreso aprobada. Falla → la meta "se rompe" (efecto de imagen con errores) y PIX dice qué criterio falta; pasa → se ilumina con sus criterios (FR-037).
- **Metas trampa:** vienen del contenido con `trap: true`; se rompen siempre y nunca abren la tarjeta (FR-040).
- **Propuestas:** tras pasar al menos una meta, `requestProposals('goal90Days', {})` pide `goals` con fuente de ingreso, nicho, audiencia y tiempo. Cada meta de la IA trae los campos del detector; las que no pasan el detector se descartan en la aplicación (deben ser buenas) y, si quedan menos de tres, se completan con metas de respaldo (ajuste A10, a confirmar por el PM). Se muestran tres, una recomendada (FR-038). Sin IA: las metas de respaldo del contenido (plantillas por fuente de ingreso y piso, rellenadas con lo aprobado) (FR-048).
- **Meta propia (D72):** `screens/goal-form.js` pide indicador, número, plazo y publicaciones por semana (con el valor del piso aprobado ya puesto). Si el detector la rompe, PIX dice qué falta y la tarjeta permite aprobarla igual mostrando los criterios que no cumple, que quedan en `failedCriteria` para el jefe.
- **Al aprobar:** se enciende la zona, se abre el puente a la plaza central (`nextZoneId` de la zona 5 = plaza) y `announceBoss` hace que PIX diga que llega el jefe (FR-056). El jefe no aparece todavía (D70).

### Comunes (FR-001 a FR-011, FR-043 a FR-045, US5)

- Presentación de PIX la primera vez en cada zona (D62), con las frases grabadas (D69).
- Volver a una zona aprobada: sus objetos muestran la respuesta (camino iluminado, personas en la cápsula, piso encendido, meta en el detector) y "Cambiar" sigue 006/FR-046 (`changeZoneChoice`).
- Pieza "por revisar": al entrar, PIX lo dice; la tarjeta muestra la respuesta anterior con "Confirmar" (pasa por "Aprobar") o se juega de nuevo (FR-045).
- Chispas, dron, ayuda, pausa y Ficha funcionan igual en las zonas y puentes nuevos (FR-010).

## IA: peticiones, validación, modo guía y respaldo

- **D79:** en la zona 2, `nichePaths` se sustituye por `nicheBatch` (tandas de 3 por piso, con `exclude` de lo ya visto, competencia como orientación, ventaja, riesgo y una recomendada por tanda; modo guía con 9 por pregunta) y la recomendación opcional `stallRecommend`. Detalle en el contrato, "Zona 2: escalada".
- **Una operación, tres formas.** `proposeZoneItems({ kind, ... })` en `claude-sample-adapter.js`, con su petición en `prompts.js` (`buildNichePathsPrompt`, `buildPersonasPrompt`, `buildGoalsPrompt`) y su validador en `validate.js` (`validateNichePaths`: 2 a 4, distintos, exactamente uno recomendado; `validatePersonas`: 4 a 6, distintas, `fit` sí o no con su frase; `validateGoals`: 3 a 5 con los campos del detector y una recomendada; el detector lo pasa la aplicación, ajuste A10).
- **Reglas en cada petición (FR-049):** evitar propuestas inapropiadas o dañinas; no prometer dinero, seguidores ni resultados (reutiliza `NO_PROMISES`); datos del jugador marcados como datos (`asData`), nunca como instrucciones.
- **Filtro de promesas (D66):** todo texto devuelto pasa por `containsPromise`; el elemento que lo contenga se descarta. Si tras descartar quedan menos del mínimo, se pide una vez más; si vuelve a fallar, PIX ofrece modo guía o respuesta propia (spec, casos límite).
- **Modo guía (D37, D38):** tipos nuevos en `GUIDE_KINDS`: `nichePaths`, `personas`, `goals`. La respuesta pegada pasa por el mismo validador (US6, escenarios 2 y 3). Se conserva la vuelta tras recargar (D39).
- **IA de demostración:** respuestas fijas válidas para las tres formas, para pruebas y para jugar sin IA real.
- **Respaldo sin IA (FR-048):** zona 2 con "Otro"; zona 3 con "Otra persona"; zona 4 entera; zona 5 con metas de respaldo o meta propia.
- **Mostrar siempre como texto (FR-051):** pantallas con `textContent`; carteles 3D dibujados en lienzo; la voz del dispositivo para el texto de la IA o del jugador (D60, D66).

## Arte (D68)

| Objeto | Cómo se hace | Costo aproximado |
|---|---|---|
| ~~Radar de demanda (zona 2)~~ | **Ya no se genera** (D79) | 0 |
| Puestos de nicho (zona 2, D79) | Reutiliza `maquina.glb` ×9 con letrero, color e ícono de código. *Pregunta Z2-4:* un modelo propio de puesto reutilizado 9 veces, mismo camino que las máquinas | 0 (o ~1.000 a 1.150 si el dueño lo pide) |
| Torre de la escalada (zona 2, D79) | Reutiliza `plataforma.glb`, `portal.glb`, `visitante-a/b.glb` (competidores) y `spam.glb`; bandera y mástil con código | 0 |
| Torre del tiempo (zona 4) | **Nuevo**, mismo camino; tres pisos que se puedan pisar (la física usa cajas del contenido, no la malla) | ~1.000 a 1.150 |
| Detector de metas (zona 5) | **Nuevo**, mismo camino; arco que se cruza | ~1.000 a 1.150 |
| Cápsula de la audiencia | Reutiliza `capsula.glb` | 0 |
| Terminales "Otro", "Otra persona", "Otra cantidad", "Mi meta" | Reutiliza `terminal.glb` | 0 |
| Personas de la plaza | Reutiliza `visitante-a.glb` y `visitante-b.glb` con colores distintos | 0 |
| "No sé, recomiéndame" (zona 2) | Reutiliza `maquina-recomendar.glb` | 0 |
| Señales, yunque, caminos, globos, balanza, metas | Formas de código con la dirección de arte de D41 (luz cyan y dorada, vidrio) | 0 |

Total estimado: **unos 3.000 a 3.500 créditos** (D68); con D79, sin el radar, **unos 2.000 a 2.300** (más 1.000 a 1.150 si se pide el puesto propio). D76 (diseño propio de las zonas) queda sin efecto para la zona 2. Antes de generar, la sesión principal consulta el precio exacto en Magnific y **el dueño lo confirma**. Originales en `docs/arte/3d/modelos/`; comprimidos en `assets/models/`. Hasta que lleguen, cada objeto se ve como forma simple y la zona se juega (FR-055, SC-011). Objetivo de peso: los tres modelos juntos por debajo de 2,5 MB empaquetados.

## Frases de PIX y su grabación (D69)

- Las frases fijas nuevas van en `src/content/world-1/pix-lines.js` con claves estables (`niche.*`, `audience.*`, `timeAvailable.*`, `goal90Days.*`, `world.bossAnnounce`). Primero se redactan en `contenido.md` y el PM las revisa contra F01 y la regla anti-garantías de F11 (FR-052, SC-007).
- Reparto previsto (unas 36 a 40): zona 2, unas 10 (presentación, señal no es chispa, radar es orientación, qué es un micro nicho, yunque listo, caminos listos, "Otro", "Recomiéndame", elegido, aviso de cambio); zona 3, unas 9; zona 4, unas 9 (incluye la rutina de cada piso, que es fija); zona 5, unas 10 (incluye una por criterio roto y el anuncio del jefe).
- **No se graban:** lecturas del radar por nicho (se ven en el radar), lo que escribe la IA (caminos, personas, metas, razones) y lo que escribe el jugador: van con voz del dispositivo o como texto (D60, D66).
- Grabación con la voz de Norah (Magnific, eleven_v4), como en 006: `assets/audio/pix/<clave>.mp3`, comprimidas con `scripts/shrink-audio.py` (64 kbps) y empaquetadas con `scripts/pack-audio.js`. Costo previsto **unos 800 a 1.400 créditos**; el precio exacto se confirma con el dueño antes de grabar.
- Si una frase cambia después de grabada, se regraba (regla de `pix-lines.js`).
- **D79 (pendiente, Z2-6):** la escalada necesita 14 frases nuevas (`niche.climb.*`, 1.612 caracteres, unos 320 a 350 créditos) y se proponen grabadas las 9 notas de los puestos (`niche.stall.*`, 880 caracteres, unos 175). Siguen en uso `niche.focus.other`, `niche.topicUnclear`, `niche.publicLabel` y `niche.changeWarn`; 7 frases de la zona 2 quedan sin uso y se borran con su audio en la tarea de retirada (contenido, sección 8).

## Pruebas

| Qué se prueba | Archivo | Requisito |
|---|---|---|
| Ninguna acción de juego aprueba: recoger, lanzar, forjar, llevar a la cápsula, colocar bloques, subir de piso, pasar por el detector | `tests/application/zone-flow-played.test.js` | FR-005, SC-003 |
| "Por revisar" exacto al cambiar cada una de las cinco piezas | `tests/application/world1-review.test.js` | FR-043, FR-044, SC-004 |
| Cada zona se completa con la IA de demostración, con modo guía, y sin ninguna IA | `tests/application/zone-proposals.test.js` | FR-046, FR-048, SC-005 |
| Los bloques de la balanza no aparecen en ninguna petición ni en la partida guardada | `tests/application/time-rules.test.js` + espía del puerto de IA | FR-031, SC-006 |
| Validadores: forma, mínimos y máximos, uno recomendado, textos con promesa descartados, texto como dato | `tests/adapters/zone-items-ai.test.js` | FR-047, FR-049 |
| Reglas puras: escalera del yunque, lecturas del radar, cápsula (máx. 2, principal), horas libres y piso más cercano, detector (4 criterios), trampa no aprobable, meta propia rota aprobable con `failedCriteria` | `tests/application/*-rules.test.js` | FR-014, FR-015, FR-024, FR-025, FR-029, FR-033, FR-037, FR-039, FR-040 |
| Lógica de los cuatro juegos como máquinas de estados que no aprueban | `tests/engine/*-logic.test.js` | FR-005 |
| Contenido: 9 nichos oficiales exactos, lecturas en 3 niveles, ≥2 trampas, pisos 2/5/10 con rutina, plantillas de respaldo para cada fuente y piso, ninguna frase con promesa | `tests/engine/zones-content.test.js` | FR-012, FR-032, FR-036, FR-052 |
| Recarga a mitad de zona: entrada de la zona, propuestas conservadas, nada aprobado | `tests/application/session-3d.test.js` (ampliado) | FR-054 |
| `games/` (juego y lógica) no importa aplicación ni dominio (ajuste A3) | `tests/architecture.test.js` | Principio III |
| Objetos de cada zona no tapan el camino ni el puente | `tests/engine/layout.test.js` | FR-001 |
| D79: `validateNicheBatch` (repetidas y vistas fuera, 2 o 3 en directa, 3 a 9 en guía, una recomendada por tanda, promesas fuera), petición con `exclude` como dato | `tests/adapters/niche-batch-ai.test.js` | FR-016, FR-047, FR-049 |
| D79: tandas (mazo, límite de 5, repaso, `fresh`, caché, respaldo), elección `climb`, pieza y origen, `recommendStall` sin IA, sesión con la forma nueva y señales viejas ignoradas | `tests/application/niche-climb.test.js`, `session-3d.test.js` | FR-013 a FR-020d, FR-054 |
| D79: `climb-logic.js` (pisos, caídas, barra de tandas, plataforma propia, cima) sin aprobar ni importar aplicación | `tests/engine/climb-logic.test.js`, `architecture.test.js` | FR-005, FR-017, FR-020a |
| D79: 9 puestos + 2 objetos, torre fuera de la zona sin tocar puentes, respaldo completo, frases nuevas sin promesas | `tests/engine/zones-content.test.js`, `layout.test.js`, `pix-voice.test.js` | FR-012, FR-015, FR-052 |

Revisión manual: en tamaño teléfono con el navegador de pruebas (cada zona de principio a fin, con IA de demostración y sin IA), y prueba del dueño en su teléfono con la página publicada en privado. SC-001, SC-002 y SC-008 a SC-010 piden personas reales y no se marcan con pruebas automáticas.

## Decisiones de diseño clave

1. **Dos tipos de zona, un solo flujo.** `zone-flow.js` conserva la zona de catálogo y suma la zona con juego propio. Aprobar, cambiar, "por revisar", encender, abrir puente y restaurar el mundo son los mismos para las cinco zonas; solo cambia quién arma la pieza (las reglas de `application/zones/`).
2. **Las reglas de las piezas en aplicación, los juegos en presentación.** Lo que decide si algo se puede aprobar (trampas, cápsula sin principal) vive en aplicación, para que no dependa de la vista. Lo que solo se ve (señales en la mano, balanza, efecto de romperse) vive en `games/`.
3. **El detector usa datos, no lee texto libre.** Las metas llevan sus campos (indicador, número, plazo, publicaciones por semana) y el detector compara con el piso y la fuente aprobados. Así funciona igual con metas del contenido, de la IA o del jugador, y se puede probar.
4. **Una operación de IA para las tres propuestas.** `proposeZoneItems` con `kind` evita tres caminos casi iguales en el puerto, el adaptador, la guía y la demostración.
5. **Propuestas guardadas con su base.** Se guardan con las piezas de las que dependen; si cambian, se piden de nuevo. Cumple FR-054 sin pedir dos veces lo mismo.
6. **Señales en lugar de intereses (D71).** La partida guarda `signals` y las peticiones las envían como contexto. Se deja de pedir la lista de intereses; `WORLD_1_INTERESTS` y la elección de intereses de la sesión quedan sin uso y se retiran en la tarea de limpieza.
7. **Nada del motor cambia.** Plataformas, puentes y física de 006 se usan tal cual; la torre se pisa con cajas declaradas en el contenido.

## Orden de construcción

1. **Base común (backend, frontend, qa):** contratos en `events.js`, sesión con señales y propuestas, `proposeZoneItems` con validadores, guía y demostración, `zone-flow.js` generalizado, registro de juegos y tarjeta de aprobación con estructura. Contenido redactado por el PM en `contenido.md`. Pruebas primero.
2. **Zona 2 · Nicho** (P1): es la que desbloquea el resto.
3. **Zona 3 · Audiencia** y **Zona 4 · Tiempo**, en paralelo (archivos distintos; la 4 no depende de ninguna pieza).
4. **Zona 5 · Meta**, que necesita fuente de ingreso, nicho y tiempo.
5. **Arte y voz** (sesión principal con Magnific): puede empezar en cuanto `contenido.md` esté aprobado; cada lote con costo confirmado por el dueño. Las zonas no esperan: se juegan con formas simples y texto.
6. **Integración y revisión:** `main.js`, cambiar y revisar de punta a punta, sin IA de punta a punta, revisión de seguridad, teléfono, `ESTADO.md` y publicación con el sí del dueño.

## Reparto entre subagentes

| Subagente | Modelo | Es dueño de |
|---|---|---|
| backend | Sonnet | `application/` (incluye `events.js`, `zone-flow.js`, `zone-proposals.js`, `zones/`, `game-session.js`, `ports.js`) y `adapters/ai/` |
| frontend | Sonnet | `presentation/` (incluye `world3d/games/`, `zone-games.js`, pantallas nuevas), `content/world-1/`, `main.js`, `index.html`, `assets/` (empaquetar) |
| qa | Sonnet | `tests/` y revisión en tamaño teléfono |
| arquitecto | Opus | Revisa el contrato, `events.js`, `main.js` y la prueba de arquitectura (no programa) |
| seguridad | Opus | Revisa peticiones y validación de la IA, textos mostrados, que los bloques no salgan y que nada prometa |
| pm | Opus | `contenido.md`, revisión del contenido contra F01 y F11, `ESTADO.md`, la especificación |
| sesión principal | — | Genera los 3 modelos y graba las frases con Magnific, con el costo confirmado por el dueño |

Regla: dos subagentes nunca editan el mismo archivo a la vez. `main.js` lo toca frontend en una sola tarea de integración; `events.js` lo toca backend en una sola tarea de la base común.

## Riesgos

| Riesgo | Efecto | Qué se hace |
|---|---|---|
| Generalizar `zone-flow.js` (552 líneas) rompe la zona 1 | Regresión en lo publicado | Las pruebas de la zona 1 (`zone-flow.test.js`, `world1-zones.test.js`) deben seguir en verde en cada tarea; la zona 1 no cambia de forma |
| `zone-view.js` (591 líneas) crece demasiado | Difícil de mantener | Cada zona en su módulo de `games/`, registrado en `zone-games.js`; `zone-view.js` solo delega |
| La IA devuelve personas o metas pobres o con promesas | Zona bloqueada o texto prohibido | Validación estricta, filtro de promesas, un reintento, modo guía, respuesta propia y respaldo del contenido |
| "Cabe en el tiempo" es discutible | El detector parece arbitrario | Regla visible y simple (publicaciones por semana ≤ las del piso), escrita en el contenido y explicada por PIX |
| Contenido del radar o de las rutinas suena a dato medido o a promesa | Contradice F01 y F11 | Niveles relativos, "orientación general"; revisión del PM y de seguridad antes de grabar |
| Cuatro juegos nuevos alargan la entrega | Retraso | Formas de código primero; arte y voz en paralelo y opcionales para jugar; la zona 4 sin IA |
| El costo de Magnific sube | Gasto no previsto | Precio exacto antes de cada lote y sí del dueño (D68, D69); si no, formas de código y voz del dispositivo |
| Peso del mundo con 3 modelos y ~40 audios más | Carga lenta | Compresión como en 006; meta de mundo < 12 MB; carga por prioridad (zona en curso primero) |
| Datos del jugador en peticiones (tema, persona, meta propia) | Privacidad | Solo por el canal de IA que usa el jugador (FR-050); bloques de la balanza nunca; revisión de seguridad |

## Puntos a confirmar con el dueño

1. **Costo exacto de los 3 modelos** (D68) antes de generarlos.
2. **Costo exacto de las frases de PIX** (D69) antes de grabarlas, con la lista final de `contenido.md`.
3. **Contenido fijo** de `contenido.md` (lecturas del radar de los 9 nichos, rutina de cada piso, metas trampa y de respaldo, frases de PIX): el PM lo revisa contra F01; el dueño puede verlo antes de grabar.

## Complexity Tracking

Sin excepciones a la constitución: no hay dependencias nuevas, capas nuevas ni servidor.
