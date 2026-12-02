# Evolución del avatar

**Estado:** propuesta para el dueño, 2026-12-01. Todo lo de este documento es **[Propuesto]** hasta que el dueño lo apruebe, salvo lo que cita una decisión ya tomada.
**Maqueta:** página privada con el avatar real del juego en su cápsula, etapa por etapa (enlace en `ESTADO.md`). Fuente: `docs/arte/3d/maquetas/evolucion-avatar.html`.
**Cubre:** la pregunta abierta de la sección 6 de la especificación, "reglas concretas de puntos, niveles y catálogo de habilidades", en lo que toca al avatar.

## 1. Lo que ya está decidido y se respeta

- El protagonista es el influencer del jugador: empieza como silueta y gana rasgos en cada mundo (D45, sección 5).
- Las habilidades se ganan con validaciones superadas o cursos completados (sección 6).
- Chispas: desbloquean consejos de PIX y se pierde un porcentaje al fallar (D48).
- Creator Market: las chispas serán moneda para ropa, escenarios y accesorios desde el Mundo 6 (D48).
- Al cerrar el Mundo 1 se enciende la primera cápsula del influencer en la sala (D44).
- Al aprobar el nombre, la silueta gana nombre en todo el juego (mapa de features, feature 6).
- Arte de The Influence Foundry: blanco, cian, violeta y dorado; nada infantil (D41).

## 2. La idea en una frase

El avatar **cuenta lo que el jugador ya decidió**: cada pieza aprobada se ve en el cuerpo del avatar, cada jefe vencido le da una habilidad, y desde el Mundo 6 el jugador lo viste con sus chispas.

Son tres capas que no se mezclan:

| Capa | Qué cambia | Cómo se gana | ¿Se puede perder? |
|---|---|---|---|
| Rasgos | Cómo se ve el avatar | Aprobando una pieza en una zona | No. Si el jugador cambia la pieza, el rasgo cambia y parpadea "por revisar" (D52) |
| Habilidades | Qué puede hacer al jugar | Venciendo al jefe del mundo (validación) | No |
| Personalización | Ropa, accesorios, escenarios | Comprando con chispas en el Creator Market (desde el Mundo 6) | No; las chispas sí se pierden en parte al fallar (D48) |

Por qué así: los rasgos enseñan (cada luz recuerda una decisión), las habilidades dan ganas de jugar, y la tienda le da un uso a las chispas sin que el aspecto "oficial" del influencer se pueda comprar.

## 3. Rasgos, mundo por mundo

Antes del Mundo 6 el influencer todavía no tiene cara ni cuerpo propios (eso se decide en F06). Por eso, hasta entonces, los rasgos son **de luz**: brillos, colores, anillos y símbolos sobre la silueta. En el Mundo 6 la silueta se convierte en su cuerpo real, en la Forja del Avatar Smith.

### Mundo 1: encender el núcleo (cinco zonas, un rasgo por zona)

| Zona | Pieza aprobada | Rasgo que gana el avatar | Qué recuerda |
|---|---|---|---|
| Inicio | Nada todavía | Silueta gris y apagada, casi transparente | "Todavía no eres nadie en particular" |
| 1. Ingreso | Fuente de ingreso | Se enciende un **núcleo dorado en el pecho** | El ingreso es el motor: sin él nada se mueve |
| 2. Nicho | Nicho, subnicho y micronicho | La luz del núcleo **recorre el cuerpo con el color del nicho** (cada puesto tiene su color) | Elegir nicho le da identidad al resto |
| 3. Audiencia | Persona principal (y secundaria) | **Anillo de luz a los pies** con puntos que giran: su gente | El contenido es para alguien concreto |
| 4. Tiempo | Horas a la semana | **Brazaletes y tobilleras de luz** que laten a su ritmo (más horas, latido más rápido) | Constancia según el tiempo real |
| 5. Meta a 90 días | Meta medible | Una **estrella guía** que orbita sobre su cabeza | Saber a dónde va |
| Jefe del Mundo 1 | Mundo cerrado (D29) | El cuerpo entero pasa de gris a **luz completa con contorno cian y violeta**, y su cápsula se enciende en la sala (D44) | Ya es un creador con fundamentos |

### Mundos 2 a 5: la silueta toma carácter

| Mundo | Pieza | Rasgo |
|---|---|---|
| 2. Concepto | Concepto del influencer | Un **emblema** en el pecho con la forma del concepto y un aura de **dos colores** |
| 3. Biografía e identidad | Nombre y biografía | Su **nombre flota sobre la cabeza** en todo el juego y PIX lo llama por su nombre; el rostro gana líneas de luz |
| 4. Personaje y psicología | Personalidad | **Forma de moverse propia**: postura de reposo, celebración y saludo según su personalidad |
| 5. Identidad de marca | Posicionamiento | **Detalles dorados de marca** (bandas en los brazos y el emblema en la espalda) |

### Mundo 6: la gran revelación

En la Forja, el Avatar Smith convierte la silueta en el cuerpo, la cara, el pelo y la ropa que el jugador aprobó en F06. Es el momento más grande del juego: una escena corta, la silueta se rompe en luz y aparece el influencer. Desde aquí abre el **Creator Market** (D48).

Cómo se construye ese cuerpo queda **[Abierto]** (pregunta 3 de la sección 6), porque el Mundo 6 no está en la primera versión (D08).

### Mundos 7 a 13: el influencer sale al mundo

| Mundo | Rasgo o recompensa |
|---|---|
| 7. Voz | El avatar **habla**: saluda con su voz al llegar a cada zona |
| 8. Universo narrativo | Su **casa** en Simulation City, que el jugador decora en el Creator Market |
| 9. Sistema de contenido | Su **kit de creador** (cámara y aro de luz) que lleva en la espalda |
| 10. Producción IA | **Modo foto**: puede hacerse fotos en cualquier sitio del juego |
| 11. Monetización | **Insignias de colaboración** en la ropa |
| 12. Crecimiento | La gente de fondo de la ciudad **lo reconoce y lo saluda** |
| 13. Consolidación | Su cápsula pasa a la bóveda de The Vault, **dorada y sellada**: el Perfil Maestro |

## 4. Cómo se siente al jugar

- **Momento de rasgo nuevo (3 a 4 segundos, se puede saltar):** al aprobar una pieza, la cámara gira alrededor del avatar, la luz nueva aparece y PIX lo dice en una frase con la voz de Norah. Nunca detiene el juego más que eso.
- **Siempre se ve lo que falta:** en la pausa hay una tarjeta "Tu influencer" con el avatar girando, los rasgos ganados encendidos y los que faltan como contornos apagados ("faltan 2 luces para cerrar el Mundo 1"). Da ganas de seguir.
- **La cápsula de la sala** (D44) muestra al avatar como va. Al volver a PIX Central se ve el avance.
- **Cambiar una pieza** (D52): el rasgo cambia al nuevo y parpadea hasta que el jugador revise lo que depende de él.
- **Chispas antes del Mundo 6:** se juntan y desbloquean consejos (D48). PIX avisa de vez en cuando que en la Forja se podrán usar para vestir al influencer, para que juntarlas tenga sentido desde el principio.

## 5. Habilidades

Una habilidad por mundo, como premio del jefe (validación superada). Una habilidad ganada nunca se pierde y sirve también en los mundos anteriores. Nunca son obligatorias para terminar una zona (la creación no se bloquea por destreza, sección 4).

**[Decidido] D91 (2026-12-02): forma A, poderes de movimiento.** La forma B queda como referencia descartada.

**Forma A, poderes de movimiento** (abren atajos y rincones con chispas):

| Mundo | Habilidad |
|---|---|
| 1 | Impulso: una carrera corta en el aire |
| 2 | Doble salto |
| 3 | Firma: con su nombre abre puertas selladas (atajos y cofres de chispas) |
| 4 | Planeo: cae despacio y cruza huecos largos |
| 5 | Pisada de marca: rebota más alto sobre plataformas doradas |

**Forma B, poderes de creador** (ayudan sin pedir destreza):

| Mundo | Habilidad |
|---|---|
| 1 | Escudo anti-spam: el primer golpe del dron en cada zona no cuesta chispas |
| 2 | Imán de chispas: atrae las chispas cercanas |
| 3 | Radar de PIX: PIX marca chispas y rincones escondidos |
| 4 | Segunda oportunidad: el primer fallo de cada tramo no cuesta chispas |
| 5 | Consejo doble: cada consejo de PIX trae un ejemplo extra |

## 6. Preguntas para el dueño

1. **Tipo de habilidades** ([Decidido] D91: forma A)**:** forma A (movimiento), forma B (creador) o una mezcla.
   - A, a favor: se nota al jugar, da sensación de crecer y premia volver a mundos ya visitados. En contra: hay que construir atajos y rincones en cada mundo, y a quien no juega mucho le puede costar.
   - B, a favor: sirve a todos los jugadores, se construye más fácil y está ligada a lo que se aprende. En contra: se ve menos y emociona menos.
   - Mezcla, a favor: lo mejor de los dos. En contra: dos tipos de reglas que explicar.
2. **Niveles** ([Decidido] D92: un nivel por zona terminada, opción que se sumó al conversar)**:** nivel = mundo cerrado (13 niveles con título: aprendiz, creador, etc.) o experiencia por cada acción con niveles intermedios.
   - Por mundo, a favor: simple, sin números que distraigan, cuadra con las habilidades por jefe. En contra: se sube de nivel pocas veces.
   - Por experiencia, a favor: premio frecuente, sensación de avance constante. En contra: otro número más junto a las chispas y más reglas que equilibrar.
3. **Cuerpo real en el Mundo 6** ([Abierto]: el dueño lo deja para cuando se especifique ese mundo, 2026-12-02. Opciones conversadas: piezas, modelo propio con IA, base común con ajustes, catálogo de 20 a 30 personajes, imagen 2D con IA más cuerpo de piezas): piezas 3D que se combinan (cuerpos, peinados, ropa) o un modelo 3D propio generado con IA para cada jugador.
   - Piezas, a favor: gratis por jugador y funciona sin servidor. En contra: menos variedad, puede no parecerse del todo a lo aprobado.
   - Modelo propio, a favor: único y fiel a la identidad visual aprobada. En contra: cuesta créditos por jugador y necesita la versión con servidor (D24, D34).

## 7. Qué entra en la primera versión

La primera versión llega hasta el Mundo 3 (D08). Entraría: los rasgos del Mundo 1 a 3, el momento de rasgo nuevo, la tarjeta "Tu influencer" en la pausa y las habilidades de los Mundos 1 a 3. Lo demás queda escrito para cuando se especifique cada mundo.

## 7b. Otras formas de evolución (2026-12-02)

A pedido del dueño se ofrecieron siete formas de evolucionar (A silueta de luz, B traje que se arma, C escultura en la Forja, D holograma que gana nitidez, E cambia el entorno, F ropa según la etapa, G luz con equipo de creador). Al dueño le suenan **B, C y F**; se pusieron lado a lado en una maqueta de comparación (https://claude.ai/artifact/SB1NCLWALwWb6GrV2Z8pCu, fuente `docs/arte/3d/maquetas/evolucion-avatar-opciones.html`), con seis etapas comunes: inicio, ingreso y nicho, Mundo 1 cerrado, Mundos 2 y 3, Mundos 4 y 5, y la Forja.

| Etapa | B · Traje | C · Escultura | F · Ropa |
|---|---|---|---|
| Inicio | Sin equipo | Bloque de arcilla tosco | Ropa sencilla gris |
| Ingreso y nicho | Botas y guantes con filos del color del nicho | Primer desbaste | Ropa del nicho (ejemplos: deportiva, cocina, oficina) |
| Mundo 1 cerrado | Pechera con núcleo y hombreras | Pieza pulida | Accesorio del nicho y bolso |
| Mundos 2 y 3 | Casco con visor y nombre en la pechera | Porcelana con vetas doradas y nombre en la base | Colores del concepto y nombre en la espalda |
| Mundos 4 y 5 | Color de marca y cinturón; celebra a su manera | Vetas del color de marca y postura propia | Chaqueta con detalle de marca |
| La Forja | El traje se abre y aparece el cuerpo real | La porcelana se rompe en luz y aparece el cuerpo real | La ropa pasa a la identidad visual y abre el Creator Market |

**Decidido (D88, 2026-12-02):** el dueño prefiere la silueta de luz de la sección 3, porque debe ser genérica y cambiar poco antes del cuerpo real del Mundo 6. Traje, escultura y ropa quedan descartadas. Se probó una silueta neutra (D89) y se decidió mantener la actual (D90).

## 8. Imágenes de referencia

La maqueta usa el modelo real del protagonista (`heroe-quieto.glb`) y la cápsula del juego (`capsula.glb`), con los rasgos hechos con código, en la paleta de The Influence Foundry y comparada con `docs-entrada/influence-foundry/mundo-y-escenas.webp` (cápsulas con figuras de la sala central y de The Vault). Si el dueño quiere ver los rasgos con acabado final o el cuerpo del Mundo 6, se pueden generar imágenes con Magnific, con su permiso, porque cuesta créditos.
