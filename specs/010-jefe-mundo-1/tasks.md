# Tasks: Jefe del Mundo 1 — el Generalista

**Input**: documentos de diseño en `specs/010-jefe-mundo-1/`

**Prerequisites**: [spec.md](spec.md) (aprobada, D145), [plan.md](plan.md) (aprobado, D147, con P-1 a P-9; P-7 cambiado por D146), maqueta jugable `?jefe=1` (commit 68ece1a), contratos de base [005/contracts/puertos.md](../005-version-jugable-minima/contracts/puertos.md), [006/contracts/eventos-3d.md](../006-motor-3d/contracts/eventos-3d.md) y [007/contracts/zonas-jugables.md](../007-mundo-1-zonas/contracts/zonas-jugables.md).

**Estado**: borrador del PM, pendiente de aprobación del dueño. Ninguna tarea empieza antes de ese sí.

**Tests**: obligatorias (principio IV). Se escriben antes que el código que prueban y deben fallar antes de implementar. Las pruebas de las zonas 1 a 5 y la de arquitectura deben seguir en verde en cada tarea. Hoy: 1.021 pruebas, 1.020 pasan y 1 pendiente (T060 de `tests/application/resume.test.js`, que cierra esta feature en T007).

**Regla de modelos (D57)**: todo el código, también los cambios pequeños, lo hace Sonnet (`frontend`, `backend`, `qa`). Opus (`pm`, `arquitecto`, `seguridad`) planea, redacta documentos y revisa. Aunque el plan pone `events.js`, `ports.js` y `main.js` a cargo del arquitecto, aquí los programa Sonnet y el arquitecto revisa el cambio. La voz la graba la sesión principal con Magnific, solo tras el sí del dueño al costo exacto.

**Trabajo en curso fuera de estas tareas**: otro subagente está ajustando ahora los valores de los drones de spam en las cinco zonas y en la maqueta (D146). No se repite aquí. Las tareas que tocan `src/content/world-1/layout.js` o los drones (T019 y T024) empiezan cuando ese ajuste esté cerrado, y parten de sus valores.

## Formato: `[ID] [P?] [Historia] (dueño) Descripción`

- **[P]**: se puede hacer en paralelo con otras tareas [P] de su fase (archivos distintos, sin dependencia entre ellas).
- **[Historia]**: historia de la spec 010 (`[US1]` aparición, `[US2]` pelea, `[US3]` revisión, `[US4]` corregir o seguir, `[US5]` cerrar el mundo, `[US6]` servidor, modo guía o sin IA, `[US7]` recargar a mitad, `[US8]` Impulso).
- **(dueño)**: `frontend`, `backend` o `qa` (Sonnet); `pm`, `arquitecto` o `seguridad` (Opus, solo redactan o revisan); `sesión principal` (Magnific y publicación); `dueño del proyecto` (aprobaciones).
- Cada tarea nombra los archivos que toca. Nadie edita archivos fuera de su reparto ([plan.md](plan.md), "Reparto entre subagentes"). Dos subagentes nunca editan el mismo archivo a la vez.

---

## Fase 0: Contenido y aprobaciones

**Propósito**: todo el texto nuevo redactado desde la factoría y aprobado antes de programar las pantallas y antes de pensar en grabar.

- [x] T001 (pm) Redactar `specs/010-jefe-mundo-1/contenido.md`: las 7 frases nuevas del Generalista en borrador (`dormant`, `again`, `reviewing`, `noWarnings`, `markets`, `reviewAgain`, `forged`, plan "Frases a grabar"); las 15 frases ya aprobadas de la maqueta (D144) como referencia, sin cambios; la lista fija de mercados y plataformas (P-6); el aviso fijo de meta propia rota sobre `timeAndGoalCoherence` (US3, escenario 3); los textos que no se graban (pieza por revisar o faltante con su zona, errores de la IA con "Reintentar", "Modo guía" y "Seguir sin IA", espera con "Cancelar", paso de mercados y plataformas, "sin revisión de la IA", resumen de solo lectura, "Volver con el Generalista", portal en construcción). Todo tomado de F01 (validadores del nicho, `factoria-aiif/`) y revisado contra la regla anti-garantías de F11 y el filtro de D66: sin cifras, porcentajes ni promesas.
- [x] T002 (dueño del proyecto, D150) Aprobar `contenido.md`, sobre todo las 7 frases nuevas del Generalista y la lista fija. Depende de T001. **Bloquea T019 y T034.**

**Checkpoint**: contenido aprobado. Las Fases 1 y 2 pueden empezar sin esperar a T002 (no usan textos nuevos).

---

## Fase 1: Base común [US1] [US2] [US4] [US5] [US7]

**Propósito**: contrato, dominio, sesión y el caso de uso del encuentro (`boss-flow.js`), con pruebas primero. **⚠️ Bloquea a las Fases 3 y 4.**

- [x] T003 (arquitecto) Escribir `specs/010-jefe-mundo-1/contracts/jefe.md`: pasos de `stateOf(worldId)` (`hidden`, `missing`, `needsReview`, `intro`, `fight`, `review`, `markets`, `summary`, `closed`) y cómo se deducen del estado guardado; eventos del mundo 3D (`bossHit`, `bossDefeated` con `skipped` siempre falso, `bossPresented`); llamadas directas (`requestReview` con `signal`, `guideReviewPrompt`, `readGuideReview`, `continueWithoutAi`, `keepWarning`, `fixWarning`, `confirmMarkets`, `approveSummary`, `summaryOf`); órdenes (`showBoss`, `denyBoss`, `worldClosed`, `say`, y la oferta "Volver con el Generalista" desde `zone-flow.js`); `ReviewRequest` y `ReviewResult.solid` por pieza; guardado (`world3d.boss`, `world3d.skills`, `World.solid`, lectura tolerante). Revisarlo contra `events.js`, `ports.js`, `game-session.js`, `zone-flow.js` y `world.js` actuales y anotar ajustes antes de T008.
- [x] T004 [P] (qa) Pruebas primero en `tests/application/events-3d.test.js` y `tests/application/session-3d.test.js`: `bossHit` y `bossPresented` existen; los eventos y órdenes del jefe están en la lista del mundo 3D; la sesión guarda y lee `world3d.boss { hits, presented }` y `world3d.skills`; una partida vieja sin esos datos se abre con valores vacíos y la pelea pendiente; los campos sobreviven a `toSavedGame`; `SAVED_GAME_VERSION` no cambia.
- [x] T005 [P] (qa) Pruebas primero en `tests/domain/world.test.js`: `setReview` guarda `solid` por pieza (`{ pieceId, explanation }[]`) y sigue descartando avisos inválidos (003/FR-015); `skipReview` deja `solid` vacío; `toData`/`fromData` con y sin `solid`; `onPieceChanged` tras cerrar vuelve a "pendiente de revisión" sin tocar `bossFight` (P-4).
- [x] T006 [P] (qa) Pruebas primero en `tests/application/boss-flow.test.js` (nuevo), con un adaptador de IA simulado y una sesión en memoria: inventario idéntico antes y después de pelea, revisión, avisos y mercados (SC-001); sin pelea con pieza faltante o por revisar y `denyBoss` con la pieza y la zona correctas (SC-004); cerrar aceptando todos los avisos (SC-003); doble toque en "Aprobar" cierra una sola vez (SC-002); salir sin aprobar deja el mundo abierto y `stateOf` devuelve `summary` (FR-024); pelea ganada no se repite, tampoco tras corregir ni en "pendiente de revisión"; golpes guardados en cada `bossHit` (FR-040); 10 chispas una sola vez (`boss-w1-reward`, FR-031); revisión con servidor, con modo guía y sin IA; aviso de IA no aceptado → modo guía; meta propia rota → aviso fijo aunque la IA no lo diga; `fixWarning` devuelve la zona y no cambia nada; `confirmMarkets` exige de 1 a 3 por grupo de 2 a 40 caracteres y descarta promesas; al cerrar se guarda `world3d.skills` con `impulse` y no se quita nunca (D91); `zone-flow.js` ofrece "Volver con el Generalista" al aprobar tras "Corregir" si no quedan piezas por revisar (P-1).
- [x] T007 [P] [US7] (qa) Cerrar la prueba pendiente **T060** en `tests/application/resume.test.js`: el `test.todo` pasa a una prueba real que acepta un aviso y cierra el mundo y comprueba que ambos guardan la partida (FR-039). Ampliar con la recarga en cada paso de la tabla "Guardado" del plan: pelea a medias (golpes conservados, sin repetir la presentación), pelea ganada sin revisión (se pide de nuevo), revisión recibida (la misma, sin llamar a la IA), mercados confirmados (resumen), mundo cerrado (luz completa, cápsula, portal, Impulso; SC-008, SC-009).
- [x] T008 (backend) Implementar T004 en `src/application/events.js` y `src/application/game-session.js` (`readWorld3dState` con `boss` y `skills`), y `ReviewResult.solid` por pieza en `src/application/ports.js`. Depende de T003. El arquitecto revisa el cambio de `events.js` y `ports.js`.
- [x] T009 (backend) Implementar T005 en `src/domain/world.js` (`solid` en `setReview`, `skipReview`, `toData`, `fromData`). Depende de T003.
- [x] T010 (backend) Crear `src/application/boss-flow.js` hasta poner T006 y T007 en verde: `stateOf`, golpes, pelea ganada con sus chispas, revisión (IA, guía, sin IA), avisos, mercados y plataformas, resumen, cierre y guardado en cada momento de la lista del plan. Recibe por inyección la sesión, el puerto de IA y el contenido (aviso fijo de meta rota, lista fija); no importa presentación ni adaptadores. Cambio pequeño en `src/application/zone-flow.js` para la oferta "Volver con el Generalista". Depende de T008 y T009. Hasta la Fase 2 usa la IA de demostración.
- [x] T011 [P] (qa) Ampliar `tests/architecture.test.js`: `presentation/world3d/boss-math.js` e `impulse-math.js` no importan `application/`, `domain/` ni three.js; `boss-encounter.js` no importa `application/` ni `domain/` (habla por callbacks); `application/boss-flow.js` no importa `presentation/` ni `adapters/`; solo `main.js` conecta.
- [x] T012 (arquitecto) Revisión de la Fase 1: capas, contrato y que ninguna llamada de `boss-flow.js` aprueba, cambia ni descarta una pieza (principio I). Depende de T010 y T011.

**Checkpoint**: el encuentro funciona entero en pruebas con la IA de demostración y una recarga en cualquier paso lo retoma. T060 en verde.

---

## Fase 2: IA de la revisión [US3] [US6]

**Propósito**: la operación `reviewWorld` real en el servidor, el modo guía y la demostración. Puede ir en paralelo con la Fase 1 desde T003 (archivos distintos).

- [x] T013 [P] [US3] (qa) Pruebas primero en `tests/adapters/review-ai.test.js` (nuevo): `buildReviewPrompt` lleva las cinco piezas como dato (`asData`), los ids de los criterios y `deduce`, y nada más del jugador (FR-038); `validateReview` acepta la forma con `solid` por pieza y descarta `pieceIds` de otro mundo, `criterionId` fuera de `WORLD_1_CRITERIA`, explicaciones de más de 280 caracteres, textos con cifras, porcentajes o promesas (FR-014, D66) y mercados o plataformas fuera de 1 a 3 elementos de 2 a 40 caracteres; `guide.js` arma la pregunta de tipo `review` y lee la respuesta pegada con el mismo validador; la IA de demostración devuelve la forma nueva con un aviso; `prompt-adapter.js` usa `run('reviewWorld')` y ya no devuelve `failed`.
- [x] T014 [P] [US6] (qa) Ampliar `tests/functions/ia.test.js`: `reviewWorld` admitida con su forma (cinco piezas, límites de tamaño, sin instrucción del navegador); la instrucción y la descripción de los criterios las pone el servidor por `worldId`; forma inválida rechazada; solo viajan las piezas; los topes de 008/FR-008 se aplican igual.
- [x] T015 [US3] [US6] (backend) Implementar T013 en `src/adapters/ai/prompts.js`, `validate.js`, `operations.js`, `prompt-adapter.js`, `guide.js` y `demo-ai-adapter.js`. Cambiar `solid` y la demostración en la misma tarea para no dejar pruebas en rojo (riesgo del plan). Depende de T008.
- [x] T016 [US6] (backend) Implementar T014 en `functions/_lib/shape.js`, `functions/_lib/trusted.js`, `functions/_lib/ia-core.js` (`PACK.reviewWorld`) y la instrucción de la revisión en `src/content/ai-instructions.js` (archivo de contenido que en esta fase solo toca backend). Depende de T015.
- [x] T017 (seguridad) Revisión de la operación `reviewWorld`: lo que viaja al servidor (solo piezas, FR-038), instrucción y criterios puestos por el servidor, forma admitida, validador y filtros de cifras y promesas, modo guía (respuesta pegada como dato). Depende de T016. **Bloquea publicar.**

**Checkpoint**: `boss-flow.js` revisa con el servidor (simulado en pruebas), con el modo guía y sin IA.

---

## Fase 3: Vista del encuentro [US1] [US2] [US3] [US4] [US5] [US8]

**Propósito**: convertir la maqueta en una vista real que habla con la aplicación solo por callbacks, más las pantallas nuevas. Depende de T003 (contrato); el contenido espera a T002.

- [ ] T018 [P] (qa) Pruebas primero en `tests/engine/`: `impulse-math.test.js` (nuevo, desde lo de `dash-physics`: una vez por salto, bloqueado sin habilidad, con el mundo abierto "Saltar" en el aire no hace nada); `boss-math.test.js` (empieza con golpes guardados; ya no exporta Impulso, `exampleReview` ni `pendingWarnings`; función pura del ritmo del parpadeo con tope de 3 destellos por segundo y modo "menos movimiento", FR-042); `zones-content.test.js` (lista fija de mercados y plataformas, textos nuevos sin promesas ni cifras); `layout.test.js` (isla de Impulso fuera de todo camino obligatorio del Mundo 1, D91; cápsula del influencer en el lado este; drones de la pelea dentro de la sala sin tapar el reactor, los puentes ni el punto de aparición); `pix-voice.test.js` (todas las claves `boss.*` tienen texto y ninguno contiene una promesa).
- [ ] T019 (frontend) Contenido desde `contenido.md`: bloque `boss` de `src/content/es.js` sin "maqueta" y con los textos nuevos; `WORLD_1_MARKETS` y `WORLD_1_PLATFORMS` en `src/content/world-1/zones.js` (P-6); en `src/content/world-1/layout.js`, `impulseLedge` (isla de prueba), la cápsula del influencer (P-5), el punto de aparición del jefe y los valores de los drones de la pelea (cantidad y velocidad mayores que los de la sala normal, D146); claves `boss.*` en `src/content/world-1/pix-lines.js`. Depende de T002 y del cierre del ajuste de drones en curso (mismo archivo `layout.js`).
- [ ] T020 [US8] (frontend) Crear `src/presentation/world3d/impulse-math.js` (`tickImpulse` y constantes, movidos desde `boss-math.js`) y dejar `boss-math.js` solo con la pelea pura: golpes iniciales, sin `exampleReview` ni `pendingWarnings`, con la función del ritmo del parpadeo. Depende de T018.
- [ ] T021 [P] [US1] (frontend) `src/presentation/world3d/boss-figure.js`: estado "apagado" (gris, sin parpadeo) cuando hay piezas por revisar o faltantes; tope de 3 destellos por segundo y `prefers-reduced-motion` usando la función de T020. Depende de T020.
- [ ] T022 [US1] [US2] [US7] (frontend) Crear `src/presentation/world3d/boss-encounter.js` desde `boss-mockup.js`: lee el paso con `stateOf`; presentación la primera vez con "Saltar" (D62) y solo `again` después; espera a que termine el anuncio de la zona 5; Generalista apagado con el texto de la pieza y la zona; pelea de `boss-math.js` con los golpes guardados; emite `bossHit`, `bossDefeated` y `bossPresented` por callbacks; fallo con `registerFailure('enemy')` y reaparición en 1,2 s (D48, sin ayuda, D142); pausa al abrir la pausa o salir por un puente, con el daño conservado; visitantes que se apartan y vuelven al cerrar el mundo (D147); 10 chispas que caen y vuelan al marcador durante la disolución (P-9). Sin `demoTag` ni atajos de depuración. Depende de T012, T019 y T020.
- [ ] T023 [US2] (frontend) **Drones de spam en la pelea real** (D146, D147, P-7 cambiado), en `src/presentation/world3d/boss-encounter.js` y, si hace falta, `src/presentation/world3d/enemies.js`: durante la pelea los drones de la sala se quedan, con la cantidad y la velocidad de la pelea de `layout.js` (T019); tocarlos de lado o desde abajo es un fallo normal (D49, D48) y no quita golpes al jefe; no se pisan con el jefe ni lo tapan; al vencer al jefe la sala vuelve a sus valores normales; al recargar a mitad de pelea vuelven con los valores de la pelea. No cambia los valores de las zonas (los ajusta otro subagente). Medir que la pelea sigue a 30 cuadros por segundo con ellos (SC-012) y, si no, bajar primero fragmentos y ondas (plan, riesgos). Depende de T022 (mismo archivo).
- [ ] T024 [P] [US3] [US4] [US5] [US6] (frontend) `src/presentation/screens/boss-screens.js`: revisión con avisos reales (un aviso que nombra dos piezas sale en las dos tarjetas y se decide una vez); "Corregir" y "Seguir así"; espera de la IA con el dato de PIX y "Cancelar"; fallos con "Reintentar", "Modo guía" y "Seguir sin IA"; pantalla del modo guía de la revisión; paso nuevo de mercados y plataformas (chips marcados por la IA o de la lista fija, "Escribir otro", de 1 a 3 por grupo, "Confirmar"); resumen real (D143) con "sin revisión de la IA" si toca; modo solo lectura sin "Aprobar"; "Aprobar" se desactiva al primer toque. Todo el texto de la IA y del jugador con `textContent`; botones de 48 px o más (SC-010). Depende de T003 y T019.
- [ ] T025 [P] [US5] (frontend) `src/presentation/screens/influencer-card.js`: botón "Resumen del Mundo 1" visible solo con el mundo cerrado, que abre el resumen de solo lectura con `summaryOf` (P-3). Depende de T024.
- [ ] T026 [US5] [US8] (frontend) Cierre en la sala, en `boss-encounter.js`: con `worldClosed`, el Generalista se forja y se disuelve; momento de luz completa (`lightMoment.start('full')`, D126); cápsula del este encendida con la silueta de luz dentro (P-5); portal encendido también al recargar, con `boss.pix.portal` la primera vez y `portalAgain` después (D136); tarjeta "¡Nueva habilidad: Impulso!"; isla de prueba visible solo con la habilidad y sus 3 chispas guardadas como recogidas. Depende de T023.

**Checkpoint**: la vista y las pantallas pasan sus pruebas puras; la maqueta `?jefe=1` sigue funcionando hasta la Fase 5.

---

## Fase 4: Integración y revisiones

**Propósito**: conectar todo en el juego real, revisarlo y dejarlo listo para verlo en el teléfono (con frases escritas, antes de la voz).

- [ ] T027 (frontend) Integración en `src/main.js` y `src/presentation/world3d/zone-view.js` (una sola tarea, ningún otro subagente toca estos archivos a la vez): `main.js` crea `boss-flow` con la IA elegida y el guardado y lo pasa a la vista; `zone-view.js` monta `boss-encounter` en la sala y le pasa lo que necesita, monta Impulso en todo el mundo cuando `world3d.skills` incluye `impulse`, hace el viaje de luz de 1 s de "Corregir" a la entrada de la zona y el de "Volver con el Generalista" (P-1), y deja `seedBossDemo` solo para la maqueta. Corregir lo que fallen T006 y T007 pidiéndolo a backend si es de `application/`. Depende de T010, T015, T016, T025 y T026.
- [ ] T028 (qa) Correr todas las pruebas (`node --test`) y la de arquitectura; anotar el número real de pruebas; confirmar que ya no queda ningún `test.todo` (T060 cerrada). Depende de T027.
- [ ] T029 [US1-US8] (qa) **Revisión en tamaño teléfono** (navegador de pruebas en 390 × 844): encuentro completo con la IA de demostración, con el servidor, con el modo guía y sin IA; drones en la pelea; corregir un aviso y volver; recarga en cada paso de la tabla "Guardado"; cierre, cápsula, portal e Impulso con la isla; tarjeta "Tu influencer" con el resumen de solo lectura; ninguna tarjeta desborda y los botones miden 48 px o más (SC-010); 30 cuadros por segundo en la pelea (SC-012); tiempo del encuentro sin corregir menor de 6 minutos (SC-005); parpadeo con "menos movimiento". Sin voz todavía: las frases salen escritas. Depende de T028.
- [ ] T030 (seguridad) **Revisión del texto de la IA en pantalla y de lo guardado**: avisos, explicaciones de lo sólido, mercados y plataformas, y respuesta pegada del modo guía se muestran siempre como texto (`textContent`, nunca HTML); `World.solid` y los avisos guardados se leen como dato al recargar; ningún texto fijo nuevo con cifras ni promesas; nada del jugador sale del dispositivo fuera del canal de IA. Depende de T027. **Bloquea publicar.**
- [ ] T031 (arquitecto) **Revisión de la integración**: capas, contrato `jefe.md`, `main.js` y `zone-view.js` (que solo monte y pase lo necesario, sin crecer con lógica del encuentro); ninguna llamada aprueba, cambia ni descarta una pieza; no queda código sombra ni de la maqueta en el camino real. Depende de T027.
- [ ] T032 (pm) Revisar los textos finales del código (`es.js`, `pix-lines.js`, `zones.js`) contra `contenido.md`, F01 y F11, y que el contenido salga de la factoría. Depende de T027.
- [ ] T033 (dueño del proyecto) Probar el encuentro en su teléfono con la versión publicada en canonia.pages.dev (publicación con su sí, la hace la sesión principal). Depende de T029, T030 y T031.

**Checkpoint**: el jefe se juega entero en el juego real, con frases escritas.

---

## Fase 5: Voz y cierre

- [ ] T034 (sesión principal) **Bloqueada hasta el sí del dueño.** Consultar en Magnific el precio exacto de grabar las 22 frases (12 del Generalista con la voz de Álvaro Bermúdez, D140, y 10 de PIX con la voz de Norah, D60) y pedir el sí del dueño al costo. Estimado: unos 570 créditos (22 × unos 26) más unos 100 de margen de regrabación, **de 570 a 670 créditos**. Sin el sí, las frases se quedan escritas. Depende de T002.
- [ ] T035 [P] (frontend) Ampliar `scripts/pack-audio.js` a la carpeta nueva `assets/audio/generalist/` y comprobar que `boss-encounter.js` reproduce cada frase por su clave (`boss.generalist.*` y `boss.pix.*`) y cae a texto si falta el audio. Puede hacerse antes de grabar.
- [ ] T036 (sesión principal) Grabar las frases aprobadas, comprimir con `scripts/shrink-audio.py` (64 kbps) y empaquetar con `scripts/pack-audio.js` en `assets/audio/pix/boss.pix.*.mp3` y `assets/audio/generalist/boss.generalist.*.mp3`. Depende del sí de T034 y de T035.
- [ ] T037 (frontend) **Solo con el sí del dueño** (plan, punto a confirmar 4): retirar la maqueta `?jefe=1` (`src/presentation/world3d/boss-mockup.js` y su entrada) o dejarla como demostración sin guardar, según elija; borrar `assets/models/generalista.glb` (primer intento, sin uso) y volver a empaquetar con `scripts/pack-models.js`. Avisar a qa para retirar o adaptar las pruebas de la maqueta sin bajar la cobertura de lo vivo.
- [ ] T038 (qa) Revisión final en tamaño teléfono con voz (que ninguna frase se corte ni se pise con PIX) y nueva corrida de `node --test`. Depende de T036 y T037.
- [ ] T039 (pm) Actualizar `ESTADO.md` (solo el presente arriba, lo hecho a `docs/historial/`, bitácora), la especificación (sección 14 si hay decisiones nuevas) y marcar en la spec los criterios cumplidos, sin marcar los que piden personas reales (SC-011).

---

## Dependencias y orden

- **Fase 0**: T001 → T002. T002 bloquea T019 (contenido en el código) y T034 (voz).
- **Fase 1**: T003 primero. T004, T005, T006, T007 y T011 en paralelo (solo `tests/`). T004 → T008; T005 → T009; T008 y T009 → T010; T006 y T007 en verde con T010. T012 al final.
- **Fase 2**: en paralelo con la Fase 1 tras T003. T013 y T014 en paralelo; T008 y T013 → T015 → T016 → T017.
- **Fase 3**: T018 primero (pruebas). T019 espera a T002 y al cierre del ajuste de drones en curso. T020 → T021. T012, T019 y T020 → T022 → T023 → T026 (mismo archivo `boss-encounter.js`, en serie). T024 en paralelo con T022; T024 → T025.
- **Fase 4**: T027 después de las Fases 1 a 3. T027 → T028 → T029. T030, T031 y T032 en paralelo tras T027. T029, T030 y T031 → T033.
- **Fase 5**: T034 puede pedirse en cuanto esté T002, pero no se graba nada sin el sí. T035 en cualquier momento tras T022. T034 (sí) y T035 → T036. T037 solo con su sí. T036 y T037 → T038 → T039.
- En cada fase: pruebas (qa) antes que código (backend, frontend); aplicación antes que vista.

## Estrategia

1. **Contenido** (Fase 0) en paralelo con la **base y la IA** (Fases 1 y 2): al terminar, todo el encuentro funciona en pruebas.
2. **Vista** (Fase 3), con los drones en la pelea.
3. **Integración** (Fase 4): aquí el dueño ya puede jugar el jefe completo en su teléfono, con frases escritas.
4. **Voz y cierre** (Fase 5), solo con el sí al costo.

## Notas

- Total: **39 tareas en 6 fases** (Fase 0: 2; Fase 1: 10; Fase 2: 5; Fase 3: 9; Fase 4: 7; Fase 5: 6).
- Necesitan el sí del dueño: aprobar estas tareas; T002 (contenido y frases nuevas); T033 (publicar para probar en su teléfono); T034 y T036 (grabar la voz, de 570 a 670 créditos); T037 (retirar la maqueta y borrar `generalista.glb`).
- Todo commit, subida, unión a `main` y publicación requiere el sí explícito del dueño.
- Lo que una tarea descubra que no está en la especificación se reporta al PM; no se construye.
- Los criterios que piden personas o teléfonos reales no se marcan como cumplidos con pruebas automáticas.
