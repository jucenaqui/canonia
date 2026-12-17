# Canonia — Especificación del juego didáctico sobre AI Influencer Factory

**Versión:** borrador 0.2 · 2026-11-16 · revisada el 2026-12-16
**Estado:** en construcción. Lo cerrado lleva la marca **[Decidido]** con su número de decisión; el resto sigue propuesto o abierto. El estado del trabajo está en `ESTADO.md`.
**Nombre del juego:** Canonia **[Decidido]**. Subtítulo: "Crea tu influencer" **[Decidido]** (D131).

Cada punto lleva una marca:

- **[Decidido]** lo dijo el dueño del proyecto.
- **[Propuesto]** es una recomendación pendiente de aprobar.
- **[Abierto]** falta definirlo.

---

## 1. Qué es

**[Decidido]** Un juego didáctico de plataformas por mundos. El jugador recorre los mundos, gana puntos, sube de nivel y desbloquea habilidades. Al terminar el último mundo tiene un influencer virtual completamente creado, listo para trabajar en redes sociales.

**[Decidido]** La base de contenido es AI Influencer Factory Portable v1.0.2 (Sistema 00 + fases F01–F13). El jugador pasa por todas las etapas.

**[Decidido]** El juego no termina al crear el influencer. Después viene una etapa de cursos, capacitaciones y diplomados para seguir creciendo con el influencer ya creado.

**[Propuesto]** Personaje, mundos, arte y música propios. Se toma el género de plataformas, no un juego existente.

## 2. Para quién

**[Decidido]** Cualquier persona sin conocimientos previos que quiera crear su influencer para redes sociales (Instagram y otras): nicho, micronicho y todo lo necesario para crear contenido.

**[Decidido]** (D41) El público es adulto. El tono, los textos y el arte no deben verse infantiles.

**[Decidido]** La primera versión cubre solo el influencer virtual. La marca personal de una persona real queda como segundo modo, porque cambia la identidad visual (F06) y la producción con IA (F10).

## 3. Objetivos

**[Decidido]** Dos objetivos con el mismo peso:

1. Que el jugador aprenda.
2. Que el jugador salga con el influencer hecho.

**[Decidido]** Tiene que ser divertido, no un formulario disfrazado.

## 4. Mecánica

**[Decidido]** Plataformas clásico (caminar, saltar, esquivar, enemigos) con un mapa de mundos como centro de navegación.

**[Decidido]** (D46) El juego pasa a un **mundo 3D abierto con la cámara detrás del personaje**: el jugador camina en todas direcciones, salta y explora, en lugar de avanzar de izquierda a derecha. Se mantienen las puertas de decisión, los jefes, el mapa de mundos, PIX y el resto de las reglas de esta sección. Cómo se construye quedó decidido en D50: three.js como herramienta 3D, se conserva todo el juego salvo la presentación del mundo, arte 3D generado con IA, y la especificación del motor es `specs/006-motor-3d/spec.md`.

Reglas de diseño **[Propuesto]**:

- ~~**Puertas de decisión.** Dentro de cada nivel hay puertas que detienen la acción y abren el reto de la fase (elegir, comparar, escribir, aprobar).~~ *Enmendado por D47.*
- **[Decidido]** (D47) **Decidir jugando: cada pregunta es una zona.** Cada pregunta de la fase es una zona pequeña dentro del distrito, donde el jugador explora y hace acciones que construyen la respuesta (encender una máquina, recoger intereses, llevar personas a su cápsula, subir a un piso, elegir un camino). PIX explica y la IA propone las opciones dentro de la zona. Al terminar, la respuesta se confirma con una aprobación explícita. Las preguntas de cada mundo siguen siendo las de D26. **[Decidido]** (D47) Las acciones concretas de cada zona se validan con una maqueta jugable antes de construirlas (Mundo 1: D51, D67, D77 a D79, D111 a D114).
- **Las decisiones nunca se toman por reflejo.** Ningún dato del influencer queda fijado por un salto. Todo lo que se vuelve definitivo pasa por una aprobación explícita, como exige la factoría.
- **Jefe de mundo = validador de la fase.** Para cerrar un mundo, el jugador presenta lo que creó y el validador de esa fase lo revisa.
- **Una mecánica nueva por mundo.** Cada mundo añade un elemento de juego ligado a su fase, para dar variedad sin construir 13 juegos distintos.
- **Fallar en la parte de habilidad no bloquea la creación.** Se puede reintentar sin perder lo ya decidido. Modo de ayuda para quien no es jugador.
- ~~**Controles táctiles simples:** izquierda, derecha y saltar.~~ *Enmendado por D46.*
- **[Decidido]** (D46, D50) **Controles táctiles:** palanca a la izquierda para moverse en todas direcciones, botón de saltar y botón de acción a la derecha, y deslizar el dedo por la escena para girar la cámara. En el ordenador, flechas o WASD, espacio para saltar, E para la acción, y Q y R para la cámara. Es el esquema de la maqueta que probó el dueño.

## 5. Mundos

**[Decidido]** (D01, D43) Un mundo por fase, en el orden de la factoría.

| Mundo | Fase | Lo que el jugador crea |
|---|---|---|
| 1 | F01 Fundamentos Estratégicos | Fuente de ingreso, nicho, audiencia, tiempo disponible, objetivo a 90 días |
| 2 | F02 Concepto | Concepto del influencer |
| 3 | F03 Biografía e Identidad | Nombre, identidad básica, biografía |
| 4 | F04 Personaje y Psicología | Personalidad y reglas de comportamiento |
| 5 | F05 Identidad de Marca | Posicionamiento y propuesta de valor |
| 6 | F06 Identidad Visual | Identidad física, estilo y referencias visuales |
| 7 | F07 Identidad Verbal y Voz | Cómo escribe y cómo suena |
| 8 | F08 Universo Narrativo | Mundos, relaciones, rutinas y continuidad |
| 9 | F09 Sistema de Contenido | Pilares, formatos y reglas editoriales |
| 10 | F10 Producción IA | Prompts, paquetes de producción y primeros activos |
| 11 | F11 Monetización | Rutas y secuencia de monetización |
| 12 | F12 Crecimiento | Metas, métricas y experimentos |
| 13 | F13 Consolidación | Perfil Maestro + Paquete Portable (mundo final) |

**[Decidido]** Cada mundo pide entre 3 y 5 decisiones, usando la profundidad mínima que la factoría define. Las especificaciones completas son demasiado largas para un principiante.

~~**[Decidido]** Tema visual: "Dentro del teléfono". Los mundos son el interior de una red social: plataformas hechas de publicaciones, corazones para recoger, trolls y notificaciones como enemigos, y el algoritmo como jefe.~~ Reemplazado por D41.

**[Decidido]** (D41) El mundo del juego es **The Influence Foundry**, la ciudad-fábrica del documento del dueño (`AI_Influencer_Factory_World_Spec_v1`): un núcleo central, PIX Central, conectado a distritos especializados. Se adopta su mundo, sus personajes y su dirección de arte, **no** su género: Canonia sigue siendo un juego de plataformas con puertas de decisión (D07), y la gestión, la economía y las cifras simuladas del documento no entran.

- **[Decidido]** PIX Central es el mapa de mundos: desde allí se entra a cada distrito.
- **[Decidido]** Personajes: **PIX** es el guía del jugador (explica, avisa los errores, acompaña). El **Avatar Smith** y la **Prompt Mechanic** son maestros de sus distritos.
- **[Decidido]** Se mantiene: el influencer acompaña al jugador como una silueta que gana rasgos en cada mundo.
- **[Decidido]** Dirección de arte, la del documento: futurista luminoso, premium, colorido y legible; personajes estilizados con proporciones semi-realistas y siluetas claras; blanco, cyan, violeta y acentos dorados; nada de cyberpunk oscuro ni suciedad industrial. El acabado debe ser llamativo y profesional. No debe parecerse a ninguna red social concreta.
- **[Decidido]** (D42) El documento y las imágenes de referencia son del dueño y se publican con la licencia del contenido (CC BY-SA). Están en `docs-entrada/03-influence-foundry.md` y `docs-entrada/influence-foundry/`.
- **[Decidido]** (D45) El arte se produce en dos pasos: primero se redibuja con código en la paleta y el estilo de The Influence Foundry; en paralelo, el dueño genera ilustraciones siguiendo el encargo de `docs/arte/encargo-ilustraciones.md`, y esas ilustraciones reemplazan al dibujo por código cuando estén.
- **[Decidido]** (D45) El protagonista que corre y salta es **el influencer del jugador**, que empieza como silueta y gana rasgos en cada mundo. PIX lo acompaña volando.
- **[Abierto]** Nombres de los distritos en español: el juego está en español (D23) y el documento los nombra en inglés.

**[Decidido]** (D43) Qué distrito es cada mundo. Los jefes o maestros "por definir" se deciden al especificar cada mundo:

| Mundo | Fase | Distrito | Maestro o jefe |
|---|---|---|---|
| 1 | F01 Fundamentos Estratégicos | PIX Central, el núcleo apagado que el jugador enciende | El Generalista (D44) |
| 2 | F02 Concepto | The Forge | Avatar Smith |
| 3 | F03 Biografía e Identidad | The Forge, con sello en The Vault | Avatar Smith |
| 4 | F04 Personaje y Psicología | The Forge, banco de personalidad | Avatar Smith |
| 5 | F05 Identidad de Marca | Brand Avenue | Por definir |
| 6 | F06 Identidad Visual | The Forge, cámara de cuerpo y rostro | Avatar Smith |
| 7 | F07 Identidad Verbal y Voz | The Forge, estación de voz | Avatar Smith |
| 8 | F08 Universo Narrativo | Simulation City | Por definir |
| 9 | F09 Sistema de Contenido | Content District | Por definir |
| 10 | F10 Producción IA | Prompt Garage | Prompt Mechanic |
| 11 | F11 Monetización | Brand Avenue y Deal Room | Por definir |
| 12 | F12 Crecimiento | Growth Tower | Por definir |
| 13 | F13 Consolidación | The Vault | Por definir |

**[Abierto]** Variación visual de cada mundo.

## 6. Progresión

**[Propuesto]** Dos cosas separadas:

- **Progreso del jugador:** puntos, niveles y habilidades. Mide lo que aprende. **[Decidido]** Las habilidades se ganan con validaciones superadas o cursos completados.
- **Inventario del influencer:** las piezas aprobadas en cada mundo (nicho, concepto, nombre, etc.). Es lo que se exporta al final.

**[Propuesto]** El premio final es real: el Perfil Maestro y el paquete portable, para continuar con cualquier IA usando "Continuar [Nombre Influencer]".

**[Decidido]** (D48) **Chispas.** Lo que el jugador recoge por el mundo son chispas. Cada cierto número de chispas, PIX desbloquea un consejo extra de creación de contenido; un consejo desbloqueado no se pierde nunca. Cada fallo cuesta un porcentaje de las chispas que se llevan, nunca todas.

**[Decidido, para más adelante]** (D48) **Creator Market.** Las chispas servirán como moneda para personalizar al influencer (ropa, escenarios, accesorios) en el Creator Market. Se diseña cuando el influencer tenga aspecto, a partir del Mundo 6 (identidad visual).

**[Decidido]** Niveles: uno por zona terminada (D92). Habilidades: poderes de movimiento, una por jefe (D91). **[Abierto]** Puntos de aprendizaje (aplazados a la feature de mapa y progreso, D36).

**[Decidido]** (D88, D91, D92, D126; Creator Market en D48) **Evolución del avatar.** Tres capas que no se mezclan: **rasgos** (cada pieza aprobada enciende un rasgo de luz en la silueta: en el Mundo 1, núcleo dorado por el ingreso, color del nicho, anillo de audiencia, brazaletes al ritmo del tiempo y estrella de la meta; al cerrar el mundo, luz completa y cápsula encendida), **habilidades** (una por mundo, como premio del jefe, nunca obligatorias) y **personalización** con chispas en el Creator Market desde el Mundo 6, donde la silueta se convierte en el cuerpo real. Habilidades de movimiento (D91) y un nivel por zona terminada (D92). **[Abierto]** Cómo se hace el cuerpo del Mundo 6 (el dueño lo dejó para cuando se especifique ese mundo, 2026-12-02). Detalle en `docs/diseno/evolucion-avatar.md`; maqueta en https://claude.ai/artifact/QoMSj2AcLbotdjMWdzwmV1

**[Decidido]** (D88) La forma de evolucionar es la **silueta de luz** que se enciende con cada pieza aprobada (opción A). Se descartan, tras compararlas, el traje que se arma, la escultura y la ropa por etapa. Habilidades y niveles quedaron decididos en D91 y D92; el cuerpo del Mundo 6 sigue **[Abierto]**.

**[Decidido]** (D110) Se programan ya las dos mejoras de más impacto del informe de jugabilidad (https://claude.ai/artifact/68jFZHyD4rguM4AB6g9Ugp): **jugar en los primeros 30 segundos** y **ver crecer al influencer en cada decisión**.

**[Decidido]** (D126, 2026-12-16) **Cómo se aplican.** (1) Primeros 30 segundos: al tocar "Entrar" el jugador ya se mueve por la sala; el aviso de IA del servidor (spec 008, FR-009) deja de salir al entrar y sale justo antes del primer uso de la IA, al llegar a la primera zona, sin enviar nada a la IA antes de la respuesta. (2) Silueta de luz en el juego: el protagonista actual (D90) lleva los rasgos de luz del Mundo 1 de la maqueta aprobada (núcleo dorado, color del nicho elegido, anillo de audiencia, brazaletes que laten según las horas, estrella de la meta y luz completa al cerrar el mundo), que se ven también al recargar la partida. Al aprobar una pieza hay un **momento de luz nueva** de unos 3 segundos que se salta tocando la pantalla: el avatar viaja como luz al punto de celebración de la zona (un sitio despejado, lejos de máquinas y torres), se ocultan los letreros flotantes, la cámara se acerca con el puente de salida de fondo, el avatar gira para mirarla, una columna de luz lo recorre, destella, el rasgo aparece grande con chispas doradas, sale el letrero "¡Nueva luz!" con el nombre del rasgo, suena una campanita, vibra el teléfono y PIX dice su frase con la voz de Norah (pedido del dueño del 2026-12-07: "no se nota mucho que cambió"). La tarjeta "Tu influencer" en la pausa queda en D127.

**[Decidido]** (D127, 2026-12-16) **Tarjeta "Tu influencer"** (maqueta aprobada: https://claude.ai/artifact/2jc8SKyn8zVf4jSqmAez9W). En la pausa todo queda igual y se añade, bajo "Seguir", un botón dorado "Tu influencer" (subtítulo "Mira tu luz y lo que llevas decidido", etiqueta "NUEVO" hasta abrirla la primera vez). La tarjeta, sobre el juego desenfocado, muestra: arriba "TU INFLUENCER", el nombre ("Sin nombre aún" hasta elegirlo en el Mundo 3), las chispas y el avatar real quieto con su silueta de luz; "Luz N de 5" con cinco barritas; una fila por rasgo (núcleo dorado · cómo gana dinero, color del nicho · nicho, anillo de audiencia · audiencia, brazaletes del ritmo · tiempo, estrella de la meta · meta) con lo que eligió el jugador o "por encender"; una franja de PIX con una frase de texto según el avance; y los botones "Seguir jugando" (cierra, también con Esc) y "Ver ficha" (abre la Ficha actual). Cabe sin desbordar en 390x844, botones de 48 px mínimo. No es la Ficha: la Ficha sigue igual.

## 7. Inteligencia artificial

**[Decidido]** El juego debe poder funcionar con la IA integrada o con la IA del propio jugador, y admitir tanto suscripción como API.

**[Decidido]** Orden de construcción: primera versión dentro de Claude; después, la versión con API. *La versión con servidor ya está en marcha (D98): IA por OpenRouter (spec 008) y panel de anuncios (spec 009), publicada en canonia.pages.dev (D100).*

**[Decidido]** (D93) La versión con servidor usa **OpenRouter** para poder usar cualquier IA (Claude, GPT, Gemini, Llama y otras), incluidas las gratuitas. El servidor del juego se conecta directo a OpenRouter con una clave que solo vive en el servidor. Cuidados: las IA gratuitas tienen un límite de usos diario para toda la cuenta, algunas guardan lo que se les escribe (hay que avisar al jugador o elegir las que no guardan) y pueden cambiar o desaparecer, por lo que el juego sigue validando cada respuesta. OpenClaw (agente personal) queda fuera por ahora: está pensado para una persona y no para muchos jugadores, y tiene acceso amplio a la máquina; podría usarse más adelante solo como ayudante de gestión del dueño, sin datos de los jugadores.

**[Decidido]** (D97) El servidor se aloja en **Cloudflare**: empieza en el plan gratuito y pasa al de pago (unos 5 dólares al mes) cuando el uso lo pida. Motivos: no se apaga por falta de uso, no hay máquina que mantener y guarda imágenes y videos de anuncios sin cobro por cada vista. Para no quedar atado, solo el adaptador que habla con el servidor conoce a Cloudflare.

**[Decidido]** (D98) Orden de construcción del servidor: primero la **IA por OpenRouter** (spec `008-servidor-ia`), después el **panel real de anuncios** (D95 y D96) y al final las **cuentas de jugador y la venta de mejoras**.

**[Decidido]** (D99) Al principio el jugador **no tiene cuenta**: su partida sigue guardada en su navegador (D39). Las cuentas llegan con la venta de mejoras. El panel de anuncios tendrá acceso privado solo para el dueño.

**[Decidido]** (D100 a D102) La versión con servidor se juega en su propia dirección web, publicada gratis en Cloudflare (un dominio propio es opcional); se compran una vez 10 dólares en créditos de OpenRouter al abrir el juego al público, para pasar de 50 a 1.000 usos gratuitos al día; y solo se usan IA que no guardan ni entrenan con lo que escriben los jugadores.

| Modo | Cómo funciona | Quién paga | Cuándo |
|---|---|---|---|
| Dentro de Claude, IA directa | El juego se publica como página dentro de Claude y usa la IA del plan del jugador, cuando su cuenta la ofrece | El jugador, con su suscripción | Primera versión |
| Dentro de Claude, modo guía | El juego arma la pregunta, el jugador la pega en cualquier IA (el chat de Claude, ChatGPT, Gemini u otra), pega la respuesta de vuelta y el juego la valida igual | Nadie: sirve con cuentas gratuitas | **[Decidido]** Primera versión (D37) |
| App propia con servidor | App independiente con servidor propio que llama a la IA por OpenRouter: IA gratuitas de base, IA mejores como mejora paga y modo guía como respaldo (D93) | El dueño del juego (créditos de OpenRouter; las IA gratuitas no cuestan pero tienen límite diario) | Segunda versión |

**[Decidido]** (D37) El juego usa la IA directa cuando la cuenta del jugador la ofrece y, si no, pasa al modo guía. La IA sigue siendo central en ambos casos: el jugador nunca crea su influencer sin ayuda de una IA.

**[Decidido]** (D38) En el modo guía pasan por la IA del jugador solo las opciones de cada puerta y la revisión del jefe.

**[Decidido]** (D39) Desde la versión jugable mínima, la partida se guarda sola en el almacenamiento del navegador del jugador, porque la app de Claude del teléfono recarga la página al volver de otra app. Exportar e importar la partida sigue siendo de la feature de guardado.

Restricciones confirmadas (2026-11-17):

- Con una cuenta gratuita de Claude, la página del juego no recibe la IA (prueba T004).
- Una app propia no puede usar la suscripción de Claude del jugador (Free, Pro o Max) ni ofrecer "iniciar sesión con Claude". Las apps de terceros usan claves de API, que se pagan por uso. Fuente: documentación legal de Claude Code.

## 8. Plataformas

**[Decidido]** Móvil y web. Se diseña primero para móvil y luego se adapta a web.

Desde D130 la primera versión es la página con servidor en canonia.pages.dev (no una app de tienda); la versión dentro de Claude queda como copia. *Desde D100 el juego también se juega en su propia dirección web (canonia.pages.dev).*

**[Abierto]** (D93) Cómo llega la versión con servidor al celular: página web que se instala en la pantalla de inicio (sin revisión de tiendas, solo la comisión del cobrador), app en Play Store y App Store (más visible, pero las tiendas cobran de 15 a 30 % de cada mejora vendida y hay revisiones y cuenta de desarrollador), o empezar con la página y pasar a tiendas después.

## 9. Después del juego

**[Decidido]** Con el influencer creado, el jugador accede a cursos, capacitaciones y diplomados para seguir creciendo.

**[Abierto]** Contenido, formato, certificación y si es gratis o de pago. El dueño del proyecto tiene más ideas pendientes de contar.

## 10. Alcance de la primera versión

**[Decidido]** La especificación cubre la visión completa, pero la primera versión construye solo los mundos 1 a 3 (nicho, concepto, nombre y biografía), con el servidor en Cloudflare (D97 a D100, D103) y publicada en canonia.pages.dev; la versión dentro de Claude se mantiene como copia (D130). Sirve para comprobar si el juego divierte y enseña antes de construir los otros diez mundos.

Fuera de la primera versión **[Decidido]** (enmendado por D130): app de tienda, modo marca personal, academia posterior al juego.

## 11. Modelo y forma de trabajo

**[Decidido]** Proyecto de código abierto, pensado para que otras personas lo extiendan y mejoren con el tiempo.

**[Decidido]** (D93, enmienda D11) Modelo de negocio: el juego gana dinero con **publicidad paga** (pantallas dentro del mundo del juego) y con la **venta de mejoras**. Ambas llegan con la versión con servidor, que permite cambiar anuncios sin sacar una versión nueva, tener cuentas de jugador y cobrar. Implica gastos (alojamiento del servidor, IA paga, comisiones de cobro) y obligaciones (política de privacidad, términos de uso y cuidado de los datos y pagos). Como el código es abierto, cualquiera puede copiarlo sin los anuncios. **[Abierto]** Qué mejoras se venden. *(Dónde y cómo se ven las pantallas quedó en D94, D115, D116 y D124; cuándo se construye el servidor, en D98.)* **[Decidido]** (D93) Los anuncios se venden **directamente** a marcas afines al público del juego (herramientas de IA, cursos, equipos, agencias): el dueño elige las marcas, cobra el precio completo, los anuncios se diseñan para verse parte del mundo y no se rastrea a los jugadores (respeta D65). Una red de anuncios queda solo como posible plan B para pantallas secundarias, si más adelante hay muchos jugadores y pantallas vacías.

**[Decidido]** (D94) Pantallas de publicidad: hasta 3 por lugar (sala y cada zona), mismo tamaño, imagen o video corto sin sonido, ampliables al tocarlas, sin rastreo (D65). Detalle en el registro de decisiones. *Enmendada por D115 (sin tope de pantallas, ubicadas desde el panel), D117 (el video suena al ampliarlo) y D124 (formas pared, pórtico, cinta y tótem).*

**[Decidido]** (D95) Panel de administración de anuncios según la maqueta aprobada; se construye con el servidor (D93). *Construido en la spec 009 (D118 a D122) y probado por el dueño (A024, 2026-12-11).*

**[Decidido]** (D96) Cada pantalla de anuncio tiene un tamaño configurable (el actual, 6,4 m, por defecto) y cada anuncio puede llevar un enlace al sitio de la marca, que se abre solo desde el botón del anuncio ampliado, tras el aviso "Vas a salir de Canonia". Detalle en el registro de decisiones.

**[Decidido]** Contribuciones económicas voluntarias, nunca obligatorias, como ingreso adicional. **[Abierto]** Por qué medio.

**[Decidido]** Repositorio público en GitHub, en la cuenta `jucenaqui`.

**[Decidido]** Se publica el juego y la factoría AIIF, sin el proyecto piloto. La factoría queda genérica: no enlazada a ningún influencer específico.

**[Decidido]** Licencias: MIT para el código y Creative Commons BY-SA para el contenido.

**[Decidido]** Se trabaja con Spec Kit (desarrollo guiado por especificación) desde el inicio, para dejar traza. Cada decisión se registra en este documento.

**[Decidido]** El archivo `ESTADO.md` guarda siempre el estado actual del proyecto, para poder retomarlo desde cualquier sesión sin depender del historial de un chat. Es regla canónica leer `ESTADO.md` y esta especificación antes de hacer cualquier cambio, y dejarlos al día al terminar. Las reglas están en `CLAUDE.md`.

## 12. Riesgos

- **Controles táctiles.** El plataformas clásico es el más exigente para alguien que no juega. Se mitiga con controles simples y modo de ayuda.
- **Ritmo.** Las respuestas de la IA tardan; hay que diseñar qué hace el jugador mientras espera.
- **Volumen.** Reducir cada fase a 3–5 decisiones sin perder lo esencial de la metodología.
- **Tamaño del proyecto.** Trece mundos, dos plataformas, varios modos de IA y una academia. Por eso la primera versión es pequeña.
- **Costos.** En la versión con servidor cada uso de una IA paga cuesta dinero, más el alojamiento. Se mitiga con IA gratuitas de base por OpenRouter y el modo guía como respaldo (D93); los ingresos por publicidad y mejoras deben cubrirlos.

## 13. Preguntas abiertas

Solo las que siguen abiertas; las resueltas están en el registro (sección 14).

1. Nombres en español de los distritos y variación visual de cada mundo (el distrito de cada mundo está en D43).
2. Cuentas de jugador y paso de la partida a otro dispositivo. El guardado en el navegador está en D39; las cuentas llegan con la venta de mejoras (D99).
3. Medio para las contribuciones voluntarias.
4. Las ideas pendientes para después del juego.
5. Cómo llega la versión con servidor al celular: página instalable o tiendas (D93, sección 8).
6. Qué mejoras se venden (D93, sección 11).
7. Cómo se hace el cuerpo del avatar en el Mundo 6 (sección 6).

## 14. Registro de decisiones

| # | Fecha | Decisión |
|---|---|---|
| D01 | 2026-11-16 | El juego es didáctico, de plataformas por mundos, y termina con un influencer virtual creado a partir de AIIF F01–F13. |
| D02 | 2026-11-16 | Público: personas sin conocimientos previos que quieren crear contenido en redes. |
| D03 | 2026-11-16 | Doble objetivo: aprender y salir con el influencer hecho. |
| D04 | 2026-11-16 | Móvil primero; web después. |
| D05 | 2026-11-16 | Después del juego hay cursos, capacitaciones y diplomados. |
| D06 | 2026-11-16 | IA: primera versión dentro de Claude; después, versión con API. |
| D07 | 2026-11-16 | Mecánica: plataformas clásico con mapa de mundos. *Enmendada por D46: mundo 3D abierto.* |
| D08 | 2026-11-16 | Primera versión: solo mundos 1 a 3. |
| D09 | 2026-11-16 | Primera versión: solo influencer virtual. |
| D10 | 2026-11-16 | Entre 3 y 5 decisiones por mundo. |
| D11 | 2026-11-16 | Proyecto de código abierto, con contribuciones económicas voluntarias. |
| D12 | 2026-11-16 | Repositorio público en GitHub (`jucenaqui`) y trabajo con Spec Kit desde el inicio. |
| D13 | 2026-11-16 | El juego se llama Canonia. |
| D14 | 2026-11-16 | Se publica juego + factoría AIIF sin el piloto; la factoría queda genérica, sin influencer específico. |
| D15 | 2026-11-16 | Licencias: MIT (código) y CC BY-SA (contenido). |
| D16 | 2026-11-16 | Tema visual: "Dentro del teléfono", con acabado llamativo y profesional. *Reemplazada por D41.* |
| D17 | 2026-11-16 | La copia pública de la factoría se limpió del piloto interno y de sus evidencias. |
| D18 | 2026-11-16 | `ESTADO.md` guarda el estado del proyecto; es regla canónica leerlo junto con esta especificación antes de cualquier cambio y mantenerlo al día. |
| D19 | 2026-11-16 | Arquitectura por capas robusta (dominio, aplicación, adaptadores, presentación). El "backend" de la primera versión es una capa interna, sin servidor. |
| D20 | 2026-11-16 | Desarrollo con subagentes en paralelo: PM, arquitecto, arquitecto de seguridad, frontend, backend y QA. Sus archivos se crean en el plan técnico. |
| D21 | 2026-11-16 | Los errores los explica un personaje del juego; el jugador nunca ve mensajes técnicos. |
| D22 | 2026-11-16 | Pruebas automáticas obligatorias de decisión e inventario. |
| D23 | 2026-11-16 | Juego en español; código en inglés. |
| D24 | 2026-11-16 | No se construye registro ni cuentas propias, ni generación de imagen o video en la primera versión. |
| D25 | 2026-11-16 | El nombre del influencer sigue el flujo completo de la especificación de nombramiento, con búsqueda real: guiada en el móvil (enlaces ya armados que el jugador revisa) y automática en la app de escritorio de Claude. Motivo: la IA de una página dentro de Claude no puede navegar. |
| D26 | 2026-11-16 | Aprobado el mapa de features: 8 features, puertas por mundo (5, 4 y 5), no-objetivos y orden de construcción (1, 2, 3 y 5 primero; después 4, 8, 6 y 7). Detalle en `docs-entrada/02-features.md`. |
| D27 | 2026-11-16 | *Motor reemplazado por la spec 006 (D50); se mantienen sin vidas, reaparecer cerca, ayuda tras tres fallos y tramos de 1 a 2 minutos.* Motor de plataformas: al fallar se reaparece cerca y sin vidas; los enemigos se vencen saltando encima; la ayuda se ofrece tras tres fallos en un tramo; cada tramo dura de 1 a 2 minutos. Detalle en `specs/001-motor-plataformas/spec.md`. |
| D28 | 2026-11-16 | *Forma de la puerta enmendada por D47 (zonas jugables).* Puertas de decisión: mini lección de una pantalla, tres tarjetas con una recomendada, y aprobación explícita. Al reabrir una pieza, las que dependían de ella se conservan y quedan por revisar. Durante la espera, un personaje muestra un dato útil. Detalle en `specs/002-puertas-decision-inventario/spec.md`. |
| D29 | 2026-11-16 | Jefe de mundo: pelea corta de plataformas y después revisión con los criterios del validador de la fase. El jefe avisa y el jugador decide; solo bloquea si falta una pieza o hay piezas por revisar. El mundo se cierra con la aprobación explícita del resumen, y la recompensa es ese resumen. Detalle en `specs/003-jefe-mundo-validacion/spec.md`. |
| D30 | 2026-11-16 | *Ambientación enmendada por D44; la elección de intereses, reemplazada por las señales de la zona 2 (D71).* Mundo 1 (Nicho): ambientado en la pestaña Explorar; el jefe es el Generalista y el Algoritmo se reserva para el jefe final del juego; antes de la primera puerta el jugador elige de 3 a 5 intereses con toques. Detalle en `specs/004-mundo-1-nicho/spec.md`. |
| D31 | 2026-11-16 | Enmienda a D25: la búsqueda del nombre es guiada para todos, en móvil y en escritorio. Motivo: dentro de Claude, el navegador de la app solo puede usarlo quien publicó la página, no los jugadores. La búsqueda automática queda para la versión con servidor. |
| D32 | 2026-11-16 | La versión jugable mínima incluye tres añadidos: mapa mínimo de un mundo, aviso de que el progreso no se guarda, y modo de demostración fuera de Claude. Detalle en `specs/005-version-jugable-minima/spec.md`. |
| D33 | 2026-11-16 | *"Sin dependencias" enmendado por D50 (three.js).* Aprobado el plan técnico de la versión jugable mínima: JavaScript en módulos sin compilación ni dependencias, cuatro capas más contenido, IA por la capacidad del entorno de Claude, pruebas con Node, seis subagentes. Detalle en `specs/005-version-jugable-minima/plan.md`. |
| D34 | 2026-11-16 | Se evaluó pasar ya a una app con servidor (búsqueda automática y guardado para todos). El dueño decidió mantener el orden de D06: primero dentro de Claude, después con servidor. Motivo: fuera de Claude la IA solo funciona por API de pago. |
| D35 | 2026-11-16 | Aprobada la lista de tareas de la versión jugable mínima: 82 tareas en 10 fases, empezando por una prueba técnica dentro de Claude. Detalle en `specs/005-version-jugable-minima/tasks.md`. |
| D36 | 2026-11-16 | Los puntos de aprendizaje se aplazan a la feature de mapa y progreso. La versión jugable mínima solo registra qué mini lecciones se completaron. |
| D37 | 2026-11-17 | La prueba T004 mostró que, con una cuenta gratuita de Claude, la página no recibe la IA. Además, un servidor propio no puede usar la suscripción del jugador. El dueño decide que la IA es central y debe llegar a todos: IA directa dentro de Claude cuando la cuenta la ofrece y, si no, modo guía (el jugador pega la pregunta en cualquier IA gratuita y trae la respuesta, que el juego valida igual). El modo guía entra en la primera versión. Se mantiene D34: sin servidor por ahora. |
| D38 | 2026-11-17 | En el modo guía solo pasan por la IA del jugador las tres opciones de cada puerta y la revisión del jefe. "Recomiéndame" usa la opción recomendada que ya viene con las opciones, y el comentario a la respuesta escrita se omite, porque nunca bloquea. Antes de ajustar el plan, se prueba el viaje de ida y vuelta en el teléfono con la página de prueba (T004b). |
| D39 | 2026-11-17 | T004b mostró que la app de Claude del teléfono recarga la página al volver de otra app, y que el almacenamiento del navegador sobrevive a la recarga. El dueño decide adelantar a la versión jugable mínima un guardado automático en el almacenamiento del navegador: se guarda al aprobar y antes de copiar una pregunta del modo guía, y al volver el juego reabre la misma puerta o la revisión del jefe. Si el navegador no deja guardar, el juego lo avisa. Exportar e importar siguen en la feature de guardado. |
| D40 | 2026-11-17 | El dueño aprueba el ajuste de la versión jugable mínima tras la prueba técnica (T005): modo guía (D37, D38) y guardado en el navegador (D39) en la spec, el contrato, el plan, el modelo de datos, la investigación y las tareas de 005 (95 tareas), con notas de enmienda en 002, 003 y 004. La Fase 0 queda cerrada; sigue la Fase 1. |
| D41 | 2026-11-17 | El dueño ve el arte provisional y las propuestas demasiado infantiles: el público es adulto. Comparte su documento "The Influence Foundry" (mundo, personajes y jugabilidad de gestión) e imágenes de referencia. Elige adoptar su **mundo, personajes y dirección de arte** manteniendo el juego de plataformas con puertas: PIX Central es el mapa, cada distrito es un mundo, PIX es el guía, el Avatar Smith y la Prompt Mechanic son maestros de distrito. Reemplaza el tema "Dentro del teléfono" (D16) y obliga a revisar la ambientación del Mundo 1 (D30). La gestión, la economía y las cifras simuladas del documento no entran. |
| D42 | 2026-11-17 | El documento "The Influence Foundry" y sus imágenes son del dueño, hechos con IA, y se publican en el repositorio con CC BY-SA. Entran como documento de entrada (`docs-entrada/03-influence-foundry.md`) con las imágenes en `docs-entrada/influence-foundry/`. La propuesta de distrito por mundo queda pendiente: el dueño quiere cambiarla. |
| D43 | 2026-11-17 | El dueño aprueba sin cambios el reparto de distritos por mundo de la sección 5: Mundo 1 en PIX Central; 2, 3, 4, 6 y 7 en The Forge; 5 en Brand Avenue; 8 en Simulation City; 9 en Content District; 10 en Prompt Garage; 11 en Brand Avenue y Deal Room; 12 en Growth Tower; 13 en The Vault. Los jefes marcados "por definir" se deciden al especificar cada mundo. |
| D44 | 2026-11-17 | Mundo 1 en PIX Central: "encender la fábrica". El núcleo empieza apagado; el jugador recorre anillos y pasarelas de luz, cada puerta resuelta enciende un sector y al cerrar el mundo se enciende la primera cápsula de su influencer. PIX enseña los controles y la primera puerta. El jefe sigue siendo el Generalista, rehecho como un holograma inestable de todos los temas mezclados: un influencer "sin forjar". Enmienda la ambientación de D30 y de la spec 004 (FR-004, FR-034, nuevos FR-041 y FR-042); las puertas no cambian. Nueva tarea T095. |
| D45 | 2026-11-17 | El dueño probó el tramo y vio que el aspecto no había cambiado: D41 a D44 estaban decididas pero sin dibujar. Decide producir el arte en dos pasos: redibujar ya con código en la paleta de The Influence Foundry y, en paralelo, generar él las ilustraciones con un encargo escrito; las ilustraciones reemplazan al código cuando lleguen. Decide también que el protagonista que corre es su influencer en silueta, con PIX volando a su lado. |
| D46 | 2026-11-24 | El dueño quiere mejorar el diseño con personajes en 3D. Se generó a PIX en 3D con Magnific como prueba y se publicó una maqueta jugable con tres vistas (de lado, en diagonal y mundo abierto). Tras probarla, el dueño elige el **mundo 3D abierto con cámara detrás**. Enmienda D07 (de "plataformas clásico" a plataformas en mundo 3D abierto) y los controles de la sección 4, y obliga a revisar D27 (motor), D33 (plan técnico sin dependencias), D45 (arte) y la spec 001. Quedan abiertos: la herramienta 3D, el destino del motor 2D actual, cómo se produce el arte 3D y el orden de trabajo. Maqueta: https://claude.ai/artifact/7XkP3mU9C9yEk7ufj6EQec |
| D47 | 2026-11-24 | El dueño quiere que cada fase y sus preguntas sean mundos pequeños donde se decide jugando. Aprueba la propuesta: cada pregunta de la fase es una zona del distrito con acciones que construyen la respuesta (Mundo 1: máquinas de ingreso, chispas de interés que dan los nichos, plaza de audiencia, torre del tiempo, camino de metas a 90 días), y cada respuesta se confirma con aprobación explícita. Enmienda D28 (la puerta como pantalla que detiene el juego con tres tarjetas) y obliga a revisar las specs 002 y 004. D26 no cambia. Se valida primero con una maqueta jugable. |
| D48 | 2026-11-25 | Chispas: lo que se recoge por el mundo son chispas y sirven para desbloquear consejos extra de PIX sobre creación de contenido (un consejo desbloqueado no se pierde). Cada fallo cuesta un porcentaje de las chispas, nunca todas. Queda decidido para más adelante usar las chispas como moneda del Creator Market para personalizar al influencer, a partir del Mundo 6. Reemplaza a los corazones de la feature 1. Cuántas chispas por consejo y qué porcentaje se pierde se fijan en el plan técnico (valor de partida: un consejo cada 10 chispas y un 25 % por fallo). |
| D49 | 2026-11-25 | Enemigos en el mundo 3D (dron de spam): tocarlo de lado o desde abajo empuja al personaje y cuenta como fallo (pierde el porcentaje de chispas de D48 y reaparece en el último sitio seguro); caerle encima lo vence, desaparece y vuelve a aparecer en su recorrido al cabo de un minuto. Mantiene la regla de D27 de vencer enemigos saltando encima, pero el enemigo vencido ya no queda vencido para siempre. Llevado a la spec 006 (historia 4, FR-023, FR-029 a FR-029b). |
| D50 | 2026-11-25 | El dueño aprueba la especificación del motor 3D y zonas de decisión (`specs/006-motor-3d/spec.md`), que reemplaza a la feature 1, con sus tres supuestos: three.js como herramienta 3D (primera dependencia externa; enmienda la regla "sin dependencias" de D33), se conserva todo el juego (dominio, aplicación, adaptadores, guardado, IA, modo guía, pantallas y pruebas) y solo se rehace la presentación del mundo, y el arte 3D se genera con IA (Magnific) y se comprime para el juego final. Resuelve las preguntas abiertas 10 a 13. Sigue el plan técnico. |
| D51 | 2026-11-25 | Zona de fuente de ingreso del Mundo 1: cada opción tiene una ficha detallada y un juego corto con decisiones y consecuencias (diseño en `docs/diseno/mundo-1-zonas.md`). El jugador puede elegir una opción directamente desde su ficha o probarla antes. Se usa una barra de confianza para mostrar las consecuencias en afiliados y patrocinios. La duración de los juegos (alrededor de un minuto o una versión larga) se decide tras probar las dos en la maqueta. |
| D52 | 2026-11-25 | Zona de fuente de ingreso: cada ficha trae dos ejemplos. La elección se puede cambiar después volviendo a la sala de máquinas; al aprobar el cambio, nicho, audiencia y objetivo a 90 días quedan "por revisar" sin borrarse (como D28). |
| D53 | 2026-11-25 | Orden de trabajo: primero se construye la base del juego 3D de verdad (motor, zonas con ficha, prueba, recomendación, aprobar y cambiar, guardado e IA), usando la zona de fuente de ingreso ya validada como modelo. Después se diseña y se llena cada fase por separado (zonas 2 a 5 del Mundo 1 y los mundos siguientes) como contenido. Se detiene el trabajo en maquetas de las demás zonas. Las reglas generales de las zonas pasan a la spec 006 (FR-041 a FR-048). |
| D54 | 2026-11-25 | El dueño aprueba el plan técnico de la base del juego 3D (`specs/006-motor-3d/plan.md`). Duración de los minijuegos: cada opción tiene dos ejemplos jugables, de un minuto en promedio cada uno (cierra la duración pendiente de D51). Se comprimen los modelos 3D con una herramienta de desarrollo, siempre que sigan viéndose y funcionando bien. Se enmienda la constitución a la versión 1.0.1: el tema visual pasa a The Influence Foundry (D41). |
| D55 | 2026-11-25 | El dueño aprueba la lista de tareas de la base del juego 3D (`specs/006-motor-3d/tasks.md`, 47 tareas en 7 fases). Empieza la implementación por la Fase 1. |
| D56 | 2026-11-25 | El dueño nota que el mundo 3D no se parece a su imagen de referencia de The Influence Foundry (`docs-entrada/influence-foundry/mundo-y-escenas.webp`): solo tenía personajes y colores. Decide ambientar PIX Central antes de la fase 4: la plaza pasa a ser la sala circular con cúpula y reactor holográfico, las zonas quedan alrededor unidas por pasarelas con barandas de vidrio, se generan con IA unas 10 piezas de escenario (cúpula, reactor, cápsulas, barandas, jardineras con palmeras, pantallas holográficas, portales, arcos y gente de fondo) y se pone de fondo el paisaje de la isla con montañas y cascadas. Se usa su imagen como referencia de estilo. Primero una prueba rápida de la sala. |
| D57 | 2026-11-26 | Modelos de IA para el trabajo: Opus para todo lo del plan (especificación, plan, tareas, análisis y revisiones de arquitectura y seguridad) y Sonnet para programar. Los subagentes `pm`, `arquitecto` y `seguridad` usan Opus; `frontend`, `backend` y `qa` usan Sonnet. Registrado en `CLAUDE.md`. |
| D58 | 2026-11-26 | Tras ver el escenario completo, el dueño pide: cambiar las barandas (le parecen feas) por cristales limpios, sólidos y que no se puedan atravesar en la sala, los puentes y las zonas, para que se sienta real; y agrandar las plataformas de las zonas, que eran pequeñas y dejarían sus objetos demasiado juntos. |
| D59 | 2026-11-26 | Al probar, el dueño pide cristales un poco más bajos (0,9 m) y que se puedan pasar saltando: si el avatar salta por encima, puede caer al vacío (vuelve al último sitio seguro). Los cristales siguen siendo sólidos al caminar. Ajusta D58. |
| D60 | 2026-11-26 | Al ver las fichas, el dueño pide: (1) ficha más liviana, la primera vista solo con lo esencial (qué es, cómo se gana, para quién encaja) y "Ver más"; los dos ejemplos y "lo que aprendes" pasan a la entrada de cada minijuego; (2) darle uso a PIX: que hable lo que hoy es texto, con opción de leerlo completo y de silenciarlo. Se preparan dos versiones para comparar y elegir: voz del navegador y voz grabada con Magnific. Lo que arma la IA en el momento va con voz del navegador o solo texto. Ajusta D52 (contenido de la ficha). |
| D61 | 2026-11-26 | Tras probar la voz en el celular, el dueño decide: la voz grabada de Norah es la voz de PIX (queda por defecto; la del navegador solo para lo que arma la IA y como respaldo). PIX debe verse hablando: se pone de frente a la cámara junto al avatar mientras habla. El texto solo aparece si el audio está apagado o no puede sonar. El control de voz pasa a un botón con la cara de PIX en el marcador (tocar = silenciar o activar). La columna de luz de la zona en curso se ve solo desde lejos, como guía, y se apaga al entrar. |
| D62 | 2026-11-26 | Presentación de cada zona: solo la primera vez que el jugador entra a una zona, el avatar se detiene, la cámara se acerca a PIX y él da el resumen de lo que se hace ahí (10 a 15 s). Siempre hay un botón "Saltar" y tocar la pantalla adelanta; si el audio está apagado o falla, el resumen sale en una tarjeta con "Continuar". Las siguientes veces no se bloquea nada. Además, PIX vuelve a explicar una máquina cuando el jugador regresa a ella después de ir a otra; solo calla justo al cerrar una pantalla de esa misma máquina. |
| D63 | 2026-11-26 | Al terminar la pantalla de carga, en vez de desaparecer sola, muestra un botón grande "Entrar a PIX Central". Ese toque desbloquea el sonido para toda la partida (los navegadores exigen un toque antes de sonar), así PIX habla después sin pedir nada más. "Escuchar a PIX" queda solo como respaldo. |
| D64 | 2026-11-26 | Los portales de la sala de PIX Central serán la puerta a los otros mundos: cuando el jugador termina el Mundo 1, un portal se enciende y lo lleva al Mundo 2 (y así con los siguientes). Mientras tanto siguen siendo decoración. Se construye cuando exista el Mundo 2. |
| D65 | 2026-11-26 | Tras la revisión de seguridad (T044), las fuentes del juego (Space Grotesk e Inter) se guardan dentro del juego en lugar de cargarse desde Google Fonts, para que abrir el juego no avise a terceros. |
| D66 | 2026-11-26 | Tras la revisión de seguridad (T044), se suavizan los textos que suenan a promesa de ingresos (fichas, minijuegos y frases de PIX) y se regraban los audios afectados con la voz de Norah. Además, el texto escrito por el jugador o por la IA solo se lee en voz alta con voces que funcionan dentro del dispositivo; si no hay, se muestra escrito. |
| D67 | 2026-11-28 | Zonas 2 a 5 del Mundo 1: un juego por zona (no máquinas con minijuegos por opción, porque nichos y audiencias los genera la IA). Zona 2 (nicho, radar de demanda): los 9 nichos oficiales más "Otro" y "Recomiéndame", llamados "señales" (no chispas). Zona 3 (audiencia, plaza de conversaciones): una persona principal y una secundaria opcional. Zona 4 (tiempo, balanza y torre): pisos de 2, 5 y 10 horas a la semana. Zona 5 (meta a 90 días, detector de metas): incluye metas trampa como "hacerme viral". |
| D68 | 2026-11-28 | Modelos 3D de las zonas 2 a 5 del Mundo 1 (spec 007, pregunta 1): se reutilizan la cápsula, la terminal y los visitantes de fondo que ya existen, y se generan con Magnific solo tres modelos nuevos: radar de demanda (zona 2), torre del tiempo (zona 4) y detector de metas (zona 5), unos 3.000 a 3.500 créditos en total. El yunque, la balanza, las señales, las personas de la plaza y las metas se hacen con formas de código o con los modelos reutilizados. El costo exacto se confirma con el dueño antes de generar. |
| D69 | 2026-11-28 | Voz de PIX en las zonas 2 a 5 (spec 007, pregunta 2): se graban con la voz de Norah todas las frases fijas nuevas (unas 30 a 40: presentaciones, explicación de cada objeto, metas trampa rotas y avisos), unos 800 a 1.400 créditos; el costo exacto se confirma antes de grabar. Lo que escribe la IA o el jugador sigue con voz del dispositivo o como texto (D60, D66). |
| D70 | 2026-11-28 | El jefe del Mundo 1 (el Generalista en 3D, confirmación de mercados y plataformas y cierre del mundo) va en una especificación propia, justo después de la 007. La spec 007 termina con el puente a la plaza central abierto y PIX anunciando que llega el jefe (spec 007, pregunta 3). |
| D71 | 2026-11-28 | Las señales que el jugador recoge en la zona 2 reemplazan la elección de 3 a 5 intereses antes de la primera puerta (spec 004, FR-010 a FR-013, y D30): cumplen el mismo papel de dar contexto a la IA, jugando, sin cuestionario al inicio. Las señales no son pieza ni chispa. Se enmienda la spec 004 (spec 007, pregunta 4). |
| D72 | 2026-11-28 | Meta propia en la zona 5 (spec 007, pregunta 5): si el jugador escribe su propia meta y el detector la rompe, puede aprobarla igual, después de que PIX le diga qué criterio le falta; el jugador decide (principio I) y el jefe la señalará en la revisión (D29). Las metas trampa del contenido nunca se pueden aprobar. |
| D73 | 2026-11-28 | El dueño aprueba la especificación de las zonas 2 a 5 del Mundo 1 (`specs/007-mundo-1-zonas/spec.md`) con las respuestas D68 a D72. Enmienda la spec 004: la forma de las puertas 2 a 5 y las opciones de tiempo (D67) y los intereses (D71). Sigue el plan técnico y las tareas de la 007. |
| D74 | 2026-11-28 | El dueño aprueba el plan técnico, el contrato y las tareas de la spec 007 (zonas 2 a 5). Se empieza por la base común. |
| D75 | 2026-11-29 | El dueño aprueba los cuatro puntos del contenido de las zonas 2 a 5: publicaciones por piso 2/3/5 (2, 5 y 10 h); metas de fuente propia con seguidores, ventas, lista de espera o indicador propio; las metas de ejemplo del detector son de práctica y no se aprueban; cambiar solo la etiqueta pública del nicho no deja "por revisar" a audiencia ni meta. Aprueba grabar con Norah las 40 frases nuevas de PIX (978 créditos). |
| D76 | 2026-11-30 | Al ver las formas provisionales de las zonas 2 a 5, el dueño pide un diseño propio: una cápsula de señal en 3D repetida con un ícono por nicho, en arco y separadas (letreros solo al acercarse); radar, yunque, torre y detector con modelos 3D propios (unos 5.400 créditos en total). Primero las imágenes, luego el 3D. Amplía D68. |
| D77 | 2026-11-30 | Tras probar la zona 2, el dueño rechaza la experiencia de señales, radar y panel. Cada zona tendrá su propio tipo de juego: nicho = "escalada de la especialidad" (se elige un puesto de nicho como en el módulo 1 y se salta por plataformas de subnicho y micro nicho propuestas por la IA, de grandes y con competidores a pequeñas y tranquilas, hasta aprobar en la cima); audiencia = "el barrio" con vecinos 3D que cuentan su problema al acercarse y se elige a quiénes ayudar. Primero maqueta jugable; luego se reescribe la spec 007 (reemplaza la forma de D67 y D76 para el nicho). Pendiente definir el juego de tiempo y meta. |
| D78 | 2026-11-30 | En la escalada del nicho, en cada piso (subnicho y micro nicho) el jugador siempre puede pedir otras opciones (nuevas plataformas, sin repetir las ya vistas) y escribir la suya, y volver a ver las anteriores. El dueño aprueba la escalada tras probar la maqueta. |
| D79 | 2026-11-30 | El dueño aprueba llevar la escalada (con D78) al juego como zona del nicho, reemplazando señales, radar y panel. El barrio de audiencia queda como está y se valida cuando se llegue a esa zona. |
| D80 | 2026-11-30 | El dueño aprueba las seis recomendaciones de la zona del nicho (Z2-1 a Z2-6): caer en la torre no quita chispas (el dron sí); la IA recibe fuente de ingreso, puesto y subnicho; se llama "etiqueta pública"; puestos con la máquina genérica y letrero, sin modelo nuevo; hasta 5 tandas nuevas por piso y luego se repasan; grabar con Norah las 23 frases nuevas (unos 500 a 525 créditos). Aprueba empezar a construir. |
| D81 | 2026-11-30 | En la torre de la escalada un solo toque da el salto completo, como en la maqueta aprobada (no hace falta mantener pulsado). Resuelve la pregunta E11 de la revisión del arquitecto. |
| D82 | 2026-11-30 | Puestos de nicho: modelo propio (base redonda blanca, cápsula con holograma del ícono, letrero con el nombre) generado a partir de las imágenes de diseño; plataformas de la torre como bases redondas del mismo estilo. Todo objeto 3D nuevo se valida contra las imágenes de diseño antes de mostrarse. Resuelve Z2-4. |
| D83 | 2026-12-01 | El dron de spam y las personas (competidores y visitantes) se mueven libremente al azar por toda la plataforma donde están, no de un lado a otro en línea fija; en la plaza, por toda la plaza. |
| D84 | 2026-12-01 | Las puertas (portales a otros mundos y "Volver a los puestos") se cruzan caminando: al pasar por ellas se usan, sin botón de acción. |
| D85 | 2026-12-01 | En la torre, cuando el avatar está sobre una plataforma, su cartel se reduce para no tapar los carteles del piso siguiente. |
| D86 | 2026-12-01 | En la escalada, "Escribir la mía" no pone el texto tal cual: la IA lo convierte en un subnicho (o micro nicho) bien formado que se ajuste a lo que escribió el jugador, con su competencia estimada; sin IA, queda el texto propio como hoy. El texto del jugador va a la IA solo como dato. |
| D87 | 2026-12-01 | Al aprobar una opción "a partir de tu idea" convertida por la IA, la pieza guarda la competencia que estimó la IA; si se aprueba el texto propio tal cual (sin IA), la competencia queda "sin medir". |
| D88 | 2026-12-02 | Evolución del avatar: el dueño compara siete formas (maqueta de traje, escultura y ropa en https://claude.ai/artifact/SB1NCLWALwWb6GrV2Z8pCu) y elige la silueta de luz de la primera maqueta (https://claude.ai/artifact/QoMSj2AcLbotdjMWdzwmV1), porque debe ser algo genérico que no cambie mucho antes de que el avatar reciba su cuerpo real en el Mundo 6. Queda abierta la forma de la silueta (hoy marcadamente masculina) y siguen pendientes habilidades, niveles y cuerpo del Mundo 6. |
| D89 | 2026-12-02 | Forma de la silueta del protagonista: se cambia el muñeco actual (de cuerpo marcadamente masculino) por una **silueta neutra**, ni masculina ni femenina, lisa, delgada y sin músculos marcados, de unos 1,60 a 1,65 m, generada con Magnific con sus animaciones de quieto, correr y saltar. El costo exacto se confirma con el dueño antes de generar; después se revisa la altura de los objetos hechos para 1,55 m. |
| D90 | 2026-12-02 | Se deja el protagonista actual (`heroe-correr`). Enmienda D89: el modelo neutro con traje no convenció en el juego (color apagado, manos abiertas; se probaron lavanda, verde azulado, celeste y versión de luz) y las imágenes de cuerpo sin ropa salieron femeninas dos veces. El modelo neutro (`heroe-neutro.glb`) queda archivado en la carpeta del proyecto, fuera del repositorio. |
| D91 | 2026-12-02 | Habilidades del avatar: **poderes de movimiento** (forma A de `docs/diseno/evolucion-avatar.md`, sección 5). Cada jefe da una habilidad para siempre (impulso, doble salto, firma, planeo, pisada de marca), que sirve en todos los mundos y abre atajos y rincones con chispas. Nunca son obligatorias para terminar una zona. |
| D92 | 2026-12-02 | Niveles del avatar: **un nivel por zona terminada** (en el Mundo 1, cinco niveles). El nivel nunca baja y no hay puntos de experiencia aparte de las chispas. |
| D93 | 2026-12-02 | Modelo de negocio y servidor: el juego gana dinero con publicidad paga (pantallas dentro del juego) y venta de mejoras, lo que requiere servidor propio (enmienda D11; las contribuciones voluntarias quedan como ingreso adicional). La versión con servidor se conecta a la IA por **OpenRouter**, para usar cualquier IA, incluidas las gratuitas: IA gratuita de base, IA mejor como mejora paga y modo guía como respaldo (amplía D06/D34, que hablaban solo de API de Claude). OpenClaw queda fuera por ahora. Siguen abiertos: cuándo se construye el servidor, cómo llega al celular (página instalable o tiendas), dónde y cómo se ven las pantallas de publicidad, qué mejoras se venden. Los anuncios se venden directamente a marcas afines; una red de anuncios queda solo como posible plan B para pantallas secundarias. |
| D94 | 2026-12-03 | Pantallas de publicidad dentro del juego (amplía D93), validadas por el dueño jugando el prototipo (detrás de `?anuncio=1`): hasta **3 pantallas por lugar**; en la sala de PIX Central, una grande al frente y dos laterales separadas y más al fondo, completas en la vista inicial; en cada zona, tres a distinta altura (la del centro más alta), sin tapar letreros ni máquinas, visibles solo en su puente o dentro de la zona. Todas del mismo tamaño, con etiqueta "Publicidad" y marco de luz, legibles por ambos lados; cada pantalla rota sus anuncios a su propio ritmo y admite **imagen o video corto sin sonido**. Tocar un anuncio lo **amplía** a pantalla completa (se cierra con la X, Esc o tocando fuera; el avatar se detiene mientras tanto); el botón del anuncio por ahora no saca del juego. Se quitan las pantallas holográficas decorativas donde hay anuncios. Con anuncios, el haz de luz que guía a la zona se cambia por un **círculo de luz sutil en el suelo** y el globo del centro de la sala es más pequeño. Sin rastreo ni datos del jugador (D65). Marcas de prueba inventadas. |
| D95 | 2026-12-03 | Panel de administración de anuncios: el dueño aprueba la maqueta (https://claude.ai/artifact/6yhLXabU69QQJ28wwKZbrr): por cada lugar se elige cuántas pantallas hay (hasta 3), qué anuncios rotan en cada una y cada cuántos segundos, se encienden o apagan, con vista previa sobre la imagen real del lugar; biblioteca de anuncios con marca, fechas e imagen o video. La versión real necesita el servidor de D93 y se construye cuando se decida el servidor. |
| D96 | 2026-12-03 | Tamaño y enlace de los anuncios (amplía D94 y D95), validado por el dueño en la vista previa: en la configuración cada pantalla tiene su tamaño (por defecto el actual, 6,4 m de ancho; se puede cambiar) y cada anuncio puede tener una dirección web de la marca (solo https). En el juego, tocar la pantalla amplía el anuncio; solo el botón del anuncio ampliado (por ejemplo "Conócelo") lleva al enlace. Antes sale el aviso "Vas a salir de Canonia" con el texto "Se abrirá la página de <marca> en otra pestaña." y los botones "Ir al sitio" y "Quedarme"; no se muestran direcciones ni códigos. Sin rastreo ni datos añadidos al enlace (D65). En el prototipo los enlaces llevan a una página de prueba de cada marca (`assets/ads/demo.html`). |
| D97 | 2026-12-05 | Alojamiento del servidor: **Cloudflare**, plan gratuito al inicio y de pago (unos 5 dólares al mes) cuando haga falta. Se compararon Supabase (se pausa sin uso o 25 dólares al mes), un servidor alquilado (Hetzner, hay que mantenerlo) y Railway (5 dólares al mes más uso). Solo el adaptador del servidor conoce a Cloudflare. |
| D98 | 2026-12-05 | Orden del servidor: primero la IA por OpenRouter (spec `008-servidor-ia`), después el panel real de anuncios (D95, D96) y al final las cuentas de jugador y la venta de mejoras. Resuelve "cuándo se construye el servidor" (D93): ahora. |
| D99 | 2026-12-05 | Sin cuentas de jugador al principio: la partida sigue en el navegador (D39). Las cuentas llegan con la venta de mejoras, por sus obligaciones de privacidad. El panel de anuncios tiene acceso privado solo para el dueño. |
| D100 | 2026-12-05 | La versión con servidor se juega en su propia dirección web, publicada gratis en Cloudflare (tipo `canonia.pages.dev`); el dominio propio es opcional. Primer paso hacia la página instalable en el celular. |
| D101 | 2026-12-05 | Compra única de 10 dólares en créditos de OpenRouter cuando el juego se abra al público, para subir el límite de IA gratuitas de 50 a 1.000 usos al día. |
| D102 | 2026-12-05 | Solo se usan IA que no guardan ni entrenan con lo que escribe el jugador, aunque haya menos modelos gratuitos para elegir. |
| D103 | 2026-12-05 | Spec `008-servidor-ia` aprobada. Sigue su plan técnico. |
| D104 | 2026-12-05 | Plan técnico de la spec 008 aprobado: modo de IA "servidor" con función en Cloudflare Pages que reutiliza las instrucciones del juego, clave de OpenRouter con tope de gasto en cero y solo modelos gratuitos, topes por jugador y total, aviso de privacidad, y three.js servido desde la propia dirección en la versión publicada. |
| D105 | 2026-12-05 | Enmienda D104: la clave de OpenRouter lleva un tope de gasto de **1 dólar** en lugar de cero, porque OpenRouter no garantiza que un tope de cero deje usar los modelos gratuitos. El servidor rechaza cualquier modelo que no sea gratuito. |
| D106 | 2026-12-05 | *(Reemplazada por D108.)* Enmienda FR-004 de la spec 008: la lista de IA y los topes se cambian editando `wrangler.toml` y volviendo a publicar, no desde el panel de Cloudflare. |
| D107 | 2026-12-05 | Enmienda FR-010 de la spec 008: al abrir, el juego consulta a su propio servidor si la IA está disponible, sin datos del jugador. Cumple D65 porque no avisa a terceros. |
| D108 | 2026-12-06 | Reemplaza D106: la lista de IA y los topes se cambian desde una página **"Ajustes de IA" del panel de administración**, al momento y sin volver a publicar. Es la primera parte del panel (D95), protegida con Cloudflare Access solo para el dueño. Los ajustes viven en la base D1 del servidor. |
| D109 | 2026-12-06 | Enmienda D93, D101, D104 y D105: como ninguna IA gratuita cumple D102 (las de Nvidia exigen permitir entrenamiento y la de Google está saturada), el servidor usa **IA de pago muy baratas que no guardan ni entrenan** (por ejemplo Gemma 4 26B, Mistral Small 3.2, Qwen 3.7 Flash, GPT-OSS 120B), unos 0,30 a 1 dólar cada 1.000 usos, pagados con los créditos de OpenRouter. La clave pasa a un tope de **5 dólares al mes**. Se quita la regla de "solo `:free`"; D102 se mantiene. |
| D110 | 2026-12-07 | El dueño elige aplicar ya las mejoras 1 y 2 del informe de jugabilidad (jugar en los primeros 30 segundos y programar la silueta de luz con celebración), antes de probar con jugadores. El cómo queda [Propuesto] en la sección 6. |
| D111 | 2026-12-09 | Zona 4 (tiempo), tras ver la maqueta (https://claude.ai/artifact/Bcdo54JFt8Xkhwywe3UYvy): el dueño pide crear la torre de tiempo con Magnific (modelo 3D desde la imagen de diseño, 1.035 créditos, `assets/models/torre.glb`). Se toma como aprobado el orden de la maqueta: torre al fondo, pisos de 2, 5 y 10 h como balcones redondos en espiral (0,7, 1,4 y 2,1 m), balanza de platos y terminal "Otra cantidad" a los lados de la entrada, carteles grandes; y el minijuego "Semana de prueba" al subir a un piso (colocar la rutina del piso en una semana típica, o en las horas libres de la balanza solo en memoria, con dos imprevistos; sin IA; "Elegir este piso" solo abre la tarjeta de aprobación). Opciones sin cambios (D67). Amplía FR-032 de la spec 007. |
| D112 | 2026-12-09 | Tras probarla ("está mejor"), el dueño elige "Tu semana en directo" (https://claude.ai/artifact/23eAFhdvJE7tvgX1Ld7iWU) para la zona 4 en lugar de la "Semana de prueba" de fichas de D111: la semana pasa día a día con una situación y 2 o 3 botones, barras de constancia y energía según el piso (2, 5 o 10 h); quemarse o constancia baja enseña "mejor poco y constante". Sin IA; "Elegir este piso" solo abre la tarjeta de aprobación. Enmienda D111. |
| D113 | 2026-12-09 | Zona 5 (meta), tras ver la maqueta (https://claude.ai/artifact/4Y5k1qVJVHJfkg7xyLw9Vq, fuente `docs/arte/3d/maquetas/zona-meta.html`): el dueño aprueba probarla así y decidir después los modelos definitivos. Orden: tablero "Cómo se juega" junto al puente de entrada; a la izquierda "PRÁCTICA: ¿buena meta o trampa?" con las seis trampas y los dos ejemplos de la fuente aprobada en pedestales separados (dos filas, 3 m entre metas); al fondo, el arco detector (por ahora de piezas simples, según la imagen de diseño de Magnific) con cuatro luces de criterios; a la derecha "TUS 3 METAS" en pedestales dorados y "Mi meta" junto al arco. La práctica es adivinar ("Creo que aguanta" / "Creo que es trampa") antes de cruzar el arco; acertar da una chispa. Al elegir una de las tres metas se juega "Tus 90 días en directo" (6 paradas con botones, barras de avance y constancia) antes de la tarjeta de aprobación. Opciones sin cambios (D67, D72). |
| D114 | 2026-12-09 | Zona 5, tras ver las imágenes de diseño (https://claude.ai/artifact/Q9jTahmtFpwF4xS5VhGB2H): el dueño elige la vista general B, con las metas de práctica alineadas en columnas rectas (cada una detrás de otra, sin zigzag), y quedan como referencia para los 3D finales el arco, el pedestal de práctica (normal y roto), el pedestal dorado y el tablero "Cómo se juega". Enmienda D113 (dos filas en zigzag). |
| D115 | 2026-12-10 | Ubicación de los anuncios (enmienda D94 y D95): en vez de fijar pantallas por zona en el código, el panel de administración permite crear pantallas y ponerlas donde se quiera en cada lugar (sala y zonas), viendo cómo quedan, para que quien configura valide la mejor ubicación. La cantidad de pantallas por lugar no tiene tope fijo (se quita el máximo de 3 de D94). Se descarta la maqueta de ubicación fija https://claude.ai/artifact/9Lngg5Czwd54M4BMe3c4GT. Siguen las demás reglas de D94 y D96 (etiqueta "Publicidad", imagen o video sin sonido, ampliar al tocar, enlace solo desde el botón, sin rastreo). |
| D116 | 2026-12-10 | Editor de pantallas de anuncios: el dueño aprueba la maqueta (https://claude.ai/artifact/GkX4mv6dd4cVtsib23yhtf, fuente `docs/arte/3d/maquetas/editor-anuncios.html`). Cada pantalla se ubica eligiendo la pared del lugar (norte, sur, este u oeste), el lugar en esa pared (izquierda, centro o derecha, casi en las esquinas), un corrimiento de a 1 m y la altura; queda pegada por fuera de la pared mirando hacia dentro. Se agregan sin tope, se eligen sus anuncios, segundos y encendido, y el editor avisa si tapa un objeto o la entrada. Concreta D115. Siguiente: spec `009-panel-anuncios`. |
| D117 | 2026-12-10 | Sonido de los anuncios (enmienda D94, "video sin sonido"): en las pantallas del mundo el video sigue mudo; al tocarlo y ampliarlo suena, con un botón para silenciarlo, y la música y la voz de PIX bajan mientras está ampliado. |
| D118 | 2026-12-10 | El dueño aprueba la spec `009-panel-anuncios` y sus preguntas: archivos en Cloudflare R2; imagen hasta 1 MB y video hasta 8 MB y 15 s; sin contar vistas por ahora; y la vista 3D del editor fiel al juego (mismos modelos y medidas que al jugar), no formas simples. |
| D119 | 2026-12-10 | El dueño aprueba el plan técnico de la spec 009 (`specs/009-panel-anuncios/plan.md`): D1 para anuncios y pantallas, R2 servido desde el propio dominio, función de posición compartida entre juego y editor, y editor que monta el mismo mundo 3D del juego en modo editor. |
| D120 | 2026-12-10 | El dueño aprueba las tareas de la spec 009 (`specs/009-panel-anuncios/tasks.md`, A001 a A024). Crear el cubo R2 y las tablas en su cuenta de Cloudflare (A023) sigue pidiendo su permiso en el momento. |
| D121 | 2026-12-10 | Cambia parte de D116: el editor de pantallas del panel deja una sola vista, la del juego (la misma cámara detrás del avatar, la misma niebla y la misma regla de qué pantallas se ven). Se quitan las vistas "desde arriba" y "general". En el editor se arrastra para mirar alrededor y se toca el suelo para caminar, y los anuncios de video se ven como video, igual que en el juego. |
| D122 | 2026-12-11 | El dueño pide sumar la torre del nicho (donde se elige nicho y micronicho) como lugar de pantallas de anuncio. Nuevo lugar `nicheTower` en el panel, el servidor y el juego, con las mismas paredes y tramos que las zonas. |
| D123 | 2026-12-11 | Zona 5: el dueño pide que "Tus 3 metas" se pidan apenas se entra en la plataforma, como antes con metas guardadas, sin esperar a pasar la primera meta de práctica por el arco. Enmienda D113 en ese punto; la práctica sigue igual. |
| D124 | 2026-12-11 | Tras ver la maqueta de formas de poner los anuncios (https://claude.ai/artifact/8oqodh7uYKDfJh4tCBCQVw, fuente `docs/arte/3d/maquetas/anuncios-formas.html`), el dueño pide poder probarlas todas en el juego real. Cada pantalla tiene ahora: forma (`pared` como hasta ahora, `portico` encima del puente de salida del lugar (corregido por el dueño el 2026-12-15: va en la salida, no en la entrada), `cinta` franja delgada a lo largo del borde de la pared elegida (el dueño decidió el 2026-12-15 que la franja se reparta en partes iguales entre sus anuncios, cada uno una sola vez con su imagen entera, sola y centrada en su tramo, y que corra despacio sin repetir ninguno hasta mostrarlos todos; además la cinta tiene grosor ajustable de 0,5 a 3 m, por defecto 0,7, columna `grosor`), `totem` de pie en el suelo del tamaño de una persona), distancia desde la pared (0 a 8 m), giro Y (-45° a 45°) y giro X o inclinación (-30° a 30°). El editor del panel y el juego las dibujan con el mismo código. Amplía D116 y la spec 009. Probado y aprobado por el dueño el 2026-12-16 ("los anuncios ya quedaron"). |
| D125 | 2026-12-16 | El juego no cargaba en Colombia: Chrome cortaba la conexión (ERR_HTTP2_PROTOCOL_ERROR) al pedir unos 100 archivos de código a la vez. El dueño aprueba que, al publicar, el código del juego se junte en un solo archivo (dist/src/game.js) con esbuild, que solo se usa para armar la publicación (dependencia de desarrollo; enmienda D33 en ese punto). El juego dentro de Claude y el código fuente no cambian. |
| D126 | 2026-12-16 | El dueño probó en el teléfono las mejoras de D110 (aviso de IA al llegar a la primera zona y silueta de luz con el momento de luz nueva) y las aprueba ("está bien"). El cómo de la sección 6 pasa a [Decidido]. |
| D127 | 2026-12-16 | El dueño aprueba la maqueta de la tarjeta "Tu influencer" ("si esta bien"): botón dorado en la pausa y tarjeta con el avatar, la luz N de 5, los cinco rasgos con lo elegido, la frase de PIX y los botones "Seguir jugando" y "Ver ficha". Detalle en la sección 6. |
| D128 | 2026-12-16 | Enmienda 006/FR-021: se quita el botón "Ficha" del marcador (arriba a la derecha). Queda solo el botón de pausa, y dentro del menú de pausa están "Ficha" y "Tu influencer" (D127). El aviso de piezas por revisar que llevaba el botón Ficha pasa al botón de pausa. La Ficha sigue igual por dentro. Pedido del dueño tras confundir la Ficha con la tarjeta nueva. |
| D129 | 2026-12-16 | En la pausa, el botón "Ficha" se destaca igual que "Tu influencer": botón alto con icono redondo, título y la línea gris "Lo que elegiste en cada zona" (o "N por revisar"), en celeste (borde #16B5DB y halo suave) para distinguirlo del dorado. Pedido del dueño. |
| D130 | 2026-12-16 | Enmienda D10/sección 10 y sección 8: la primera versión usa el servidor en Cloudflare (D97 a D100, D103) y se publica en canonia.pages.dev; la "versión con API" ya no queda fuera. La versión dentro de Claude sigue como copia. Aprobado por el dueño ("si"). |
| D131 | 2026-12-16 | Se aprueba el subtítulo del juego: "Crea tu influencer". |
| D132 | 2026-12-16 | La tarea T052 de la spec 007 ("publicar dentro de Claude") queda superada: el juego se publica en canonia.pages.dev (D100, D130). |
| D133 | 2026-12-16 | Jefe del Mundo 1 (spec 010): el Generalista se hace como modelo 3D nuevo con Magnific (≈1.000 créditos; el costo exacto se confirma con el dueño antes de generar). |
| D134 | 2026-12-16 | Jefe del Mundo 1: se le gana saltándole encima tres veces cuando su centro brilla, esquivando lo que suelta. |
| D135 | 2026-12-16 | Habilidad Impulso (D91) en el teléfono: se activa tocando "Saltar" otra vez en el aire. Se repensará al llegar el doble salto. |
| D136 | 2026-12-16 | Portal al Mundo 2 (D64) mientras el Mundo 2 no existe: se enciende al cerrar el Mundo 1 y, al tocarlo, PIX dice que el Mundo 2 está en construcción. |
| D137 | 2026-12-16 | Voces del encuentro con el jefe: PIX con la voz de Norah y el Generalista con otra voz grabada propia (cuesta créditos; costo exacto con el dueño antes de grabar). |
| D138 | 2026-12-16 | Tras probar la maqueta del jefe: se acepta que el Generalista baje al suelo para pisarlo, con la condición de que cada golpe se note mucho (pausa de impacto, destello y onda de luz, holograma que se distorsiona, rebote del avatar, sonido, vibración y contador 1/3, 2/3, 3/3 con barra de vida). |
| D139 | 2026-12-16 | Premio por vencer al jefe del Mundo 1: 10 chispas (spec 010, FR-031). |
| D140 | 2026-12-16 | Voz del Generalista (jefe del Mundo 1): Álvaro Bermúdez (Magnific). El diseño visual sigue abierto: las 4 imágenes generadas salieron casi iguales. |
| D141 | 2026-12-16 | Diseño del Generalista: opción 2, «Mosaico de pantallas» (cuerpo de armadura hecho de celulares con una cara distinta en cada uno, cabeza en una pantalla grande, núcleo dorado en el pecho). Imagen en docs/arte/3d/maquetas/jefe/concepto-pantallas.jpg. |
| D142 | 2026-12-16 | Pelea con el jefe del Mundo 1: sin pantalla de ayuda tras tres fallos, sin opción de hacerla más fácil ni de saltarla; la idea es que el jugador lo pase. Tras cada fallo reaparece y el daño hecho se queda. Enmienda 003/FR-007 y 010/FR-008 solo para el jefe (la ayuda de las zonas sigue igual, D27). |
| D143 | 2026-12-16 | Pantalla «Resumen del Mundo 1» rediseñada al estilo de la tarjeta «Tu influencer»: una tarjetita por pieza con el color de su rasgo de luz, el nicho solo con su último nivel (ruta debajo), la audiencia como mini ficha de persona, mercados y plataformas como chips, sin la etiqueta de nicho repetida y el botón Aprobar fijo abajo. |
| D144 | 2026-12-16 | Mensajes del encuentro con el jefe: se quedan como están en la maqueta; no se aplica la propuesta de recorte. |
| D145 | 2026-12-16 | El dueño aprueba la especificación del jefe del Mundo 1 (spec 010). Las marcas [Propuesto] que quedan se fijan en el plan técnico. |
| D146 | 2026-12-16 | El dron de spam se queda durante la pelea con el jefe (no se retira) y conviene más drones y más rápidos para subir un poco la dificultad. Alcance confirmado: en la pelea y también en las cinco zonas del Mundo 1 (aumento moderado, justo en teléfono). Enmienda D49 en cantidad y velocidad. |
| D147 | 2026-12-16 | El dueño aprueba el plan técnico del jefe (spec 010) con sus nueve recomendaciones P-1 a P-9, salvo P-7: los visitantes se apartan pero los drones de spam se quedan en la pelea (D146). |
| D148 | 2026-12-16 | Drones de spam en todas las zonas del Mundo 1 (antes solo en la sala y en el nicho): 2 por zona a 2,7 m/s, sin bloquear caminos obligatorios ni nacer cerca de llegadas, reapariciones o portales. |
| D149 | 2026-12-16 | El dueño aprueba la lista de tareas del jefe (specs/010-jefe-mundo-1/tasks.md, 39 tareas en 6 fases). |
| D150 | 2026-12-16 | El dueño aprueba el contenido del jefe (specs/010-jefe-mundo-1/contenido.md): las 7 frases nuevas del Generalista y las listas fijas de 8 mercados y 8 plataformas con «Escribir otro» (T002). |
