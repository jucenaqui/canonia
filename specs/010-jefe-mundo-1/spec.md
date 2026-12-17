# Feature Specification: Jefe del Mundo 1 — el Generalista

**Feature Branch**: `010-jefe-mundo-1`

**Created**: 2026-12-16

**Status**: Aprobada por el dueño el 2026-12-16 (D145). Plan técnico aprobado (D147). Las cinco preguntas están respondidas (D133 a D137, ver el final). Las marcas que quedaban se fijaron con el plan (recomendaciones P-1 a P-9 del [plan](plan.md), D147; P-7 cambiado por D146):
- ~~número de chispas del premio~~ decidido: 10 (D139); aparecen al vencerlo y vuelan al marcador durante la disolución (P-9, D147).
- **[Decidido, D147]** viaje como luz al tocar "Corregir" y botón "Volver con el Generalista" (historia 4, FR-020; P-1).
- **[Decidido, D147]** recarga a mitad de pelea: pelea reiniciada con el daño conservado, y daño guardado (historia 7, FR-040; entidad Pelea; P-2).
- **[Decidido, D147]** botón "Resumen del Mundo 1" en la tarjeta "Tu influencer" (historia 5, escenario 5; P-3).
- **[Decidido, D147]** luz completa que vuelve a la silueta normal si se cambia una pieza tras cerrar (historia 5, escenario 6; P-4).
- **[Decidido, D147]** cápsula concreta: la más cercana al portal (lado este), con la silueta de luz dentro (FR-029; P-5).
- **[Decidido, D147]** lista fija de mercados y plataformas sin IA (FR-016, casos borde; P-6).
- **[Decidido, D146 y D147]** los visitantes se apartan durante la pelea; los drones de spam se quedan, más numerosos y más rápidos (casos borde; P-7 cambiado).
- **[Decidido, D147]** detalles de la pelea los de la maqueta probada (D138): sin plataformas de luz, fragmentos con marca en el suelo, anillos y cámara normal (historia 2; P-8).

Según `ESTADO.md`, antes de programar se aprueba una maqueta jugable de la pelea.

**Numeración**: es la feature 3 del mapa aprobado (jefe de mundo, `specs/003-jefe-mundo-validacion`) aplicada al Mundo 1 en el mundo 3D (`specs/006-motor-3d`, `specs/007-mundo-1-zonas`). Va en especificación propia por D70. Es la décima especificación escrita, por eso su carpeta es `010`.

**Enmienda**: al aprobarse, esta especificación reemplaza la **forma** del jefe de la spec 003 (pelea en el motor 2D retirado y pantallas de revisión y resumen pensadas para 2D) por un encuentro en la sala 3D de PIX Central. Las **reglas** de la spec 003 siguen vigentes y se citan aquí (acceso, pelea que no se repite, revisión que solo señala, avisar y dejar decidir, cierre con aprobación explícita del resumen, errores con personaje). De la spec 004 siguen vigentes FR-034 a FR-038 (el Generalista, criterios del validador de nicho, mercados y plataformas, contenido del resumen, textos basados en F01) y FR-041 (cápsula encendida al cerrar el mundo). Completa 006/FR-022 y 007/FR-056.

**Input**: D29 (pelea corta y después revisión; el jefe avisa y el jugador decide; solo bloquea si falta una pieza o hay piezas por revisar; la recompensa es el resumen), D30 y D44 (el Generalista, holograma inestable de todos los temas mezclados, un influencer "sin forjar"), D48 (chispas), D64 (el portal de la sala lleva al Mundo 2 al terminar el Mundo 1), D70 (spec propia tras la 007), D88 y D126 (silueta de luz, luz completa al cerrar el mundo, momento de luz nueva), D91 (una habilidad de movimiento por jefe; en el Mundo 1, "Impulso"), D92 (un nivel por zona; el jefe no suma nivel), D97 a D109 y D130 (servidor en Cloudflare con OpenRouter y modo guía de respaldo), D110 y D127 (tarjeta "Tu influencer"), D133 a D137 (respuestas del dueño a esta spec: modelo 3D, forma de ganar, control de Impulso, portal y voces). Diseño de referencia: `docs/diseno/evolucion-avatar.md` (secciones de rasgos y habilidades) y `docs/diseno/mundo-1-zonas.md` (mercados y plataformas). Criterios: fase F01 de la factoría (`factoria-aiif/.../01_F01_FUNDAMENTOS_ESTRATEGICOS/`, validadores) y 004/FR-035.

## Qué existe hoy en el código (comprobado el 2026-12-16)

- **Lugar**: la "plaza" del código es la sala circular de PIX Central (`src/content/world-1/layout.js`, `plaza`, radio 9,3 m, reactor holográfico de 4,4 m en el centro, cuatro cápsulas, cuatro jardineras, dos portales a los lados este y oeste, cinco visitantes que pasean y un dron de spam). El jugador empieza ahí y el último puente (`to: 'plaza'`, `opensAfter: 'goal90Days'`) baja de la zona 5 a la sala por el sur. No hay arena aparte.
- **Anuncio**: al aprobar la zona 5 por primera vez, la aplicación emite `announceBoss` (`src/application/zone-flow.js`) y PIX dice `world.bossAnnounce` ("…el jefe de este mundo viene en camino"). No aparece ningún jefe.
- **Reglas del jefe ya escritas en el dominio** (`src/domain/world.js`, `src/domain/observation.js`): acceso (`canFaceBoss`), pelea ganada o saltada que no se repite (`recordBossFight`), revisión que descarta observaciones inválidas, aceptar o resolver una observación, revisión saltada sin IA, datos deducidos y su confirmación, cierre una sola vez y vuelta a "pendiente de revisión" si cambia una pieza. Criterios del Mundo 1 en `WORLD_1_CRITERIA` (`src/content/world-1/zones.js`). Eventos `bossReached`, `bossDefeated`, `startBossFight`, `denyBoss` y `showBoss` ya existen en `src/application/events.js`.
- **IA**: el puerto ya tiene `reviewWorld` y el tipo `ReviewRequest`/`ReviewResult` (`src/application/ports.js`); solo lo cumple el adaptador de demostración. El servidor de Cloudflare **no** tiene la operación de revisión (`src/adapters/ai/operations.js`), y el modo guía tampoco (`src/adapters/ai/guide.js`, "llega con T088").
- **Avatar y tarjeta**: la silueta ya tiene el estado de luz completa cuando el mundo está cerrado (`hero-light-math.js`, `full`), y la tarjeta "Tu influencer" ya tiene la frase `pixClosed` ("¡Brillas entero! Mundo 1 completo: el portal al Mundo 2 ya está encendido.") sin usar.
- **Pendiente**: la prueba `test.todo` de `tests/application/resume.test.js` ("aceptar una observación y cerrar un mundo guardan la partida (T060)") se cierra con esta feature.
- **No existen**: el Generalista en 3D, la pelea, la pantalla de revisión en 3D, el resumen del mundo, la habilidad "Impulso", el portal encendido ni la cápsula del influencer encendida.

## Qué se reutiliza y qué es nuevo

| Se reutiliza (ya publicado) | Es nuevo en esta feature |
|---|---|
| La sala de PIX Central, sus barandas, el reactor, las cápsulas y los portales (006, D56, D58) | El Generalista en 3D y su pelea corta en la sala |
| Las reglas de dominio del jefe y del cierre (`World`, `Observation`) y sus pruebas | La revisión en pantalla: lo sólido, los avisos con "Corregir" y "Seguir así", y la confirmación de mercados y plataformas |
| Reglas de fallo, reaparición, chispas (D48), dron (D49) (006/FR-023 a FR-031; sin ayuda en la pelea, D142) | El resumen del Mundo 1 y su aprobación explícita |
| Flujo de zona para cambiar una pieza y "por revisar" (006/FR-014 a FR-018, 007) | La operación de revisión en el servidor, en el modo guía y en el respaldo sin IA |
| PIX con la voz de Norah, voz del dispositivo para el texto de la IA (D60, D61, D66) | Las frases fijas del Generalista y de PIX del encuentro, grabadas: PIX con Norah y el Generalista con una voz propia nueva (D137) |
| Flujo de modelos 3D con Magnific y validación contra el diseño (D46, D82) | El modelo 3D nuevo del Generalista (D133) |
| Silueta de luz, momento de luz nueva y tarjeta "Tu influencer" (D126, D127) | La luz completa con su celebración, la cápsula del influencer encendida, el portal encendido y la habilidad "Impulso" |
| Puerto de IA (`reviewWorld`), aviso de IA (D126), servidor y panel de ajustes de IA (008) | El estado de "Brillas entero" en la tarjeta y el acceso al resumen después del cierre |
| Guardado automático en el navegador (D39) | Guardar cada paso del encuentro para retomarlo al volver |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - El Generalista aparece en la sala (Priority: P1)

Con las cinco piezas aprobadas y ninguna por revisar, el jugador baja por el puente de la zona 5 a la sala de PIX Central. La sala cambia: los visitantes se apartan, la luz baja y sobre el reactor aparece el Generalista, un holograma que parpadea y cambia de forma con trozos de todos los temas mezclados. Dice una frase corta ("quiero hablarle a todo el mundo") con su propia voz grabada y PIX, con la voz de Norah, explica en una frase qué hay que hacer (D137).

**Why this priority**: sin el encuentro, el Mundo 1 no se puede cerrar; es lo único que falta del Mundo 1 jugable.

**Independent Test**: con una partida guardada con las cinco piezas aprobadas, entrar a la sala y comprobar que aparece el jefe; con una pieza por revisar, comprobar que no empieza la pelea y que se dice cuál revisar.

**Acceptance Scenarios**:

1. **Given** las cinco piezas aprobadas y ninguna por revisar, **When** el jugador entra a la sala, **Then** aparece el Generalista y empieza su presentación (con "Saltar", como en D62).
2. **Given** una pieza por revisar, **When** el jugador entra a la sala, **Then** el Generalista aparece apagado y PIX nombra la pieza y la zona a revisar; la pelea no empieza (003/FR-003).
3. **Given** que falta una pieza (caso raro, por ejemplo una partida antigua), **When** el jugador entra a la sala, **Then** PIX dice cuál falta y cómo llegar a su zona (003/FR-002).
4. **Given** que el jugador sale de la sala por un puente antes de empezar, **When** vuelve, **Then** el encuentro sigue disponible sin repetir la presentación completa.

---

### User Story 2 - La pelea corta (Priority: P2)

**[Decidido, D134]** Se le gana saltándole encima tres veces cuando su centro brilla, esquivando lo que suelta. La pelea dura de 1 a 2 minutos. **[Decidido, D147, P-8: se quedan los de la maqueta probada (D138); el jefe baja al suelo y no hay plataformas de luz]** los detalles, tal como se propusieron: el Generalista flota sobre el reactor y suelta "fragmentos de temas" (pequeñas formas de luz de distintos colores) que caen y se mueven por la sala con recorridos visibles; aparecen unas plataformas de luz alrededor del reactor; cuando se queda quieto un momento, se ilumina su "núcleo inestable" y el jugador puede subir por las plataformas y caerle encima; cada golpe le arranca un trozo y lo vuelve más estable. Tocar un fragmento de lado o desde abajo es un fallo como con el dron (D49).

**Why this priority**: es el clímax del mundo; no se salta (D142): el jugador siempre la termina, porque el daño hecho se conserva.

**Independent Test**: en la sala con el jefe activo, vencerlo con los mismos controles del juego en menos de 2 minutos; fallar varias veces y comprobar que reaparece con el daño conservado y sin ninguna opción de saltar (D142).

**Acceptance Scenarios**:

1. **Given** la pelea, **When** el jugador le cae encima tres veces con el centro brillando (D134), **Then** el jefe queda vencido y empieza la revisión.
2. **Given** la pelea, **When** el jugador falla, **Then** reaparece en la sala en menos de 2 segundos, pierde el porcentaje de chispas de D48 y el jefe conserva el daño ya hecho (003/FR-006).
3. **Given** tres fallos seguidos, **When** reaparece, **Then** sigue la pelea con el daño conservado; no se ofrece ayuda, modo fácil ni saltar (D142).
4. ~~Saltar la pelea~~ retirado por D142.
5. **Given** la pelea, **When** termina por cualquier camino, **Then** ninguna pieza cambió (003/FR-008).
6. **Given** el jefe ya vencido o saltado, **When** el jugador vuelve a la sala, **Then** no se repite la pelea (003/FR-009).

---

### User Story 3 - La revisión de las cinco piezas (Priority: P1)

Vencido, el Generalista deja de parpadear y "revisa" lo que el jugador forjó. En una tarjeta sobre la sala aparecen las cinco piezas, cada una con su marca: **sólida** (con una frase de por qué) o **con aviso** (con una o dos frases que nombran la pieza y dicen por qué conviene revisarla). Al final, el Generalista presenta los **mercados y plataformas** que dedujo de la audiencia, para que el jugador los confirme o los cambie.

**Why this priority**: es lo que convierte cinco decisiones sueltas en una base coherente (D29).

**Independent Test**: con piezas de prueba y respuestas de revisión simuladas, comprobar que cada criterio sale como sólido o aviso con explicación, que los avisos nombran piezas reales del Mundo 1 y que el inventario no cambió.

**Acceptance Scenarios**:

1. **Given** la revisión, **When** se evalúa, **Then** se usan los criterios de 004/FR-035 (`clarity`, `incomeFit`, `audienceFit`, `contentCapacity`, `differentiation`, `timeAndGoalCoherence`).
2. **Given** el nicho no encaja con el tiempo disponible, **When** termina la revisión, **Then** el aviso nombra ambas piezas y explica el desajuste (004, historia 4).
3. **Given** una meta propia aprobada sin pasar el detector (007, D72 y `goal90Days.ownBroken`), **When** llega la revisión, **Then** el Generalista la señala.
4. **Given** un aviso sobre una pieza inexistente o de otro mundo, **When** llega la respuesta, **Then** no se muestra (003/FR-015).
5. **Given** mercados y plataformas deducidos, **When** se presentan, **Then** el jugador los confirma tal cual o los cambia y aprueba de forma explícita (004/FR-036; 003/FR-014).
6. **Given** que la revisión no encuentra nada, **When** termina, **Then** el Generalista lo dice claro y se pasa a mercados y plataformas.

---

### User Story 4 - Corregir o seguir (Priority: P1)

Ante cada aviso, el jugador elige **"Corregir"** o **"Seguir así"**. "Seguir así" deja el aviso como aceptado. "Corregir" lo lleva a la zona de esa pieza para decidir de nuevo con el flujo normal; al volver a la sala, la revisión se repite sobre las piezas actuales, sin repetir la pelea. Fallar la revisión no existe: ningún aviso bloquea el cierre.

**Why this priority**: es el principio I de la constitución (el jugador decide). Un jefe que bloquea por opinión le quita el influencer al jugador.

**Independent Test**: con un aviso simulado, recorrer "Seguir así" y "Corregir"; comprobar que ambos permiten cerrar el mundo.

**Acceptance Scenarios**:

1. **Given** un aviso, **When** el jugador toca "Seguir así", **Then** queda aceptado y deja de impedir el cierre (003/FR-019, FR-020).
2. **Given** un aviso, **When** el jugador toca "Corregir", **Then** **[Decidido, D147]** viaja como luz (como en el momento de luz nueva) a la entrada de la zona de esa pieza, con el flujo normal de cambiar una pieza.
3. **Given** el jugador cambió una pieza y las que dependen de ella quedaron por revisar, **When** intenta volver al jefe, **Then** PIX le pide revisarlas primero (003, casos borde).
4. **Given** el jugador volvió a la sala tras corregir, **When** se reanuda, **Then** la revisión se repite sin pelea (003/FR-021).
5. **Given** todos los avisos aceptados o resueltos y mercados y plataformas confirmados, **When** continúa, **Then** pasa al resumen.

---

### User Story 5 - Cerrar el mundo y recibir el premio (Priority: P1)

El jugador ve el **resumen del Mundo 1**: las cinco piezas con su contenido exacto, la etiqueta pública del nicho, los mercados y plataformas confirmados y los avisos que aceptó. Lo aprueba con un botón explícito. Entonces llega el cierre: el Generalista se "forja" y se disuelve; el avatar recibe la **luz completa** (de gris a luz con contorno cian y violeta) con un momento de luz nueva más largo; se enciende la **cápsula de su influencer** en la sala; aparece la habilidad **Impulso** con una prueba corta; caen **chispas**; y se enciende el **portal** de la sala hacia el Mundo 2; mientras el Mundo 2 no exista, al tocarlo PIX dice que está en construcción (D136). En la pausa, la tarjeta "Tu influencer" pasa a "¡Brillas entero!".

**Why this priority**: es el momento en que la fase queda terminada y el jugador ve el resultado de todo el mundo.

**Independent Test**: con las piezas aprobadas y la pelea vencida, aprobar el resumen y comprobar el cierre una sola vez, la luz completa también al recargar, la cápsula, la habilidad guardada y la frase de la tarjeta.

**Acceptance Scenarios**:

1. **Given** el resumen, **When** el jugador lo aprueba, **Then** el mundo se cierra una sola vez aunque toque dos veces (003/FR-023, FR-024).
2. **Given** el resumen, **When** el jugador sale sin aprobar, **Then** el mundo sigue abierto y puede volver al resumen sin repetir pelea ni revisión (003/FR-025).
3. **Given** el mundo cerrado, **When** termina la celebración, **Then** el avatar tiene la luz completa, la cápsula del influencer está encendida y se ven igual al recargar la partida (D88, D126; 004/FR-041).
4. **Given** el mundo cerrado, **When** el jugador abre "Tu influencer", **Then** ve "Luz 5 de 5" y la frase de PIX de mundo cerrado (D127), que sigue siendo cierta porque el portal se enciende (D136).
5. **Given** el mundo cerrado, **When** el jugador quiere ver el resumen otra vez, **Then** **[Decidido, D147]** lo abre desde la tarjeta "Tu influencer" con un botón "Resumen del Mundo 1" (003/FR-026).
6. **Given** el mundo cerrado, **When** el jugador cambia después una pieza del Mundo 1, **Then** el mundo vuelve a "pendiente de revisión" sin repetir la pelea, la habilidad se conserva (D91) y **[Decidido, D147]** la luz completa vuelve a la silueta normal hasta repetir la revisión y aprobar el resumen (003/FR-028).
7. **Given** el mundo cerrado y el Mundo 2 sin construir, **When** el jugador toca el portal encendido, **Then** PIX dice que el Mundo 2 está en construcción y el jugador sigue en la sala (D136).

---

### User Story 6 - Revisión con el servidor, con el modo guía o sin IA (Priority: P1)

En canonia.pages.dev la revisión la escribe la IA del servidor (spec 008, D130). Si el servidor no responde, tarda o se acabó el límite, el juego ofrece reintentar o el modo guía (el jugador copia la pregunta en cualquier IA y pega la respuesta, D37, D38). Si tampoco quiere o puede, sigue al resumen sin revisión de la IA, y el resumen lo indica.

**Why this priority**: el jugador nunca debe quedar atascado por la IA (SC-008 de 003; constitución VI).

**Independent Test**: simular el servidor caído y cerrar el mundo con el modo guía; simular una respuesta inválida y comprobar que se descarta; cerrar el mundo sin IA y ver la marca "sin revisión de la IA".

**Acceptance Scenarios**:

1. **Given** el servidor disponible y el aviso de IA aceptado, **When** empieza la revisión, **Then** la pide al servidor y muestra mientras tanto un dato útil de PIX (006/FR-020).
2. **Given** la respuesta no cumple la forma esperada, **When** el juego la valida, **Then** la descarta sin mostrarla y ofrece reintentar (008/FR-005).
3. **Given** el servidor no responde o se acabó el límite, **When** pasa el tiempo máximo, **Then** un personaje lo explica en el tono del juego y ofrece reintentar o el modo guía (003/FR-030; 008/FR-006).
4. **Given** el jugador no puede usar ninguna IA, **When** elige seguir, **Then** pasa a los mercados y plataformas escritos por él (sin deducción) y al resumen marcado "sin revisión de la IA" (003/FR-031).
5. **Given** el jugador no aceptó el aviso de IA del servidor, **When** llega la revisión, **Then** se le ofrece el modo guía directamente.

---

### User Story 7 - Cerrar el juego a mitad del encuentro (Priority: P2)

El jugador cierra la app o cambia de app en mitad de la pelea, de la revisión o del resumen. Al volver, sigue cerca de donde estaba y sin perder nada de lo ya logrado.

**Why this priority**: el juego es para teléfono, y la app de Claude y el navegador del teléfono recargan la página al volver (D39).

**Independent Test**: recargar la página en cada paso y comprobar lo que se conserva.

**Acceptance Scenarios**:

1. **Given** la pelea a medias, **When** el jugador recarga, **Then** **[Decidido, D147]** vuelve a la sala con la pelea reiniciada pero con el daño ya hecho conservado.
2. **Given** la pelea vencida o saltada, **When** recarga, **Then** no se repite la pelea.
3. **Given** la revisión ya recibida, **When** recarga, **Then** ve la misma revisión con los avisos que ya aceptó, sin pedirla otra vez a la IA.
4. **Given** el resumen abierto sin aprobar, **When** recarga, **Then** el mundo sigue abierto y puede volver al resumen.
5. **Given** la revisión pedida pero sin respuesta al cerrar, **When** recarga, **Then** se pide de nuevo (no queda a medias).

---

### User Story 8 - Usar la habilidad Impulso (Priority: P3)

Tras cerrar el mundo, el jugador tiene "Impulso": una carrera corta en el aire (D91), que se activa tocando "Saltar" otra vez en el aire (D135). PIX lo enseña con una prueba corta en la sala (un hueco con chispas que solo se alcanza con Impulso). Desde entonces sirve en todos los mundos y abre atajos y rincones con chispas, nunca algo obligatorio.

**Why this priority**: es el premio que da ganas de seguir, pero el mundo se cierra sin él.

**Independent Test**: con el mundo cerrado, usar Impulso en el aire y alcanzar el rincón de prueba; con el mundo abierto, comprobar que no está disponible.

**Acceptance Scenarios**:

1. **Given** el mundo cerrado, **When** el jugador salta y activa Impulso en el aire, **Then** avanza una distancia corta en la dirección en que se mueve, una vez por salto.
2. **Given** cualquier zona del Mundo 1, **When** se recorre sin Impulso, **Then** todo lo obligatorio se puede hacer igual (D91).
3. **Given** el mundo cerrado y el jugador en el aire tras saltar, **When** toca "Saltar" otra vez, **Then** se activa Impulso; no se añade ningún botón nuevo a la pantalla (**[Decidido, D135]**). Con el mundo abierto, tocar "Saltar" en el aire no hace nada. Si más adelante llega el doble salto, este control se repensará (D135).

---

### Edge Cases

- El jugador baja a la sala justo cuando PIX está diciendo el anuncio del jefe: el anuncio termina antes de que empiece la presentación del Generalista.
- El dron de spam y los visitantes de la sala durante la pelea: **[Decidido, D146 y D147]** los visitantes se apartan a las cápsulas y vuelven al cerrar el mundo; los drones de spam se quedan en la pelea, más numerosos y más rápidos que en la sala normal.
- Las pantallas de anuncios de la sala (D94, D124) no deben tapar al jefe ni las plataformas de la pelea, ni mostrarse dentro de la tarjeta de revisión o del resumen.
- Caer de una plataforma de luz al suelo de la sala no es un fallo (es suelo); salir de la sala por la baranda no es posible.
- El jugador sale por un puente en mitad de la pelea: la pelea queda en pausa con el daño conservado y el jefe espera.
- La IA devuelve mercados o plataformas raros, vacíos o con promesas: se descartan (filtro de D66) y el jugador los escribe o elige de una lista fija **[Decidido, D147]**.
- La IA afirma datos externos ("este nicho crece un 40 %"): no se muestran (003/FR-016; 004/FR-021).
- La revisión se repite muchas veces tras correcciones: el juego responde igual y no castiga; el servidor aplica sus topes (008/FR-008) y, si se agotan, se ofrece el modo guía.
- El jugador acepta un aviso y luego cambia de opinión: puede corregir la pieza desde la Ficha cuando quiera; el mundo vuelve a "pendiente de revisión".
- El jugador abre la pausa durante la pelea: la pelea se detiene (006/FR-037).
- Partida guardada de antes de esta feature (mundo sin datos de jefe): se carga con la pelea pendiente, sin error.
- El portal se toca mientras el Mundo 2 no existe: PIX dice que está en construcción (D136; historia 5, escenario 7).
- El jugador toca "Saltar" en el aire antes de cerrar el mundo: no pasa nada; Impulso solo existe tras el cierre (D135).

## Requirements *(mandatory)*

### Functional Requirements

**Lugar y acceso**

- **FR-001**: El encuentro DEBE ocurrir en la sala de PIX Central, la misma donde empieza el juego y a la que baja el puente de la zona 5 (006/FR-022, 007/FR-056).
- **FR-002**: El Generalista DEBE aparecer solo cuando las cinco piezas del Mundo 1 están aprobadas y ninguna está por revisar (003/FR-001). Si falta una o hay alguna por revisar, PIX DEBE nombrarla y decir en qué zona está (003/FR-002, FR-003).
- **FR-003**: La primera vez, el Generalista DEBE presentarse con una frase corta y PIX DEBE explicar qué hacer en una frase, con "Saltar" (D62).
- **FR-003a**: **[Decidido, D137]** Las frases fijas del encuentro DEBEN ir grabadas: las de PIX con la voz de Norah (D60) y las del Generalista con una voz grabada propia, distinta de la de PIX. Cada frase grabada DEBE salir también como texto (FR-043). El costo exacto de grabar se confirma con el dueño antes de grabar.
- **FR-004**: El Generalista DEBE verse como un holograma inestable hecho de todos los temas mezclados, un influencer "sin forjar" (D44, 004/FR-034), con la dirección de arte de D41 y validado contra imágenes de diseño aprobadas (D82). **[Decidido, D133]** Se hace como modelo 3D nuevo con Magnific, a partir de una imagen de diseño que el dueño aprueba; el costo exacto (≈1.000 créditos) se confirma con el dueño antes de generar. El parpadeo y la inestabilidad del holograma pueden sumarse con efectos de código sobre el modelo.

**Pelea**

- **FR-005**: La pelea DEBE usar los mismos controles del juego y poder ganarse en 1 a 2 minutos por alguien que ya jugó las cinco zonas (003/FR-004, FR-005).
- **FR-006**: **[Decidido, D134]** El jefe DEBE vencerse saltándole encima tres veces cuando su centro brilla; entre golpes suelta fragmentos con recorridos visibles que el jugador esquiva (006/FR-028). **[Decidido, D147]** Los detalles son los de la maqueta probada (D138): sin plataformas de luz, fragmentos con marca en el suelo, anillos y cámara normal del juego.
- **FR-007**: Tocar un fragmento de lado o desde abajo DEBE contar como fallo con las reglas de 006 (reaparecer en menos de 2 s, sin vidas, porcentaje de chispas de D48) y sin perder el daño hecho al jefe (003/FR-006).
- **FR-008**: ~~La ayuda tras tres fallos DEBE funcionar en la pelea, con la opción de saltarla.~~ Enmendado por D142: la pelea NO tiene ayuda, ni modo más fácil, ni opción de saltarla; tras cada fallo el jugador reaparece y el daño hecho se queda.
- **FR-009**: Vencido o saltado, el jefe NO DEBE volver a pelear (003/FR-009). La pelea NO DEBE aprobar, cambiar ni descartar piezas (003/FR-008).
- **FR-010**: NO DEBE haber límite de tiempo (006/FR-027).

**Revisión**

- **FR-011**: Tras la pelea, el sistema DEBE revisar las cinco piezas con los criterios de 004/FR-035, sacados del validador de nicho de F01 de la factoría (004/FR-038).
- **FR-012**: El resultado DEBE mostrar lo "sólido" por pieza y los "avisos" por criterio, cada uno con una explicación de una o dos frases en lenguaje simple (003/FR-011; ajuste del plan aprobado en D147).
- **FR-013**: Cada aviso DEBE nombrar la pieza o piezas a las que se refiere y decir por qué conviene revisarlas (003/FR-012). Los avisos sobre piezas inexistentes o de otro mundo NO DEBEN mostrarse (003/FR-015).
- **FR-014**: La revisión NO DEBE afirmar datos de mercado, cifras, tendencias ni resultados garantizados (003/FR-016, 004/FR-021, D66).
- **FR-015**: El jefe NO DEBE cambiar, aprobar ni descartar ninguna pieza (003/FR-013).
- **FR-016**: El sistema DEBE presentar los mercados y las plataformas que dedujo la IA para que el jugador los confirme o los cambie con aprobación explícita (003/FR-014, 004/FR-036). Sin IA, el jugador DEBE poder escribirlos o elegirlos **[Decidido, D147]** de una lista fija del contenido.
- **FR-017**: El texto de la IA y del jugador DEBE mostrarse como texto plano y pasar el filtro de promesas (D66).

**Corregir o seguir**

- **FR-018**: Ante cada aviso, el jugador DEBE poder elegir "Corregir" o "Seguir así" (003/FR-017).
- **FR-019**: "Seguir así" DEBE dejar el aviso aceptado y sin impedir el cierre (003/FR-019, FR-020).
- **FR-020**: "Corregir" DEBE llevar al jugador a la zona de esa pieza con el flujo normal de cambiar una pieza (003/FR-018; 006/FR-018). **[Decidido, D147]** El viaje es como luz hasta la entrada de la zona, y al aprobar de nuevo PIX ofrece "Volver con el Generalista", que lleva de vuelta a la sala.
- **FR-021**: Si cambió una pieza, la revisión DEBE repetirse sobre las piezas actuales sin repetir la pelea (003/FR-021), y solo después de revisar las piezas que quedaron por revisar.
- **FR-022**: Ningún aviso DEBE bloquear el cierre: solo lo bloquean una pieza faltante o por revisar (D29).

**Resumen y cierre**

- **FR-023**: El resumen DEBE contener las cinco piezas con su contenido exacto, la etiqueta pública del nicho, los mercados y plataformas confirmados, los avisos aceptados y, si no hubo revisión de la IA, esa marca (003/FR-022, 004/FR-037).
- **FR-024**: El mundo DEBE cerrarse solo con la aprobación explícita del resumen, una sola vez (003/FR-023, FR-024). Salir sin aprobar lo deja abierto (003/FR-025).
- **FR-025**: Al cerrarse, el sistema DEBE emitir el aviso de mundo cerrado para que reaccionen el avatar, la sala, la tarjeta y el portal (003/FR-027).
- **FR-026**: El resumen DEBE poder verse de nuevo después y reflejar siempre las piezas vigentes (003/FR-026, FR-029).
- **FR-027**: Si cambia una pieza de un mundo cerrado, el mundo DEBE volver a "pendiente de revisión" sin repetir la pelea (003/FR-028).

**Premios del cierre**

- **FR-028**: El avatar DEBE pasar a la luz completa con contorno cian y violeta (D88, D126), con una celebración como el momento de luz nueva (letrero, campanita, vibración, frase de PIX, se salta tocando la pantalla), y verse igual al recargar.
- **FR-029**: Al cerrar el mundo DEBE encenderse la primera cápsula del influencer en la sala (D44, 004/FR-041). **[Decidido, D147]** La cápsula de la sala más cercana al portal (lado este), con la silueta de luz del jugador dentro.
- **FR-030**: El jugador DEBE recibir la habilidad "Impulso" para siempre (D91): sirve en todos los mundos, abre atajos y rincones con chispas y nunca es obligatoria. El jefe NO DEBE sumar nivel (D92).
- **FR-030a**: **[Decidido, D135]** Impulso DEBE activarse tocando "Saltar" otra vez en el aire, una vez por salto, sin añadir botones a la pantalla del teléfono. Si llega el doble salto, este control se repensa (D135).
- **FR-006b**: Cada pisotón que acierta DEBE notarse mucho (D138): pausa de impacto breve, destello y onda de luz, holograma que se distorsiona y parpadea, rebote alto del avatar, sonido, vibración y contador grande 1/3, 2/3, 3/3 con la barra de vida bajando; el golpe final, más fuerte.
- **FR-031**: Al vencer al jefe DEBEN aparecer 10 chispas para recoger (D48, D139).
- **FR-032**: Al cerrar el mundo, el portal de la sala DEBE encenderse como puerta al Mundo 2 (D64). **[Decidido, D136]** Mientras el Mundo 2 no exista, al tocarlo PIX DEBE decir que el Mundo 2 está en construcción, y el jugador sigue en la sala.
- **FR-033**: La tarjeta "Tu influencer" DEBE mostrar "Luz 5 de 5" y la frase de mundo cerrado ya escrita ("¡Brillas entero! Mundo 1 completo: el portal al Mundo 2 ya está encendido.", D127), que se mantiene tal cual porque el portal se enciende (D136).

**IA**

- **FR-034**: El servidor DEBE añadir la operación de revisión a su lista de operaciones aceptadas, con las instrucciones armadas por el servidor, comprobación de forma y los topes de 008 (008/FR-002, FR-004, FR-008). Nunca reenvía texto libre a la IA.
- **FR-035**: El modo guía DEBE ofrecer la revisión como una sola pregunta para copiar y una respuesta para pegar, validada igual (D38).
- **FR-036**: Si no hay IA, el jugador DEBE poder seguir al resumen sin revisión, marcado así (003/FR-031). Las reglas que no dependen de opinión (pieza faltante o por revisar) se comprueban sin IA.
- **FR-037**: Mientras la IA trabaja, PIX DEBE contar un dato útil de F01 (006/FR-020) y el jugador DEBE poder cancelar.
- **FR-038**: Al servidor solo DEBEN viajar las cinco piezas, los criterios y lo necesario para deducir mercados y plataformas; nunca datos del jugador que no sean sus piezas (008/FR-007, D102).

**Guardado**

- **FR-039**: La partida DEBE guardarse sola al vencer al jefe, al recibir la revisión, al aceptar o resolver un aviso, al confirmar mercados y plataformas y al cerrar el mundo (D39). Esto cierra la prueba pendiente T060 de `tests/application/resume.test.js`.
- **FR-040**: **[Decidido, D147]** El daño hecho al jefe DEBE guardarse para que una recarga a mitad de la pelea no lo pierda.

**Teléfono y accesibilidad**

- **FR-041**: Todo el encuentro DEBE jugarse primero en teléfono vertical (390x844): tarjetas de revisión y resumen sin desbordar, con desplazamiento si hace falta, y botones de 48 px como mínimo (D127).
- **FR-042**: El parpadeo del holograma y los destellos del cierre NO DEBEN superar tres destellos por segundo; si el sistema pide menos movimiento, se suavizan.
- **FR-043**: Todo lo que dicen el Generalista y PIX DEBE salir también como texto; la vibración y el sonido no deben ser la única señal.
- **FR-044**: Todo texto que vea el jugador DEBE estar en español, sin jerga sin explicar y sin mensajes técnicos (003/FR-033, 004/FR-039).
- **FR-045**: Un error en la pelea, la revisión o el resumen NO DEBE cambiar ni borrar piezas aprobadas (003/FR-032).

### Key Entities

- **El Generalista**: jefe del Mundo 1; representa al validador de nicho de F01. Estados: oculto, apagado (piezas por revisar), presentándose, peleando, vencido, forjado (mundo cerrado).
- **Pelea**: pendiente, vencida o saltada (dominio actual) y, **[Decidido, D147]**, golpes dados.
- **Revisión**: puntos sólidos y avisos por criterio; hecha, saltada (sin IA) o pendiente.
- **Aviso** (observación en el código): criterio, piezas, explicación y estado (abierto, resuelto o aceptado).
- **Mercados y plataformas** (datos deducidos): lo que propone la IA y lo que confirma el jugador.
- **Resumen del Mundo 1**: piezas, etiqueta pública, mercados y plataformas, avisos aceptados y si hubo revisión de la IA.
- **Habilidad**: "Impulso", ganada al cerrar el Mundo 1, nunca se pierde.
- **Estado del mundo**: abierto, pendiente de revisión o cerrado (dominio actual).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En el 100 % de los casos probados, el inventario es idéntico antes y después de la pelea y de la revisión.
- **SC-002**: En el 100 % de los casos probados, el mundo se cierra solo tras aprobar el resumen, y una sola vez.
- **SC-003**: En el 100 % de los casos probados, el jugador puede cerrar el mundo aceptando todos los avisos sin cambiar ninguna pieza.
- **SC-004**: En el 100 % de los casos probados, con una pieza faltante o por revisar no empieza la pelea ni se cierra el mundo.
- **SC-005**: Una persona que ya jugó las cinco zonas termina el encuentro, de la presentación al cierre y sin corregir piezas, en menos de 6 minutos en el teléfono.
- **SC-006**: Ningún jugador queda bloqueado: como el daño se conserva tras cada fallo, siempre vence al jefe y llega a la revisión; sin IA siempre llega al resumen.
- **SC-007**: Con el servidor apagado, el mismo jugador cierra el mundo con el modo guía o sin revisión, sin perder nada.
- **SC-008**: Tras recargar en cada paso (pelea, revisión, resumen, cerrado), se conserva lo descrito en la historia 7 en el 100 % de los casos probados.
- **SC-009**: Al recargar con el mundo cerrado, la luz completa, la cápsula encendida, el portal encendido y la habilidad están presentes en el 100 % de los casos.
- **SC-010**: En 390x844, ninguna tarjeta del encuentro desborda y todos sus botones miden 48 px o más.
- **SC-011**: Al menos 8 de cada 10 personas de prueba entienden, sin ayuda, qué les señaló el Generalista y que pueden seguir sin corregir.
- **SC-012**: La pelea sigue a 30 cuadros por segundo o más en el teléfono de referencia de la spec 006.

## Assumptions

- Las reglas del jefe ya escritas en `src/domain/world.js` y `observation.js` cumplen la spec 003 y se reutilizan; solo se añaden, si se aprueban, los golpes guardados y la habilidad.
- El número de golpes es tres (D134). Las chispas del premio y la distancia de Impulso se fijan en el plan técnico.
- La forma exacta de la pelea, la arena (plataformas de luz alrededor del reactor) y la cámara se deciden con una maqueta jugable aprobada por el dueño antes de programar.
- "Revisar una pieza" reutiliza el flujo de zona de 006 y 007; no se crea un editor nuevo.
- La deducción de mercados y plataformas viaja dentro de la misma petición de revisión (`deduce` en `ReviewRequest`), sin una zona propia (`docs/diseno/mundo-1-zonas.md`).
- Las frases fijas del Generalista y de PIX se escriben en el contenido y se graban (D137), con el costo exacto y el sí previo del dueño antes de grabar (D69 como referencia).
- El modelo 3D del Generalista se genera con Magnific (D133) solo después de aprobar su imagen de diseño y con el costo exacto confirmado por el dueño.
- La revisión de seguridad (rol seguridad) es obligatoria para la operación nueva del servidor y para las tarjetas que muestran texto de la IA.

## No-objetivos de esta feature

- El jefe NO bloquea por opinión ni corrige piezas por su cuenta.
- NO hay preguntas de examen ni varias fases de pelea.
- NO se construye el Mundo 2: el portal solo se enciende y PIX avisa que está en construcción (D136).
- NO se añaden las habilidades de otros mundos, ni puntos, ni el mapa de progreso (feature 4).
- NO se exporta ni se comparte el resumen fuera del juego (feature de guardado y exportación).
- NO hay investigación en internet durante la revisión.
- NO se cambia el aspecto del avatar más allá de la luz completa (el cuerpo llega en el Mundo 6, D88).
- NO hay cuentas de jugador (D99).

## Dependencias

- Requiere: 006 (motor 3D, fallos, ayuda, chispas, pausa), 007 (zonas y flujo de cambiar piezas), 008 (servidor de IA y aviso), D126 (silueta de luz y momento de luz nueva) y D127 (tarjeta "Tu influencer").
- La usan: Mundo 2 (el portal), la feature de mapa y progreso y la de guardado y exportación.

## Tareas de diseño previas a producir arte y audio

- **Voz del Generalista** (D137): elegir con el dueño la voz grabada del Generalista, distinta de la de PIX (Norah) y algo "rota" o inestable, escuchando muestras antes de grabar. Con la voz elegida y el guion de frases fijas aprobado, se presenta el costo exacto y se graba solo tras el sí del dueño.
- **Imagen de diseño del Generalista** (D133, D82): preparar la imagen de diseño del holograma para que el dueño la apruebe; después se presenta el costo exacto del modelo 3D en Magnific y se genera solo tras el sí del dueño. El modelo se valida contra esa imagen.

## Respuestas del dueño (2026-12-16)

1. **Cómo se hace el Generalista** → (b) Modelo 3D nuevo con Magnific, con imagen de diseño para aprobar; costo exacto antes de generar (**D133**). Aplicado en FR-004.
2. **Cómo se le gana** → (a) Saltarle encima tres veces cuando su centro brilla, esquivando lo que suelta (**D134**). Aplicado en la historia 2 y FR-006; los detalles se validan en la maqueta.
3. **Control de Impulso en el teléfono** → (a) Tocar "Saltar" otra vez en el aire (**D135**). Aplicado en la historia 8 y FR-030a; se repensará con el doble salto.
4. **Portal al Mundo 2 mientras no existe** → (a) Se enciende y, al tocarlo, PIX dice que el Mundo 2 está en construcción (**D136**). Aplicado en la historia 5 (escenario 7), FR-032 y FR-033.
5. **Voces del encuentro** → (a) PIX con la voz de Norah y el Generalista con otra voz grabada propia; costo exacto antes de grabar (**D137**). Aplicado en la historia 1, FR-003a y la tarea de diseño de la voz.
