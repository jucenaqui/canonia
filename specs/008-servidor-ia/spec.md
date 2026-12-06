# Feature Specification: Servidor con IA por OpenRouter

**Feature Branch**: `claude/project-thread-0ix6j3`

**Created**: 2026-12-05

**Status**: Approved (2026-12-05, D103), con sus preguntas resueltas en D100 a D102.

**Numeración**: primera feature de la versión con servidor. Es la octava especificación escrita, por eso su carpeta es `008`.

**Input**: decisiones D93 (servidor propio con OpenRouter, IA gratuitas de base, IA mejor como mejora paga, modo guía de respaldo), D97 (alojamiento en Cloudflare), D98 (la IA va primero) y D99 (sin cuentas de jugador al principio). Se respetan D37 y D38 (modo guía), D39 (guardado en el navegador) y D65 (abrir el juego no avisa a terceros).

## Qué cambia

Hoy la IA llega al jugador de dos formas: la IA directa dentro de Claude (solo con algunas cuentas) o el modo guía (el jugador copia la pregunta en otra IA y pega la respuesta). Con esta feature aparece una tercera forma: el juego le pide la respuesta a un **servidor propio en Cloudflare**, y ese servidor se la pide a una **IA gratuita por OpenRouter**. El jugador no copia ni pega nada y no necesita cuenta en ninguna parte.

El juego sigue funcionando igual por dentro: las mismas operaciones de IA (opciones de cada puerta, revisión del jefe, porqué de una recomendación y ficha de "Otra") y la misma validación de cada respuesta. Solo se añade un adaptador nuevo detrás del puerto de IA que ya existe.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Jugar con IA sin copiar y pegar (Priority: P1)

Un jugador abre el juego fuera de Claude, desde su celular. En cada zona, las propuestas y la revisión llegan solas, como con la IA directa.

**Why this priority**: es el motivo de esta feature. Deja jugar a todos con IA, sin cuenta de pago y sin pasos extra.

**Independent Test**: abrir el juego en su dirección web, terminar una zona del Mundo 1 y comprobar que las opciones las escribió la IA del servidor, sin usar el modo guía.

**Acceptance Scenarios**:

1. **Given** el servidor y OpenRouter responden, **When** el jugador llega a una puerta, **Then** recibe opciones escritas por la IA sin copiar ni pegar nada.
2. **Given** la IA devuelve algo que no cumple la forma esperada, **When** el juego lo valida, **Then** lo descarta igual que hoy y vuelve a pedir o usa su respaldo.

### User Story 2 - Seguir jugando si la IA no responde (Priority: P1)

Se acabó el límite diario de IA gratuita, OpenRouter falla o no hay conexión. El jugador no se queda bloqueado.

**Why this priority**: las IA gratuitas tienen un límite diario para toda la cuenta y pueden desaparecer (D93).

**Independent Test**: simular el servidor caído o el límite agotado y terminar la zona con el modo guía.

**Acceptance Scenarios**:

1. **Given** el servidor responde que no hay IA disponible, **When** el jugador está en una puerta, **Then** el juego pasa al modo guía con un aviso corto y claro, sin perder nada de lo aprobado.
2. **Given** el servidor tarda más del tiempo máximo, **When** se cumple ese tiempo, **Then** el juego ofrece reintentar o pasar al modo guía.

### User Story 3 - Saber qué pasa con lo que escribo (Priority: P1)

Antes de usar la IA del servidor por primera vez, el jugador ve un aviso corto: qué se envía, a quién y que el juego no lo guarda.

**Why this priority**: lo que escribe el jugador sale de su teléfono hacia el servidor y hacia la IA (D93 pide avisar).

**Independent Test**: la primera vez que se usa la IA del servidor aparece el aviso; si el jugador no acepta, juega con el modo guía.

**Acceptance Scenarios**:

1. **Given** es la primera vez, **When** el juego va a usar la IA del servidor, **Then** muestra el aviso y espera la respuesta del jugador.
2. **Given** el jugador no acepta, **When** sigue jugando, **Then** usa el modo guía y puede cambiar de opinión desde la pausa.

### User Story 4 - El dueño controla el gasto (Priority: P2)

El dueño ve cuántos usos de IA hubo y sabe que nadie puede usar su clave de OpenRouter para otra cosa.

**Why this priority**: la clave es del dueño y cualquier abuso lo paga él o agota el límite diario de todos.

**Independent Test**: un pedido que no es una operación del juego, o que supera el límite por jugador, recibe un rechazo y no llega a OpenRouter.

**Acceptance Scenarios**:

1. **Given** alguien envía al servidor un texto libre para usarlo como chat gratis, **When** el servidor lo recibe, **Then** lo rechaza: solo acepta las operaciones del juego con su forma exacta.
2. **Given** un mismo origen hace demasiados pedidos seguidos, **When** supera el límite, **Then** el servidor le pide esperar.

### Edge Cases

- El modelo gratuito elegido desaparece de OpenRouter: el servidor prueba el siguiente de su lista y, si no queda ninguno, responde "no disponible".
- El jugador pierde la conexión a mitad de una respuesta: se trata como un fallo de IA, con la misma salida que hoy.
- Dentro de Claude, el juego sigue usando la IA directa y el modo guía. Desde ahí no se llama al servidor.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El juego MUST tener un adaptador de IA nuevo, "IA del servidor", que cumple el puerto de IA existente (`src/application/ports.js`) sin cambiar el dominio ni las zonas.
- **FR-002**: El servidor MUST aceptar solo las operaciones del juego (opciones de una puerta, revisión, porqué de una recomendación y ficha de "Otra"). Las instrucciones para la IA las arma el servidor con los datos recibidos; nunca acepta un texto libre para reenviarlo a la IA.
- **FR-003**: La clave de OpenRouter MUST vivir solo en el servidor, como secreto de Cloudflare. Nunca llega al navegador ni al repositorio.
- **FR-004**: El servidor MUST usar IA de OpenRouter que no guardan ni entrenan con los textos (gratuitas si las hay; si no, de pago muy baratas, D109), con una lista ordenada de modelos de respaldo. El dueño cambia la lista y los topes desde la página "Ajustes de IA" de su panel de administración, y el cambio se aplica al momento, sin volver a publicar (D108).
- **FR-005**: El juego MUST seguir validando cada respuesta como hoy. La IA nunca aprueba nada por el jugador.
- **FR-006**: Si el servidor no responde, responde con error o se acabó el límite, el juego MUST pasar al modo guía sin perder decisiones aprobadas.
- **FR-007**: El servidor MUST NOT guardar lo que escribe el jugador ni las respuestas de la IA. Solo cuenta usos y errores, sin texto.
- **FR-008**: El servidor MUST limitar los pedidos por origen y por día, y tener un tope diario total para proteger el límite de la cuenta.
- **FR-009**: El juego MUST mostrar el aviso de privacidad de la US3 antes del primer uso y guardar la respuesta del jugador en su navegador.
- **FR-010**: Abrir el juego MUST NOT avisar a terceros (D65). Al abrir, el juego solo consulta a su propio servidor si la IA está disponible, sin enviar datos del jugador (D107); lo que escribe el jugador solo se envía cuando usa la IA.
- **FR-012**: La página "Ajustes de IA" (`/admin/`) MUST permitir ver y cambiar la lista ordenada de modelos y los topes (por jugador, por conexión y total diario), y mostrar los usos de hoy. Es la primera parte del panel de administración (D95).
- **FR-013**: El panel y su API (`/api/admin/`) MUST quedar protegidos con Cloudflare Access: solo entra el correo del dueño, sin contraseñas guardadas por el juego. El servidor MUST verificar la firma del acceso en cada pedido de la API de administración.
- **FR-014**: Los ajustes MUST guardarse en la base D1. El servidor MUST rechazar modelos que no sean gratuitos y topes fuera de rango; si no hay ajustes guardados, usa los valores por defecto de `wrangler.toml`.
- **FR-011**: El código del servidor MUST quedar en una carpeta propia del repositorio, con pruebas, y MUST NOT incluir datos personales ni rutas locales del dueño.

### Key Entities

- **Pedido de IA**: operación del juego más sus datos (zona, piezas aprobadas, respuestas del jugador). No se guarda.
- **Lista de modelos**: modelos gratuitos de OpenRouter en orden de preferencia. La configura el dueño.
- **Contador de uso**: usos y errores por día, sin texto del jugador.
- **Consentimiento de IA**: lo que respondió el jugador al aviso, guardado en su navegador.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Un jugador sin cuenta termina la zona 1 del Mundo 1 con IA y sin copiar ni pegar.
- **SC-002**: Con el servidor apagado, el mismo jugador termina la zona con el modo guía y sin perder nada.
- **SC-003**: Un pedido con texto libre o con una operación desconocida nunca llega a OpenRouter (se comprueba con pruebas).
- **SC-004**: Buscar la clave de OpenRouter en el repositorio y en lo que recibe el navegador no da ningún resultado.
- **SC-005**: En condiciones normales, la respuesta de la IA llega en menos de 15 segundos.

## Preguntas resueltas por el dueño (2026-12-05)

1. **[Decidido]** (D100) **Dónde se juega la versión con servidor.** Una página publicada dentro de Claude solo puede conectarse a unos pocos sitios permitidos, así que el juego necesita su propia dirección web. Se publica también en Cloudflare, gratis, en una dirección del tipo `canonia.pages.dev`, que luego se puede volver instalable en el celular. Un dominio propio (por ejemplo `canonia.com`) cuesta unos 10 a 15 dólares al año y es opcional.
2. **[Decidido]** (D101) **Límite de las IA gratuitas.** Sin comprar créditos, OpenRouter da 50 usos gratuitos al día para toda la cuenta, lo que alcanza para muy pocos jugadores. Con una compra única de 10 dólares en créditos, el límite sube a 1.000 usos al día y se mantiene. Se compran esos 10 dólares cuando el juego se abra al público.
3. **[Decidido]** (D102) **IA que guardan lo que se les escribe.** Algunas IA gratuitas solo se pueden usar si se acepta que guarden los textos y los usen para entrenarse. No se acepta: se usan solo las que no guardan, aunque haya menos para elegir.

## Assumptions

- **[Propuesto]** Cada jugador se identifica ante el servidor solo por un número al azar guardado en su navegador, para los límites de uso. No es una cuenta y no lleva datos personales.
- **[Propuesto]** El tiempo máximo de espera de una respuesta es de 30 segundos.

## No-objetivos de esta feature

- Panel real de anuncios (siguiente feature, D98).
- Cuentas de jugador, guardado en el servidor y venta de mejoras (D99).
- IA mejor como mejora paga (llega con la venta de mejoras).
- App en tiendas.

## Dependencias

- Puerto de IA y validación de respuestas: `src/application/ports.js` y los flujos de zona.
- Modo guía (D37, D38) como respaldo.
- Cuenta de Cloudflare y cuenta de OpenRouter del dueño. Las crea el dueño y pone la clave él mismo.
