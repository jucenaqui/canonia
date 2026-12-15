# Feature Specification: Panel de anuncios

**Feature Branch**: `claude/project-thread-2c0wsh`

**Created**: 2026-12-10

**Status**: Approved (2026-12-10, D118), con sus preguntas resueltas.

**Numeración**: segunda feature de la versión con servidor (D98).

**Input**: decisiones D93 (publicidad paga vendida directo a marcas), D94 (pantallas en el juego), D95 y D96 (panel, tamaño y enlace), D97 (Cloudflare), D98 (orden: IA, luego anuncios), D99 (panel solo del dueño), D108 (panel detrás de Cloudflare Access), D115 (pantallas libres y sin tope) D116 (maqueta del editor aprobada: https://claude.ai/artifact/GkX4mv6dd4cVtsib23yhtf) y D117 (sonido solo al ampliar). Se respeta D65 (abrir el juego no avisa a terceros).

## Qué cambia

Hoy las pantallas de publicidad son un prototipo: están fijas en el código, solo en la sala y la zona 1, con marcas inventadas y solo se ven con `?anuncio=1`. Con esta feature el dueño sube los anuncios reales y ubica las pantallas desde el panel de administración (`/admin/`), y el juego las lee de su propio servidor al cargar. Cambiar un anuncio o una pantalla no exige publicar una versión nueva del juego.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Subir un anuncio (Priority: P1)

El dueño cierra un trato con una marca y sube su anuncio: marca, imagen o video corto (puede traer sonido), texto del botón, enlace https y fechas de inicio y fin.

**Why this priority**: sin anuncios no hay nada que mostrar ni que cobrar (D93).

**Independent Test**: subir un anuncio con imagen y otro con video desde `/admin/` y verlos en la biblioteca con su vista previa.

**Acceptance Scenarios**:

1. **Given** el dueño está en la biblioteca, **When** sube una imagen o un video válidos con su marca y fechas, **Then** el anuncio queda guardado y se ve su vista previa.
2. **Given** el archivo pesa demasiado, no es imagen o video, o el enlace no es https, **When** intenta guardarlo, **Then** el panel lo rechaza con un aviso claro.
3. **Given** un anuncio llegó a su fecha de fin, **When** el juego carga, **Then** ese anuncio ya no aparece en ninguna pantalla.

### User Story 2 - Ubicar pantallas en un lugar (Priority: P1)

El dueño elige un lugar (la sala o una zona), agrega las pantallas que quiera y las ubica como en la maqueta aprobada: pared (norte, sur, este u oeste), lugar en la pared (izquierda, centro o derecha), correrla de a 1 m, altura y ancho. Ve el resultado en 3D, desde arriba, en general y como jugador al entrar.

**Why this priority**: es la decisión D115: quien configura valida dónde queda mejor.

**Independent Test**: en la zona 3, agregar cuatro pantallas en tres paredes, guardar y verlas en el juego en esas posiciones.

**Acceptance Scenarios**:

1. **Given** un lugar sin pantallas, **When** el dueño agrega una, **Then** aparece en la pared de enfrente de la entrada, al centro, mirando hacia dentro.
2. **Given** una pantalla tapa un objeto del lugar o queda sobre la entrada, **When** el dueño la mueve ahí, **Then** el panel lo avisa en rojo, pero deja guardar.
3. **Given** el dueño agrega muchas pantallas, **When** guarda, **Then** no hay un máximo por lugar.

### User Story 3 - Elegir qué anuncios rotan en cada pantalla (Priority: P1)

En cada pantalla el dueño marca qué anuncios rotan, cada cuántos segundos y si está encendida.

**Independent Test**: poner dos anuncios a 7 segundos en una pantalla y comprobar en el juego que alternan.

**Acceptance Scenarios**:

1. **Given** una pantalla con dos anuncios vigentes, **When** el jugador la mira, **Then** alternan al ritmo elegido.
2. **Given** una pantalla apagada o sin anuncios vigentes, **When** el juego carga, **Then** esa pantalla no aparece.

### User Story 4 - El jugador ve los anuncios (Priority: P1)

El jugador ve las pantallas guardadas en cada lugar, con la etiqueta "Publicidad". Al tocar una se amplía; solo el botón del anuncio ampliado lleva al sitio de la marca, con el aviso "Vas a salir de Canonia" (D96).

**Independent Test**: abrir el juego publicado sin `?anuncio=1` y ver los anuncios guardados.

**Acceptance Scenarios**:

1. **Given** el servidor responde, **When** el juego carga, **Then** muestra las pantallas tal como se guardaron.
2. **Given** el servidor no responde o no hay pantallas, **When** el juego carga, **Then** el juego funciona igual, sin pantallas y sin errores a la vista.

### Edge Cases

- Un lugar cambia de forma en una versión futura: las pantallas guardan pared, lugar en la pared, corrimiento y altura, no coordenadas sueltas, así que siguen la nueva forma.
- La sala es redonda: sus cuatro paredes son cuatro lados del círculo, como en la maqueta.
- Un video no carga en el teléfono: la pantalla muestra la imagen de portada del anuncio.
- El jugador está dentro de Claude: el juego no puede llamar a su servidor; se ven sin anuncios.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El panel `/admin/` MUST tener una sección "Anuncios" con la biblioteca (crear, editar, apagar y borrar anuncios) y el editor de pantallas por lugar de la maqueta aprobada (D116).
- **FR-002**: Cada anuncio MUST tener marca, archivo (imagen o video corto, con imagen de portada; el video puede traer sonido), texto del botón, enlace https opcional, fecha de inicio y fecha de fin.
- **FR-003**: Cada pantalla MUST guardar lugar, pared, lugar en la pared, corrimiento en metros, altura, ancho (por defecto 6,4 m), anuncios que rotan, segundos y encendida o apagada. Sin máximo por lugar (D115).
- **FR-004**: El editor MUST mostrar el lugar en 3D fiel al juego: la misma forma, medidas, modelos y objetos que arma el juego para ese lugar, y la pantalla con su tamaño real, para que lo que se ve en el editor sea lo que se ve al jugar (D118). MUST avisar cuando una pantalla tapa un objeto o la entrada.
- **FR-005**: El juego MUST pedir al cargar la lista pública de pantallas y anuncios vigentes a su propio servidor (`/api/anuncios`), sin enviar datos del jugador (D65), y dibujarlas según FR-003. Reemplaza las posiciones fijas de `decor.js`.
- **FR-006**: Las pantallas del juego MUST cumplir D94 y D96: etiqueta "Publicidad", marco de luz, legibles por ambos lados, ampliar al tocar, enlace solo desde el botón con el aviso de salida, y se desvanecen si tapan al avatar como los letreros.
- **FR-013**: Cada pantalla MUST guardar también su forma (`pared`, `portico` sobre el puente de salida del lugar, `cinta` a lo largo del borde de la pared elegida, `totem` de pie en el suelo), su distancia desde la pared (0 a 8 m) y sus giros Y (-45° a 45°) y X (-30° a 30°). El panel MUST permitir cambiarlos y el editor y el juego MUST dibujarlos igual (D124).
- **FR-012**: En las pantallas del mundo el video MUST ir siempre mudo. Al ampliarlo, MUST sonar con un botón para silenciarlo, y la música y la voz de PIX MUST bajar mientras está ampliado y volver al cerrarlo (D117).
- **FR-007**: Si `/api/anuncios` falla, tarda más de 5 segundos o no hay nada vigente, el juego MUST seguir sin pantallas.
- **FR-008**: La sección y su API (`/api/admin/anuncios`) MUST quedar protegidas con Cloudflare Access como el resto del panel (D108).
- **FR-009**: El servidor MUST validar todo lo que guarda: tipos y tamaño de archivo, enlaces solo https, rangos de altura, ancho y segundos.
- **FR-010**: Sin rastreo: el juego no cuenta vistas ni toques por jugador y no añade datos al enlace de la marca (D65, D96).
- **FR-011**: Se quita el interruptor `?anuncio=1`: los anuncios se ven cuando el servidor los tiene.

### Key Entities

- **Anuncio**: marca, archivo y portada, texto del botón, enlace, fechas, encendido.
- **Pantalla**: lugar, pared, lugar en la pared, corrimiento, altura, ancho, anuncios, segundos, encendida.
- **Lugar**: sala o zona, con su forma, entrada y objetos principales (vienen del juego, no se editan en el panel).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El dueño sube un anuncio y lo ubica en una zona en menos de 5 minutos, y aparece en el juego publicado al recargar, sin una versión nueva.
- **SC-002**: Con el servidor de anuncios caído, el juego carga y se juega igual.
- **SC-003**: Una pantalla guardada se ve en el juego en la misma pared, lugar y altura que en el editor.
- **SC-004**: Abrir el juego no hace pedidos a ningún sitio fuera de su propio dominio.

## Preguntas resueltas por el dueño (2026-12-10, D118)

1. **[Decidido]** Las imágenes y videos se guardan en Cloudflare R2 (gratis hasta 10 GB), en la misma cuenta.
2. **[Decidido]** Tamaño máximo: imagen hasta 1 MB; video hasta 8 MB y 15 segundos.
3. **[Decidido]** La vista 3D del editor es fiel al juego (mismos modelos y medidas), no formas simples.
4. **[Decidido]** No se cuentan vistas por ahora (FR-010).

## No-objetivos de esta feature

- Cuentas de jugador y venta de mejoras (D99).
- Red de anuncios automática (plan B de D93).
- Cobro a las marcas dentro del panel.

## Dependencias

- Servidor de la spec 008 (Cloudflare Pages Functions, D1, Access).
- Pantallas del prototipo: `src/presentation/world3d/ad-screen.js`, `ad-math.js`, `decor.js`.
- Forma, entrada y objetos de cada lugar: `src/content/world-1/layout.js`.
