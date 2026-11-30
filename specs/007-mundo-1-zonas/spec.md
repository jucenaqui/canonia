# Feature Specification: Mundo 1 — Zonas 2 a 5 (nicho, audiencia, tiempo y meta a 90 días)

**Feature Branch**: `007-mundo-1-zonas`

**Created**: 2026-11-28

**Status**: Approved (2026-11-28, D73), con las respuestas del dueño D68 a D72. **Zona 2 reescrita el 2026-11-30 por D77 a D79** (escalada de la especialidad en lugar de señales, radar, yunque y caminos): la historia 1, los requisitos FR-012 a FR-020 y lo que los cita están **pendientes de aprobación del dueño**, con las preguntas Z2-1 a Z2-6 al final. Las zonas 3 a 5 no cambian: el barrio de audiencia (D77) se validará al llegar a la zona 3.

**Numeración**: es contenido de la feature 5 del mapa aprobado (Mundo 1, `specs/004-mundo-1-nicho`) construido sobre la base 3D (`specs/006-motor-3d`). Es la séptima especificación escrita, por eso su carpeta es `007`.

**Enmienda**: al aprobarse, esta especificación reemplaza la **forma** de las puertas 2 a 5 de la spec 004 (FR-017 a FR-029: mini lección y tres tarjetas) por zonas jugables (D47, D67). Lo que la spec 004 decide sobre el **contenido** de esas piezas, sus dependencias (FR-030 a FR-033) y el tono (FR-038 a FR-040) sigue vigente y se cita aquí. El supuesto de 004 sobre las opciones de tiempo (menos de 3, 3 a 7, 7 a 15 y más de 15 horas) queda reemplazado por D67 (2, 5 y 10 horas). La elección de 3 a 5 intereses de la spec 004 (FR-010 a FR-013) queda reemplazada por las señales de la zona 2 (D71).

**Enmienda de la zona 2 (D77 a D79, 2026-11-30)**: la forma de la zona del nicho de D67 y D76 (señales, radar de demanda, yunque, caminos como pasarelas y sus modelos) se reemplaza por la **escalada de la especialidad**, probada y aprobada por el dueño en la maqueta `docs/arte/3d/maquetas/escalada-y-barrio.html` (modo Escalada, `maqueta/escalada.js` y `maqueta/datos.js`). De D67 sigue vigente que la zona ofrece los 9 nichos oficiales más "Otro" y "No sé, recomiéndame". Al desaparecer las señales, el contexto que D71 les daba pasa al puesto elegido y a los puestos visitados (propuesta, pregunta Z2-2).

**Input**: D53 (después de la base 3D, cada zona se llena como contenido) y D67 (2026-11-28): un juego por zona, no máquinas con minijuegos por opción. Zona 2, radar de demanda con los 9 nichos oficiales como "señales"; zona 3, plaza de conversaciones con una persona principal y una secundaria opcional; zona 4, balanza de la semana y torre de 2, 5 y 10 horas; zona 5, detector de metas con metas trampa. Diseño de referencia: `docs/diseno/mundo-1-zonas.md`. Preguntas oficiales: `docs-entrada/05-especificacion-maestra-aiif.md` (sección 4, F01) y `docs-entrada/04-prompt-maestro-aiif.md` (nicho principal, subnicho y micro nicho; campos de audiencia; objetivos a 90 días).

## Qué se reutiliza y qué es nuevo

| Se reutiliza de la base 3D (spec 006, ya publicada) | Es nuevo en esta feature |
|---|---|
| Las plataformas de las zonas 2 a 5 y los puentes entre ellas, que se abren al aprobar (006/FR-011, FR-012) | El juego de cada zona: escalada de la especialidad (D77 a D79), plaza y cápsula, balanza y torre, detector de metas |
| El flujo de zona: entrar, objeto con acción, tarjeta "Aprobar" / "Seguir explorando", cambiar una pieza y "por revisar" (006/FR-014 a FR-018, FR-046) | Las piezas con su forma completa: nicho en tres niveles con etiqueta pública, audiencia principal y secundaria, horas con su rutina, meta medible |
| PIX con la voz grabada de Norah, el botón con su cara y la presentación de zona la primera vez (D61, D62) | Las frases fijas de PIX de las cuatro zonas, grabadas con la misma voz |
| Voz del dispositivo o texto para lo que escribe la IA o el jugador (D60, D66) | Las peticiones a la IA de caminos de nicho, personas y metas, con su validación |
| IA directa y modo guía (D37, D38), filtro de promesas (D66) | Contenido fijo: notas de los 9 puestos, opciones de respaldo de la escalada, rutina de cada piso, metas trampa y metas de respaldo |
| Chispas, dron de spam, ayuda tras tres fallos, pausa, botón Ficha, guardado en el navegador (D39, D48, D49) | Dos modelos 3D nuevos: torre y detector (D68; el radar ya no hace falta, D79) |
| Máquina genérica, portal, plataforma, visitantes y dron de spam ya generados | La torre de la escalada con plataformas que suben y bajan, competidores y bandera |
| "Otra" y "No sé, recomiéndame" con la regla de preguntar lo mínimo (006/FR-044, FR-045) | — |

Lo que **no** se usa en las zonas 2 a 5: la ficha con dos ejemplos y el minijuego por opción (006/FR-041 a FR-043). Siguen valiendo solo para la zona 1 (D67).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Zona 2: la escalada de la especialidad (Priority: P1)

*Reescrita el 2026-11-30 por D77 a D79; pendiente de aprobación del dueño.*

Con la fuente de ingreso aprobada, el jugador cruza el puente a la zona de nicho. PIX la presenta. En la zona hay nueve puestos, uno por nicho oficial, como las máquinas de la zona 1, más la terminal "Otro" y la máquina "No sé, recomiéndame". Al acercarse a un puesto, PIX cuenta en una frase cómo es ese tema (interés, competencia y un aviso si lo hay). El jugador elige un puesto y sube a su torre: aparece en el **piso base**, el tema grande, lleno de competidores. Enfrente hay **tres plataformas de subnicho** que propuso la IA, cada una con su nivel de competencia (borde de color y menos gente encima), su ventaja y su riesgo, y una con la estrella de recomendada. Salta a una; desde ahí ve **tres plataformas de micro nicho**, más pequeñas y tranquilas; salta a una y arriba le espera **la cima** con un mástil. En cada piso puede pedir "Ver otras opciones" (tres nuevas, sin repetir las ya vistas), volver a las "Anteriores" o "Escribir la mía". Si un camino no le convence, se deja caer y vuelve al piso de abajo. En la cima abre la tarjeta "Iza tu bandera": ve el nicho en sus tres niveles, escribe o ajusta la etiqueta pública de la bandera y aprueba.

**Why this priority**: el nicho es la decisión de la que dependen la audiencia, la meta y los mundos siguientes. Sin él no se puede jugar el resto.

**Independent Test**: con una fuente de ingreso aprobada de antemano y la IA de demostración, se elige un puesto, se sube a un subnicho y a un micro nicho, se pide al menos una tanda nueva, se llega a la cima y se aprueba; se comprueba que el inventario tiene el nicho con sus tres niveles y su etiqueta pública, y que se abre el puente a la zona 3.

**Acceptance Scenarios**:

1. **Given** el jugador entra por primera vez en la zona 2, **When** llega, **Then** PIX da la presentación de la zona (D62) y se ven los nueve puestos con su nombre, la terminal "Otro" y la máquina "No sé, recomiéndame".
2. **Given** un puesto al alcance, **When** el jugador se acerca, **Then** PIX dice cómo es ese tema (interés y competencia como orientación general, y su aviso si lo tiene) y ofrece "Subir"; acercarse no decide nada.
3. **Given** el jugador pulsa "Subir" en un puesto, **When** llega al piso base, **Then** ve a varios competidores en el piso y tres plataformas de subnicho enfrente; si la IA aún trabaja, la zona lo muestra y PIX cuenta un dato útil.
4. **Given** tres plataformas enfrente, **When** el jugador se acerca a una, **Then** ve su nombre, su nivel de competencia (borde y barra) y, en la frase de PIX, su ventaja y su riesgo; una de las tres lleva la estrella de recomendada.
5. **Given** el jugador salta a un subnicho, **When** aterriza, **Then** hay menos competidores que en el piso base y aparecen tres micro nichos de ese subnicho enfrente; al saltar a un micro nicho aparece la cima.
6. **Given** cualquier piso desde el que se elige (base o subnicho), **When** el jugador pulsa "Ver otras opciones", **Then** las tres plataformas de enfrente se hunden y suben tres nuevas que no repiten ninguna vista en ese piso; la plataforma que pisa no se mueve (D78).
7. **Given** el jugador ya pidió otras opciones, **When** pulsa "Anteriores", **Then** vuelven las de la tanda anterior; y "Escribir la mía" pone su propia plataforma en el centro, con competencia "sin medir" (D78).
8. **Given** el jugador se deja caer de una plataforma o pulsa "Bajar un piso", **When** cae, **Then** reaparece en el piso de abajo para probar otro camino; si falló un salto, reaparece en el mismo piso.
9. **Given** la cima, **When** el jugador pulsa "Izar mi bandera", **Then** se abre la tarjeta con nicho principal, subnicho y micro nicho (con su competencia), la ventaja y el riesgo, y la etiqueta pública de la bandera, que puede editar antes de aprobar.
10. **Given** el jugador aprueba, **When** se guarda, **Then** la bandera se iza con su etiqueta, el nicho queda en el inventario, la zona se enciende y se abre el puente a la zona 3.
11. **Given** el jugador ya trae su nicho, **When** usa la terminal "Otro", **Then** puede escribir solo el nicho principal y escalar su torre (con opciones de la IA para ese tema), o escribir los tres niveles y aprobarlo directamente sin escalar (004/FR-019).
12. **Given** el jugador usa "No sé, recomiéndame", **When** PIX recomienda, **Then** usa la fuente de ingreso y los puestos que visitó, pregunta como máximo una cosa y enciende el puesto recomendado; el jugador puede subir a ese o a otro.
13. **Given** el jugador baja de la torre y vuelve a los puestos, **When** sube a otro puesto, **Then** la torre se rehace para ese tema; nada quedó aprobado.

---

### User Story 2 - Zona 3: elegir a quién le habla el influencer en la plaza (Priority: P2)

En la plaza de conversaciones hay de 4 a 6 personas que la IA creó a partir del nicho aprobado. Cada una lleva un globo con su problema o su deseo. Al hablarles, PIX muestra su ficha corta. Se iluminan las que el nicho puede ayudar de verdad. El jugador lleva una persona principal a su cápsula y, si quiere, una secundaria, y aprueba.

**Why this priority**: la audiencia completa la base del nicho y la necesita la meta. Depende de la zona 2.

**Independent Test**: con fuente de ingreso y nicho aprobados de antemano y la IA de demostración, se habla con las personas, se lleva una principal y una secundaria a la cápsula y se aprueba; se comprueba el contenido de la pieza.

**Acceptance Scenarios**:

1. **Given** el jugador entra en la zona 3, **When** la IA termina, **Then** aparecen entre 4 y 6 personas distintas, cada una con un globo que dice su problema o su deseo.
2. **Given** una persona al alcance, **When** el jugador habla con ella, **Then** PIX muestra su ficha corta: edad, país, qué busca y cuánto puede gastar.
3. **Given** las personas en la plaza, **When** se iluminan, **Then** solo se iluminan las que el nicho aprobado puede ayudar, y PIX dice en una frase por qué.
4. **Given** el jugador lleva una persona a la cápsula, **When** no hay otra, **Then** queda como principal; si ya hay una principal, la nueva queda como secundaria; nunca hay más de dos.
5. **Given** dos personas en la cápsula, **When** el jugador quiere otra combinación, **Then** puede sacar una, cambiar cuál es la principal o traer otra antes de aprobar.
6. **Given** al menos una persona principal en la cápsula, **When** el jugador aprueba, **Then** la audiencia queda en el inventario con la principal y, si la hay, la secundaria, y se abre el puente a la zona 4.
7. **Given** el jugador quiere describir su propia persona, **When** la escribe en la terminal "Otra persona", **Then** aparece en la plaza como una más y se trata igual que las demás.
8. **Given** una persona que el nicho no ilumina, **When** el jugador la lleva a la cápsula, **Then** el juego lo permite; PIX avisa del desajuste y el jugador decide.

---

### User Story 3 - Zona 4: medir el tiempo real con la balanza y la torre (Priority: P2)

El jugador llega a la zona del tiempo. Si no sabe cuánto tiempo tiene, usa la balanza de la semana: coloca bloques (trabajo, familia, descanso, estudio y otros) y la balanza muestra las horas que sobran. Después sube a la torre: cada piso (2, 5 y 10 horas a la semana) muestra la rutina que exige. El jugador se queda en el piso que de verdad puede sostener y aprueba.

**Why this priority**: es necesaria para la meta a 90 días y no depende de ninguna otra pieza (004/FR-033), así que puede construirse en paralelo con la zona 3.

**Independent Test**: sin IA, se usa la balanza, se sube a un piso y se aprueba; se comprueba que la pieza guarda las horas y su rutina, y que los bloques de la balanza no se enviaron a ninguna parte.

**Acceptance Scenarios**:

1. **Given** el jugador entra en la zona 4, **When** PIX la presenta, **Then** explica que es mejor poco y constante que mucho y abandonar, y ofrece la balanza como ayuda para estimar ("No estoy seguro, ayúdame a estimarlo").
2. **Given** la balanza, **When** el jugador coloca bloques de su semana, **Then** la balanza muestra cuántas horas le quedan libres y PIX señala el piso que mejor encaja, sin elegirlo por él.
3. **Given** la torre, **When** el jugador sube a un piso, **Then** ve la rutina que pide ese piso: cuántas publicaciones, cuánto tiempo para grabar, editar y responder.
4. **Given** el jugador ya sabe cuántas horas tiene, **When** va directo a la torre, **Then** no tiene que usar la balanza.
5. **Given** el jugador está en un piso, **When** aprueba, **Then** el tiempo disponible queda en el inventario con sus horas y su rutina, y se abre el puente a la zona 5.
6. **Given** el jugador quiere indicar otra cantidad de horas, **When** la escribe, **Then** el juego la acepta y muestra la rutina del piso más cercano (004/FR-025).
7. **Given** la zona 4, **When** se juega de principio a fin, **Then** ninguna parte necesita la IA.

---

### User Story 4 - Zona 5: separar metas buenas de metas trampa con el detector (Priority: P3)

En la última zona aparecen metas posibles, algunas buenas y otras trampa ("hacerme viral", "ser famoso"). El jugador pasa cada una por el detector: las vagas se rompen como una imagen con errores y PIX dice qué les falta; las buenas se iluminan si tienen un número, una fecha, caben en el tiempo aprobado y van ligadas a la fuente de ingreso. Después la IA arma tres metas buenas con todo lo decidido. El jugador elige una y aprueba.

**Why this priority**: cierra los cinco fundamentos de F01, pero depende de fuente de ingreso, nicho y tiempo.

**Independent Test**: con las cuatro piezas anteriores aprobadas de antemano y la IA de demostración, se pasan metas por el detector, se elige una de las tres propuestas y se aprueba; se comprueba la pieza y que se abre el puente a la plaza.

**Acceptance Scenarios**:

1. **Given** la zona 5, **When** el jugador entra, **Then** ve metas posibles repartidas, entre ellas al menos dos trampa.
2. **Given** una meta trampa, **When** pasa por el detector, **Then** se rompe y PIX dice qué criterio no cumple (por ejemplo, "no tiene número").
3. **Given** una meta buena, **When** pasa por el detector, **Then** se ilumina y muestra los criterios que cumple.
4. **Given** el jugador pasó por el detector al menos una meta, **When** la IA responde, **Then** aparecen tres metas buenas coherentes con la fuente de ingreso, el nicho, la audiencia y el tiempo aprobados, una marcada como recomendada.
5. **Given** una de las tres metas, **When** el jugador la elige, **Then** se abre la tarjeta de aprobación con la meta, su número, su fecha y la fuente de ingreso a la que va ligada.
6. **Given** el jugador aprueba, **When** se guarda, **Then** la meta queda en el inventario, la zona se enciende y se abre el puente a la plaza central.
7. **Given** el tiempo aprobado es de 2 horas a la semana, **When** la IA propone metas, **Then** las tres caben en ese tiempo (004, historia 3, escenario 3).
8. **Given** el jugador escribe su propia meta, **When** la pasa por el detector, **Then** el detector la evalúa igual que las demás.
9. **Given** cualquier meta, **When** se muestra, **Then** se presenta como meta, nunca como resultado garantizado.

---

### User Story 5 - Cambiar una pieza y revisar las que dependen de ella (Priority: P2)

El jugador cambia una decisión anterior (por ejemplo, el nicho). Las piezas que dependían de ella no se borran: quedan "por revisar" y la ficha lo muestra. El jugador vuelve a esas zonas, las revisa y las aprueba de nuevo o las cambia.

**Why this priority**: es lo que permite aprender sin miedo y lo exige la constitución (principio I) y D52.

**Independent Test**: con las cinco piezas aprobadas, se cambia el nicho y se comprueba que audiencia y meta quedan por revisar, y fuente de ingreso y tiempo no.

**Acceptance Scenarios**:

1. **Given** las cinco piezas aprobadas, **When** el jugador cambia la fuente de ingreso, **Then** nicho, audiencia y meta quedan por revisar; el tiempo no.
2. **Given** las cinco piezas aprobadas, **When** el jugador cambia el nicho, **Then** audiencia y meta quedan por revisar; fuente de ingreso y tiempo no.
3. **Given** las cinco piezas aprobadas, **When** el jugador cambia el tiempo, **Then** solo la meta queda por revisar.
4. **Given** una pieza por revisar, **When** el jugador vuelve a su zona, **Then** la zona lo indica, muestra la respuesta anterior y le deja confirmarla o elegir otra.
5. **Given** una pieza por revisar, **When** el jugador abre la ficha, **Then** la ve marcada "por revisar" con su contenido intacto.

---

### User Story 6 - Jugar las zonas sin IA directa (Priority: P1)

El jugador no tiene IA directa en su cuenta. Donde la zona necesita a la IA (opciones de la escalada, personas, metas), el juego le ofrece el modo guía o escribir su propia respuesta. Las partes fijas de cada zona funcionan sin IA.

**Why this priority**: la IA tiene que llegar a todos (D37). Si una zona solo funciona con IA directa, muchos jugadores se quedan bloqueados.

**Independent Test**: con la IA directa desactivada, se completan las cuatro zonas con el modo guía, y de nuevo escribiendo las respuestas propias.

**Acceptance Scenarios**:

1. **Given** la IA directa no está disponible, **When** la zona 2, 3 o 5 necesita propuestas, **Then** PIX ofrece el modo guía y la opción de escribir la respuesta propia, sin mensajes técnicos.
2. **Given** el modo guía, **When** el jugador pega la respuesta, **Then** el juego la valida igual que la de la IA directa y la muestra como objetos de la zona.
3. **Given** una respuesta pegada que no tiene la forma esperada, **When** se valida, **Then** se descarta sin mostrarse y PIX ofrece reintentar.
4. **Given** sin ninguna IA, **When** el jugador juega las zonas, **Then** los puestos con su nota, la escalada con las opciones de respaldo del contenido y "Escribir la mía", la balanza, la torre del tiempo, las metas trampa y el detector funcionan igual.
5. **Given** el jugador copia la pregunta del modo guía y la app se recarga al volver, **When** regresa, **Then** está en la misma zona con lo que ya había hecho (D39).
6. **Given** el modo guía en la escalada, **When** el jugador pide opciones en un piso, **Then** copia una sola pregunta que pide tres tandas de una vez, pega la respuesta y el juego la reparte en tandas de tres, validadas igual que las de la IA directa.

---

### Edge Cases

- **La IA no está disponible o falla:** el juego ofrece el modo guía y la respuesta propia (D37); en la zona 5, además, metas de respaldo escritas en el contenido. Nunca se bloquea una zona.
- **La IA tarda:** la zona muestra que está trabajando y PIX cuenta un dato útil de F01 (006/FR-020); el jugador puede seguir moviéndose.
- **La IA responde con promesas de dinero o resultados** ("vas a ganar", "garantizado"): el filtro de promesas descarta o suaviza ese texto antes de mostrarlo (D66, F11).
- **La IA propone un nicho, una persona o una meta inapropiada o dañina:** no se muestra (004/FR-040).
- **La IA propone menos de 2 opciones nuevas en una tanda o menos de 4 personas:** el jugador puede reintentar; si vuelve a fallar, se ofrece el modo guía, las opciones de respaldo o la respuesta propia.
- **La IA repite una opción ya vista en ese piso:** se descarta sin mostrarse; si quedan menos de dos nuevas, cuenta como respuesta fallida.
- **El jugador agota las tandas nuevas de un piso** (límite propuesto, pregunta Z2-5): PIX lo dice y "Ver otras opciones" repasa las ya vistas; "Escribir la mía" sigue disponible.
- **El jugador no visita ningún puesto y pide "Recomiéndame":** la recomendación sin IA elige entre los nueve con la misma regla visible.
- **El jugador escribe un tema sin sentido en "Escribir la mía" o en "Otro":** PIX le pide otro con una frase amable, sin mensaje técnico.
- **El jugador falla un salto o se deja caer en la torre:** reaparece en su piso o en el de abajo, sin perder chispas (propuesta, pregunta Z2-1); el dron de spam del piso base sigue la regla de D49.
- **El jugador elige un nicho amplísimo:** se le permite; el jefe lo señalará en la revisión (004, casos límite).
- **El jugador intenta aprobar la audiencia sin persona principal:** el botón "Aprobar" no aparece y PIX explica que hace falta al menos una.
- **La balanza da cero horas o menos:** PIX dice con tacto que así no hay tiempo para empezar y sugiere revisar los bloques o elegir el piso de 2 horas; no se aprueba nada solo.
- **La balanza da más de 10 horas:** se señala el piso de 10 horas; el jugador puede escribir su cantidad.
- **El jugador escribe una meta propia vaga:** el detector la rompe y PIX dice qué le falta; el jugador puede aprobarla igual (D72) y el jefe la señalará en la revisión.
- **El jugador cambia una pieza anterior mientras está en una zona sin aprobar:** lo hecho en la zona no se pierde, pero las propuestas de la IA que dependían de esa pieza se vuelven a pedir.
- **La app se recarga en mitad de una zona:** el jugador vuelve a la entrada de esa zona; nada quedó aprobado y las propuestas ya recibidas se conservan (D39).
- **El audio está apagado o no puede sonar:** las frases de PIX salen escritas (D61).
- **Los modelos de una zona no han cargado:** se ven formas simples y la zona ya se puede jugar (006/FR-039).

## Requirements *(mandatory)*

### Functional Requirements

**Reglas comunes a las zonas 2 a 5**

- **FR-001**: Las zonas 2 a 5 DEBEN ocupar las plataformas ya existentes del Mundo 1, en el orden de F01: nicho, audiencia, tiempo disponible y meta a 90 días. Aprobar cada zona DEBE abrir el puente a la siguiente, y aprobar la zona 5 DEBE abrir el puente a la plaza central (006/FR-012).
- **FR-002**: Cada zona DEBE tener un solo juego, no una máquina con minijuego por opción (D67). Las reglas de ficha con dos ejemplos y minijuego por opción (006/FR-041 a FR-043) NO DEBEN aplicarse a estas zonas.
- **FR-003**: La primera vez que el jugador entra en cada zona, PIX DEBE presentarla en 10 a 15 segundos, con "Saltar" y con tarjeta "Continuar" si el audio no suena (D62). Las veces siguientes NO DEBE bloquear nada.
- **FR-004**: Las frases fijas de PIX de estas zonas DEBEN decirse con la voz grabada de PIX (D61). El texto escrito por la IA o por el jugador DEBE leerse solo con voces del dispositivo o mostrarse escrito (D60, D66).
- **FR-005**: Ninguna acción de juego (acercarse a un puesto, subir a una torre, saltar a una plataforma, pedir otras opciones, escribir la propia, llegar a la cima, llevar una persona a la cápsula, colocar bloques, subir a un piso, pasar una meta por el detector) DEBE fijar una pieza. Solo el botón "Aprobar" de la tarjeta de aprobación fija una pieza (constitución, principio I; 006/FR-015, FR-016).
- **FR-006**: Al aprobar, la zona DEBE encenderse y marcar la respuesta elegida en el mundo (006/FR-018).
- **FR-007**: Cada zona DEBE usar lo ya aprobado y preguntar solo lo que falta, sin repetir preguntas resueltas (especificación maestra, 3.4).
- **FR-008**: Las propuestas de la IA DEBEN aparecer como objetos de la zona (plataformas de la escalada, personas, metas), no como una lista en una pantalla aparte (006/FR-019). Mientras la IA trabaja, la zona DEBE mostrarlo y PIX DEBE contar un dato útil (006/FR-020).
- **FR-009**: La acción principal de cada zona DEBE durar de 1 a 2 minutos para quien ya conoce los controles (diseño, reglas comunes).
- **FR-010**: Chispas, dron de spam, ayuda tras tres fallos, pausa y botón Ficha DEBEN funcionar en los puentes y zonas nuevas igual que en la base (006/FR-021, FR-023 a FR-036), salvo las caídas dentro de la torre de la escalada (FR-020a). La ayuda NUNCA DEBE saltar una zona ni subir al jugador a un piso de la escalada.
- **FR-011**: Al volver a una zona aprobada, sus objetos DEBEN mostrar la respuesta aprobada y ofrecer "Cambiar", que sigue la regla de 006/FR-046.

**Zona 2 · Nicho (escalada de la especialidad)** — *reescrita el 2026-11-30 por D77 a D79; pendiente de aprobación del dueño*

- **FR-012**: La zona DEBE ofrecer los nueve nichos oficiales de F01 como **puestos**, igual que las máquinas de la zona 1 (inteligencia artificial y tecnología; lifestyle; moda y belleza; fitness y wellness; viajes; gaming; finanzas y negocios; entretenimiento; arte, fotografía y estética visual), más la terminal "Otro, dime cuál" y la máquina "No sé, recomiéndame": once objetos (D67, D77; especificación maestra, sección 4; 006/FR-044). Cada puesto DEBE mostrar siempre un nombre corto y, al acercarse, su nombre oficial exacto.
- **FR-013**: Acercarse a un puesto NO DEBE contar como chispa, ni como pieza, ni decidir nada. El contexto que las señales daban a la IA (D71) DEBE salir del puesto elegido (nicho principal) y, para "Recomiéndame", de los puestos visitados en esa visita a la zona, que no se guardan. Las señales guardadas en partidas anteriores DEBEN ignorarse sin error. *Propuesto: enmienda D71, pregunta Z2-2.*
- **FR-014**: Al acercarse a un puesto, PIX DEBE decir cómo es ese tema: interés y competencia en niveles relativos (bajo, medio, alto) y su aviso si lo tiene (salud, finanzas). Esas lecturas DEBEN venir del contenido, ser las mismas para todos y presentarse como orientación general, nunca como datos medidos (004/FR-021; F01, sección 14).
- **FR-015**: Subir a un puesto DEBE llevar a su torre: un **piso base** (el nicho principal) con competidores, **tres plataformas de subnicho** más arriba y, al pisar un subnicho, **tres plataformas de micro nicho** de ese subnicho; al pisar un micro nicho aparece **la cima** con un mástil (prompt maestro: nicho, subnicho, micro nicho). Cada plataforma DEBE mostrar su nivel de competencia con el color del borde, una barra y un rótulo, y llevar encima un número de competidores que sale del nivel según una tabla fija del contenido (nunca un dato de la IA). Las plataformas son más pequeñas y tranquilas cuanto más arriba (D77).
- **FR-016**: Las opciones de subnicho y micro nicho DEBEN llegar en **tandas de tres** propuestas por la IA. Cada opción DEBE traer su nombre, su nivel de competencia (alto, medio o bajo, como orientación de la IA, no como dato medido), su ventaja y su riesgo; las de micro nicho, además, una etiqueta pública sugerida. En cada tanda DEBE haber exactamente una recomendada (estrella) si la IA la dio; todas DEBEN ser coherentes con la fuente de ingreso aprobada y con el nivel de arriba, y ninguna DEBE repetir una ya vista en ese piso (especificación maestra, 3.5; 004/FR-018; D78).
- **FR-017**: En el piso base y en cada subnicho, el jugador DEBE poder pulsar "Ver otras opciones" (tres nuevas que sustituyen a las de enfrente sin mover la plataforma que pisa), "Anteriores" (la tanda previa) y "Escribir la mía" (una plataforma propia en el lugar del centro, con competencia "sin medir" y las otras dos intactas). DEBE poder elegir cualquier plataforma, no solo la recomendada (D78).
- **FR-018**: La pieza nicho DEBE guardar el nicho principal, el subnicho, el micro nicho, la etiqueta pública (de 2 a 40 caracteres, rellenada con la sugerida y editable en la tarjeta "Iza tu bandera" antes de aprobar), y la ventaja y el riesgo del camino (004/FR-020; F01, separación entre nicho operativo y expresión pública). Al aprobar, la bandera DEBE izarse con esa etiqueta.
- **FR-019**: En "Otro", el jugador DEBE poder escribir solo su nicho principal y escalar su torre (el piso base con competencia "sin medir" y opciones de la IA para ese tema), o escribir los tres niveles y aprobarlo directamente sin escalar. NO DEBE estar obligado a elegir opciones de la IA (004/FR-019).
- **FR-020**: "No sé, recomiéndame" DEBE recomendar un **puesto** usando la fuente de ingreso aprobada y los puestos visitados, preguntar como máximo una cosa, jugando, y encender el puesto recomendado sin subir por el jugador (006/FR-045). Sin IA, DEBE usar la regla visible del contenido sobre las lecturas de los puestos.
- **FR-020a**: Dejarse caer de una plataforma o pulsar "Bajar un piso" DEBE devolver al piso de abajo; fallar un salto DEBE devolver al mismo piso; caer del piso base DEBE devolver al piso base. Estas caídas NO DEBEN quitar chispas ni contar como fallo para la ayuda, porque bajar es la forma de probar otro camino. *Propuesto: excepción a D48 dentro de la torre, pregunta Z2-1.* El dron de spam del piso base sigue la regla de D49.
- **FR-020b**: La IA DEBE pedirse solo por una acción del jugador: llegar por primera vez a un piso sin opciones guardadas, o "Ver otras opciones". Cada piso DEBE admitir hasta **cinco tandas nuevas** (quince opciones); al agotarlas, PIX DEBE decirlo y "Ver otras opciones" DEBE repasar las ya vistas. *Propuesto, pregunta Z2-5.*
- **FR-020c**: El piso base DEBE tener un portal "Volver a los puestos". Subir a otro puesto DEBE rehacer la torre para ese tema; las opciones ya vistas de cada puesto DEBEN conservarse mientras dure la visita y las del puesto en curso DEBEN guardarse (FR-054).
- **FR-020d**: Al volver a la zona aprobada, el puesto aprobado DEBE verse encendido y su torre DEBE mostrar el camino aprobado con la bandera izada; volver a escalar y aprobar otra cima DEBE seguir la regla de cambio de 006/FR-046 (FR-011).

**Zona 3 · Audiencia (plaza de conversaciones)**

- **FR-021**: La IA DEBE crear entre 4 y 6 personas posibles a partir del nicho y la fuente de ingreso aprobados, descritas como personas concretas, no como categorías (004/FR-023).
- **FR-022**: Cada persona DEBE llevar un globo con su problema o su deseo, y al hablarle PIX DEBE mostrar su ficha corta: edad, país, qué busca y cuánto puede gastar.
- **FR-023**: Las personas que el nicho aprobado puede ayudar de verdad DEBEN iluminarse, con una frase de PIX que diga por qué. Iluminar NO DEBE elegir a nadie.
- **FR-024**: El jugador DEBE llevar a la cápsula una persona principal y PUEDE llevar una secundaria; NUNCA más de dos (D67). Antes de aprobar DEBE poder sacar, cambiar o reordenar las personas de la cápsula.
- **FR-025**: "Aprobar" NO DEBE estar disponible sin una persona principal en la cápsula.
- **FR-026**: El jugador DEBE poder describir su propia persona en una terminal "Otra persona"; esa persona DEBE tratarse igual que las demás.
- **FR-027**: La pieza audiencia DEBE guardar, para la principal y la secundaria si la hay, los campos que pide el prompt maestro: edad, sexo, países, intereses, problemas, deseos y poder adquisitivo. Los campos que la IA no pueda rellenar DEBEN quedar marcados como pendientes, no inventados.
- **FR-028**: La zona NO DEBE pedir mercados ni plataformas. La IA los deduce de la audiencia y el jugador los confirma ante el jefe (004/FR-036).

**Zona 4 · Tiempo disponible (balanza de la semana y torre)**

- **FR-029**: La zona DEBE ofrecer la balanza de la semana como ayuda para estimar ("No estoy seguro, ayúdame a estimarlo"): el jugador coloca bloques de su semana (al menos trabajo, familia, descanso y estudio) y la balanza muestra las horas libres (F01, preguntas rectoras).
- **FR-030**: Usar la balanza NO DEBE ser obligatorio.
- **FR-031**: Los bloques de la balanza NO DEBEN enviarse a la IA ni guardarse como pieza. Solo DEBEN servir para mostrar las horas libres y señalar el piso que mejor encaja.
- **FR-032**: La torre DEBE tener tres pisos: 2, 5 y 10 horas a la semana (D67). Cada piso DEBE mostrar la rutina que exige (publicaciones por semana y tiempo para grabar, editar y responder). Pisos y rutinas DEBEN ser fijos y venir del contenido, no de la IA (004/FR-026).
- **FR-033**: El jugador DEBE poder escribir otra cantidad de horas; el juego DEBE mostrarle la rutina del piso más cercano (004/FR-025).
- **FR-034**: La IA NO DEBE decidir ni sugerir por su cuenta el tiempo del jugador (especificación maestra, sección 4).
- **FR-035**: La pieza tiempo disponible DEBE guardar las horas a la semana y la rutina asociada.

**Zona 5 · Meta a 90 días (detector de metas)**

- **FR-036**: La zona DEBE mostrar metas posibles, buenas y trampa; las trampa (por ejemplo "hacerme viral" o "ser famoso") DEBEN venir del contenido y ser al menos dos (D67).
- **FR-037**: El detector DEBE comprobar cuatro criterios: tiene un número, tiene una fecha (90 días), cabe en el tiempo aprobado y va ligada a la fuente de ingreso aprobada. Una meta que falla alguno DEBE romperse y mostrar cuál falta; una que los cumple DEBE iluminarse.
- **FR-038**: La IA DEBE armar tres metas buenas con la fuente de ingreso, el nicho, la audiencia y el tiempo aprobados, una marcada como recomendada (especificación maestra, 3.5; 004/FR-028). El jugador DEBE poder elegir cualquiera.
- **FR-039**: El jugador DEBE poder escribir su propia meta y pasarla por el detector. Si el detector la rompe, PIX DEBE decir qué criterio le falta y el jugador PUEDE aprobarla igual; la tarjeta de aprobación DEBE mostrar los criterios que no cumple (D72).
- **FR-040**: Las metas trampa del contenido NO DEBEN poder aprobarse: existen solo para aprender a descartarlas (D67, D72).
- **FR-041**: Ninguna meta DEBE presentarse como resultado garantizado ni prometer ingresos (004/FR-029; F11, regla anti-garantías; D66).
- **FR-042**: La pieza meta a 90 días DEBE guardar el indicador (por ejemplo seguidores, publicaciones o ventas), el número, la fecha y la fuente de ingreso a la que va ligada.

**Dependencias y cambios**

- **FR-043**: Las dependencias DEBEN ser las de la spec 004: el nicho depende de la fuente de ingreso; la audiencia, del nicho; la meta, de la fuente de ingreso, el nicho y el tiempo; el tiempo, de ninguna (004/FR-030 a FR-033).
- **FR-044**: Cambiar una pieza DEBE dejar "por revisar", sin borrarlas, exactamente las piezas que dependen de ella, directa o indirectamente, y ninguna otra (D28, D52; 006/FR-046).
- **FR-045**: Una zona con su pieza por revisar DEBE indicarlo al entrar, mostrar la respuesta anterior y dejar confirmarla o elegir otra. Confirmarla DEBE pasar por la tarjeta de aprobación.

**IA, modo guía y respaldo**

- **FR-046**: Las opciones de la escalada, las personas y las metas buenas DEBEN pedirse por la IA directa cuando la cuenta la ofrece y, si no, por el modo guía (D37). En el modo guía, estas propuestas cuentan como "las opciones de cada puerta" de D38.
- **FR-047**: Toda respuesta de la IA, directa o pegada, DEBE validarse con la forma esperada; la que no la cumpla DEBE descartarse sin mostrarse y PIX DEBE ofrecer reintentar, sin mensajes técnicos (principio VI; 004/FR-040).
- **FR-048**: Si no hay IA de ningún tipo, cada zona DEBE poder terminarse: la zona 2 con las opciones de respaldo del contenido, "Escribir la mía" en cada piso o "Otro", la zona 3 con "Otra persona", la zona 4 entera y la zona 5 con metas de respaldo escritas en el contenido o con una meta propia.
- **FR-049**: Las peticiones de la IA DEBEN pedir de forma explícita evitar propuestas inapropiadas o dañinas y evitar promesas de resultados; el texto que vuelva DEBE pasar por el filtro de promesas antes de mostrarse (004/FR-040; D66).

**Privacidad y textos**

- **FR-050**: Lo que el jugador escribe o elige en estas zonas (puesto elegido, puestos visitados, subnicho o micro nicho propio, nicho propio, persona propia, horas, meta propia) DEBE salir del dispositivo solo por el canal de IA que el jugador usa: la IA directa o el texto que él mismo copia en el modo guía. Nunca DEBE enviarse a otro destino.
- **FR-051**: El texto de la IA y del jugador DEBE mostrarse siempre como texto, nunca interpretarse como formato o código de la página.
- **FR-052**: Todos los textos fijos de estas zonas (frases de PIX, notas de los puestos, opciones de respaldo de la escalada, rutinas, metas trampa, metas de respaldo) DEBEN basarse en F01 y revisarse contra la regla anti-garantías de F11 antes de publicarse.
- **FR-053**: Todo texto que vea el jugador DEBE estar en español y explicar la jerga la primera vez que aparece (por ejemplo "micro nicho") (004/FR-039).

**Guardado, arte y cierre**

- **FR-054**: Al recargar en mitad de una zona, el jugador DEBE volver a la entrada de esa zona con lo aprobado intacto; las propuestas de la IA ya recibidas en esa zona DEBEN conservarse para no pedirlas otra vez (D39).
- **FR-055**: Cada zona DEBE tener objetos reconocibles de su juego (puestos y torre de la escalada; plaza, personas y cápsula; balanza y torre; detector), con la dirección de arte de D41. Se generan dos modelos nuevos (torre del tiempo y detector) y se reutilizan la cápsula, la terminal y los visitantes de fondo (D68); en la escalada se reutilizan además la máquina genérica (puestos, con letrero e ícono de código), la máquina de recomendar, la plataforma, el portal, los visitantes (competidores) y el dron de spam, y la bandera y el mástil se hacen con código (D79; un modelo propio de puesto queda como pregunta Z2-4). El resto de objetos (balanza, personas, metas) se hace con formas de código o con esos modelos reutilizados. Mientras no estén sus modelos, DEBEN verse formas simples y la zona DEBE poder jugarse (006/FR-039).
- **FR-056**: Tras aprobar la zona 5, la plaza central DEBE quedar abierta y PIX DEBE anunciar que llega el jefe del mundo (006/FR-022). El jefe (pelea, revisión, mercados y plataformas, cierre del mundo) NO entra en esta feature: va en su propia especificación, justo después (D70).

### Key Entities

- **Puesto de nicho**: uno de los nueve nichos oficiales como objeto de la zona 2. Tiene nombre corto, nombre oficial, nota, lecturas de interés y competencia, y su torre. No es una chispa ni una pieza.
- **Torre de la escalada**: piso base (el nicho principal), plataformas de subnicho, plataformas de micro nicho y cima con bandera. Se rehace al subir a otro puesto.
- **Opción de la escalada**: subnicho o micro nicho de la IA, del respaldo del contenido o del jugador. Tiene nombre, nivel de competencia (o "sin medir"), ventaja, riesgo, si es la recomendada de su tanda y, en micro nicho, etiqueta pública sugerida.
- **Tanda**: tres opciones de un piso que se muestran a la vez; cada piso guarda su historial de tandas vistas.
- **Nicho** (pieza): nicho principal, subnicho, micro nicho, etiqueta pública, ventaja y riesgo. Depende de la fuente de ingreso.
- **Persona posible**: propuesta de la IA o del jugador. Tiene globo (problema o deseo), ficha corta y los campos del prompt maestro, y si el nicho la ilumina.
- **Cápsula**: donde el jugador reúne una persona principal y, como mucho, una secundaria antes de aprobar.
- **Audiencia** (pieza): persona principal y secundaria opcional. Depende del nicho.
- **Bloque de la semana**: horas que el jugador coloca en la balanza. Se queda en el dispositivo y no es pieza.
- **Piso de la torre**: 2, 5 o 10 horas a la semana con la rutina que exige. Contenido fijo.
- **Tiempo disponible** (pieza): horas a la semana y su rutina. No depende de nada.
- **Meta posible**: buena o trampa, con los criterios del detector que cumple. Las trampa y las de respaldo son contenido fijo; las buenas las arma la IA.
- **Detector de metas**: comprueba número, fecha, tiempo y fuente de ingreso.
- **Meta a 90 días** (pieza): indicador, número, fecha y fuente de ingreso ligada. Depende de fuente de ingreso, nicho y tiempo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Una persona sin conocimientos previos termina cada zona (acción principal y aprobación) en menos de 5 minutos.
- **SC-002**: Una persona sin conocimientos previos completa las cinco zonas del Mundo 1 en una sola sesión de menos de 30 minutos, sin contar al jefe (004/SC-001).
- **SC-003**: El 100 % de las piezas de las zonas 2 a 5 queda fijada solo al pulsar "Aprobar" (prueba automática, principio IV).
- **SC-004**: En el 100 % de los casos probados, cambiar una pieza deja por revisar exactamente las piezas que dependen de ella y ninguna otra (prueba automática; 004/SC-006).
- **SC-005**: Con la IA directa desactivada, el 100 % de las zonas se completa con el modo guía, y también solo con respuestas propias y contenido de respaldo (prueba automática con la IA de demostración apagada).
- **SC-006**: En el 100 % de las pruebas, los bloques de la balanza no aparecen en ninguna petición a la IA (prueba automática).
- **SC-007**: Ningún texto fijo de estas zonas contiene una promesa de ingresos o resultados (revisión de seguridad antes de publicar).
- **SC-008**: Al menos 8 de cada 10 personas de prueba pueden decir su micro nicho y por qué es más fácil destacar en él que en el nicho principal.
- **SC-009**: Al menos 7 de cada 10 personas de prueba dicen que las personas de la plaza tenían que ver con su nicho.
- **SC-010**: Al menos 8 de cada 10 personas de prueba reconocen una meta trampa y dicen qué le falta.
- **SC-011**: Al entrar en una zona, el jugador puede moverse y usar sus objetos de inmediato, aunque los modelos de esa zona aún no hayan cargado.

## Assumptions

- Se construye sobre la base 3D publicada (spec 006) sin cambiar el motor: cada zona nueva es contenido más el juego propio de la zona (D53).
- Los identificadores de las zonas son los ya acordados: `niche`, `audience`, `timeAvailable` y `goal90Days` (006, contrato de eventos).
- Las lecturas de los nueve puestos se escriben una vez en el contenido, con niveles relativos, y las revisa el PM contra F01. No se investiga en internet (F01, sección 14; 004, supuestos). El nivel de competencia de cada opción de la escalada lo estima la IA como orientación; el de las opciones de respaldo sale de una regla fija del contenido.
- La geometría de la torre (alturas, distancias de salto y tamaños) es la de la maqueta aprobada, trasladada fuera de la plataforma de la zona; la zona 2 no cambia de tamaño ni se mueven sus puentes.
- Las metas de respaldo de la zona 5 son plantillas del contenido por fuente de ingreso y piso de tiempo, que el juego rellena con lo aprobado. No son de la IA.
- El dato útil que PIX cuenta mientras la IA trabaja sale de F01, como en la base.
- Los modelos que ya existen (cápsula, terminal, visitantes de fondo, plataformas) pueden reutilizarse en estas zonas.
- El juego se usa sobre todo con el teléfono en vertical (006).

## No-objetivos de esta feature

- NO se construye la pelea ni la revisión del jefe del Mundo 1: va en su propia especificación (D70).
- NO hay zona propia para mercados, plataformas ni restricciones estratégicas: se confirman ante el jefe (004/FR-036).
- NO se investigan tendencias ni saturación en internet.
- NO hay más de un nicho ni más de dos personas en la audiencia.
- NO hay minijuegos por opción en las zonas 2 a 5 (D67).
- NO se define concepto, nombre ni biografía (Mundos 2 y 3).
- NO se usan las chispas para comprar nada (D48).

## Dependencias

- Requiere: base 3D (spec 006, publicada), zona 1 de fuente de ingreso aprobada como pieza de entrada, y las reglas de piezas, dependencias y "por revisar" (specs 002 y 004).
- Enmienda: la forma de las puertas 2 a 5 de la spec 004, su supuesto de tiempo semanal (D67) y la elección de intereses (D71).
- La usan: el jefe del Mundo 1 (feature 3) y los Mundos 2 y 3.

## Preguntas para el dueño

**Respondidas el 2026-11-28:** el dueño aprobó las cinco recomendaciones del PM. Quedan registradas como D68 (pregunta 1, opción b), D69 (pregunta 2), D70 (pregunta 3), D71 (pregunta 4) y D72 (pregunta 5), y la aprobación de la spec como D73. Se conserva abajo el texto de las preguntas como referencia.

1. **Modelos 3D de las zonas y su costo en Magnific** (FR-055). Hay que decidir cuántas piezas nuevas se generan. Como referencia, las seis máquinas de la zona 1 costaron unos 1.000 créditos cada una. Opciones:
   - (a) todas nuevas: radar, yunque, figuras de la plaza, balanza, torre y detector (unos 6.000 a 7.000 créditos);
   - (b) mezcla: reutilizar cápsula, terminal y visitantes que ya existen y generar solo radar, torre y detector (unos 3.000 a 3.500);
   - (c) solo formas hechas con código, sin costo.
   **Recomendación del PM:** (b), que da a cada zona su objeto principal y reutiliza lo que ya está.
2. **Frases de PIX a grabar con la voz de Norah** (FR-003, FR-004). Calculo entre 30 y 40 frases fijas para las cuatro zonas: presentaciones, explicación de cada objeto, metas trampa rotas y avisos de aprobación. Por lo gastado antes (entre 20 y 35 créditos por frase), serían unos 800 a 1.400 créditos. **Recomendación del PM:** grabarlas todas, para que PIX suene igual que en la zona 1. Lo que escribe la IA sigue con voz del dispositivo o texto (D60, D66).
3. **El jefe del Mundo 1** (FR-056). El Generalista (D44) en 3D, la confirmación de mercados y plataformas y el cierre del mundo con la cápsula encendida: ¿entran en esta feature o en una especificación propia? **Recomendación del PM:** especificación propia, justo después de esta. Es la feature 3 (pelea y revisión del validador) adaptada a 3D, y mezclarla aquí agranda mucho la entrega. Esta feature terminaría con el puente a la plaza abierto y PIX anunciando al jefe.
4. **Intereses del jugador** (spec 004, FR-010 a FR-013). La spec 004 pide elegir de 3 a 5 intereses antes de la primera puerta, y la base 3D no lo tiene. ¿Las señales que el jugador recoge en la zona 2 reemplazan esa elección? **Recomendación del PM:** sí. Las señales cumplen el mismo papel (darle contexto a la IA) jugando, y así no se añade un cuestionario al inicio. Habría que enmendar la spec 004 en esos cuatro requisitos.
5. **Meta propia que el detector rompe** (FR-039). La spec 004 permite aprobar un objetivo ambicioso escrito por el jugador, y el diseño dice que las metas vagas "se rompen". ¿Se puede aprobar una meta propia que no pasa el detector? **Recomendación del PM:** sí, con el aviso de PIX sobre lo que le falta. El jugador decide (principio I) y el jefe la señalará en la revisión (D29). Las metas trampa del contenido nunca se pueden aprobar.

## Preguntas de la zona 2 rediseñada (2026-11-30, D77 a D79)

Pendientes del dueño. Cada una lleva la recomendación del PM. Hasta que se respondan, los requisitos marcados *Propuesto* no se programan.

- **Z2-1. Caídas dentro de la torre** (FR-020a). En la escalada, bajar dejándose caer es la forma de probar otro camino. Si cada caída quitara el 25 % de las chispas (D48), el jugador evitaría explorar. **Recomendación:** dentro de la torre, caer no quita chispas ni cuenta para la ayuda; el dron de spam del piso base sí sigue D49.
- **Z2-2. Contexto de la IA sin señales** (FR-013, enmienda D71). Las señales desaparecen con el radar. **Recomendación:** la IA recibe la fuente de ingreso, el puesto elegido y, en micro nicho, el subnicho elegido; "Recomiéndame" usa además los puestos que el jugador visitó en esa visita, sin guardarlos. Se registraría como enmienda de D71.
- **Z2-3. "Nombre público" o "etiqueta pública" en la bandera** (FR-018). La maqueta dice "Nombre público", pero en el Mundo 3 el jugador elige el nombre del influencer y puede confundirse. **Recomendación:** "Etiqueta pública" en la tarjeta (es el término de la pieza y la frase ya grabada `niche.publicLabel` sirve tal cual).
- **Z2-4. Modelo de los puestos** (FR-055). **Recomendación:** empezar sin gasto con la máquina genérica (`maquina.glb`) repetida nueve veces, con letrero, color e ícono de código por nicho; si al verla no convence, generar un modelo propio de puesto (una sola pieza reutilizada nueve veces, unos 1.000 a 1.150 créditos, precio exacto antes de generar).
- **Z2-5. Límite de tandas y modo guía** (FR-020b, US6 escenario 6). **Recomendación:** hasta cinco tandas nuevas por piso (quince opciones) y después repasar; en modo guía, una sola pregunta por piso que pide nueve opciones (tres tandas) para no copiar y pegar en cada tanda.
- **Z2-6. Voz de las frases nuevas** (FR-004). Hacen falta 14 frases nuevas de PIX para la escalada (1.612 caracteres) y 7 de la zona 2 quedan sin uso (contenido, sección 8). **Recomendación:** grabar las 14 (unos 320 a 350 créditos al precio de D75) y también las 9 notas de los puestos (880 caracteres, unos 175 créditos), para que PIX hable al acercarse a cada puesto como en la zona 1. Precio exacto antes de grabar.
