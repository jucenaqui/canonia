# Contenido del jefe del Mundo 1 — el Generalista (T001)

**Estado**: borrador del PM, pendiente de aprobación del dueño (T002). Bloquea T019 (contenido en el código) y T034 (voz).

**Fuentes**: [plan.md](plan.md) ("Cómo funciona" y "Frases a grabar"), [spec.md](spec.md), bloque `boss` de `src/content/es.js` (frases de la maqueta aprobadas en D144), F01 de la factoría (`factoria-aiif/.../01_F01_FUNDAMENTOS_ESTRATEGICOS/`: audiencia, mercados y plataformas como parte de los fundamentos; validador NI05 "contrastar con audiencia, mercados y plataformas"), regla anti-garantías de F11 (sección 33) y filtro de D66.

**Reglas que cumple todo el texto**: sin cifras, porcentajes ni promesas de resultados; el Generalista y PIX señalan, el jugador decide; tono para adultos, directo, sin miedo. Cada frase grabada cabe en una línea de teléfono.

Marcadores: `{pieza}` nombre de la pieza tal como lo ve el jugador; `{zona}` nombre de la zona; `{piezas}` lista separada por comas.

---

## 1. Frases nuevas del Generalista (borrador, se graban con la voz de D140)

Personaje: holograma inestable hecho de pantallas que quiere hablarle a todos a la vez (D30, D44). Intrigante, algo cómico, nunca amenazante.

| # | Clave | Momento | Texto |
|---|---|---|---|
| 1 | `boss.generalist.dormant` | Al entrar a la sala con una pieza por revisar o faltante: el Generalista está apagado y en gris. | Aún no. Termina de ordenarte y luego hablamos. |
| 2 | `boss.generalist.again` | Al volver a la sala ya presentado, antes de la pelea (sin repetir la presentación). | Sigo aquí, hablándole a todos. ¿Me escuchas tú? |
| 3 | `boss.generalist.reviewing` | Mientras espera la revisión de la IA (con el dato de PIX y "Cancelar"). | Déjame mirar lo que forjaste, pieza por pieza. |
| 4 | `boss.generalist.noWarnings` | Revisión sin ningún aviso, antes de pasar a mercados y plataformas. | Nada que señalarte. Tus piezas hablan con una sola voz. |
| 5 | `boss.generalist.markets` | Al abrir el paso de mercados y plataformas. | Por tu audiencia, veo estos lugares y estas pantallas. Tú confirmas. |
| 6 | `boss.generalist.reviewAgain` | Al volver a la sala tras cambiar una pieza revisada: se pide una revisión nueva sin pelea. | Cambiaste algo. Lo miro otra vez, sin pelear. |
| 7 | `boss.generalist.forged` | Al aprobar el resumen: el Generalista se "forja" y se disuelve. | Ya no le hablo a todos. Ahora sabes a quién hablarle. |

Cambios respecto al borrador del plan: `dormant`, `again`, `noWarnings`, `markets` y `forged` se acortan y retoman su idea de "hablarle a todos"; `reviewing` y `reviewAgain` quedan igual. `forged` cierra el arco de `appear` sin prometer nada.

## 2. Frases ya aprobadas de la maqueta (D144) — referencia, sin cambios

Textos en `src/content/es.js`, bloque `boss`. No se tocan.

**El Generalista** (5): `appear`, `hit1`, `hit2`, `lowLife`, `defeated`.

**PIX** (10, voz de D60): `intro`, `glow`, `fail`, `won`, `reviewDone`, `impulse`, `impulseFirst`, `portal`, `portalAgain`, `closed`.

**Frases nuevas de PIX para grabar**: ninguna. El plan fija 10 frases de PIX, todas de la maqueta. Los textos de PIX de la sección 5 salen en pantalla con la voz del dispositivo (llevan nombres de pieza o zona, o dependen de la IA).

Total a grabar: 12 del Generalista + 10 de PIX = 22 (plan). No se graba nada sin el sí del dueño.

Textos de la maqueta que **no** pasan al juego: `boss.demoTag`, `boss.review.fixNote`, `boss.review.items` (ejemplos de revisión), `boss.summary.sample` y el "(ejemplo)" de `boss.summary.markets`, con sus chips de ejemplo. En el juego, la revisión y el resumen usan los datos reales.

## 3. Lista fija de mercados y plataformas (P-6, D147)

Para el modo sin IA y como opciones a marcar cuando la IA dedujo otros. El jugador elige de 1 a 3 por grupo y siempre puede tocar "Escribir otro" (2 a 40 caracteres, filtro de promesas).

**Mercados**: España · México · Colombia · Argentina · Chile · Perú · Estados Unidos (en español) · Todo el mundo hispanohablante

**Plataformas**: Instagram · TikTok · YouTube · Facebook · LinkedIn · X · Twitch · Pinterest

Revisión contra F01: F01 pide definir mercados y plataformas relevantes al inicio y contrastarlos con la audiencia (NI05), pero no fija una lista cerrada; esta lista es de producto, en español y neutral, sin recomendar ninguna. Cumple: ninguna opción promete alcance ni cifras.

## 4. Aviso fijo de meta propia rota (US3, escenario 3; D72)

Se añade si la meta de 90 días tiene `failedCriteria` y la IA no la señaló. Criterio: `timeAndGoalCoherence`. Pieza: `goal90Days`.

> Tu meta de 90 días no pasó el detector y decidiste quedártela. Con el tiempo que tienes, puede quedarte grande. Tú decides si la ajustas.

## 5. Textos que no se graban (pantalla y voz del dispositivo)

### 5.1 Acceso al jefe (PIX)

- Una pieza por revisar: `{pieza} quedó por revisar. Ve a {zona}, apruébala otra vez y el Generalista despierta.`
- Varias por revisar: `Quedan por revisar: {piezas}. El Generalista espera apagado hasta que las apruebes.`
- Pieza que falta (partida vieja): `Te falta {pieza}. Está en {zona}: sigue los puentes desde la sala.`

### 5.2 Espera de la revisión

- Encabezado: `El Generalista está revisando tus cinco piezas…`
- PIX cuenta un dato de F01 (los consejos que ya existen en `tips.js`; no se escriben nuevos).
- Botón: `Cancelar` (ya existe en `buttons.cancel`).
- Al cancelar (PIX): `Revisión cancelada. Puedes pedirla otra vez, usar el modo guía o seguir sin IA.`

### 5.3 Errores de la IA en la revisión (PIX)

Botones en todos: `Reintentar` (existe), `Modo guía`, `Seguir sin IA`.

- Servidor caído: `El servidor de la IA no responde ahora. Puedes reintentar, usar el modo guía o seguir sin la revisión.`
- Lento (más de 45 s): `La revisión está tardando demasiado. Puedes reintentar, usar el modo guía o seguir sin la revisión.`
- Sin cupo: `Por hoy se acabó el límite de la IA. Usa el modo guía o sigue sin la revisión.`
- Respuesta inválida (se descarta sin mostrarla): `La revisión llegó con algo que no puedo enseñarte, así que la descarté. ¿Lo intentamos otra vez?`
- Aviso de IA no aceptado: `No aceptaste el aviso de la IA, así que vamos con el modo guía: te doy la pregunta y me traes la respuesta.`

Modo guía de la revisión: reutiliza `guide.why`, `guide.privacy`, `guide.steps` y `guideAnswerErrors`; solo cambia la pregunta (la arma `guide.js`, tipo `review`).

### 5.4 Pantalla de revisión

Reutiliza `boss.review` (`label`, `title`, `lead`, `solid`, `warn`, `fix`, `keep`, `kept`, `fixed`, `nextWait`). Nuevo:

- Botón para seguir: `Ver mercados y plataformas` (sustituye a `next` de la maqueta).
- Aviso que nombra dos piezas, en la segunda tarjeta: `Este aviso también está en {pieza}. Lo decides una vez.`

### 5.5 Corregir y volver

- Tras aprobar la pieza corregida, si no quedan por revisar (PIX): `Listo. Si quieres, te llevo de vuelta con el Generalista.`
- Botón: `Volver con el Generalista`.

### 5.6 Paso de mercados y plataformas

- Título: `Mercados y plataformas`
- Entrada con IA: `El Generalista los dedujo de tu audiencia. Marca o desmarca: de uno a tres por grupo.`
- Entrada sin IA: `Elige dónde vas a hablar y en qué plataformas: de uno a tres por grupo.`
- Grupos: `Mercados` · `Plataformas`
- Botón para añadir: `Escribir otro` · campo: `Escribe un lugar o una plataforma`
- Errores: `Elige al menos uno en cada grupo.` · `Como mucho tres por grupo.` · `Escribe entre 2 y 40 letras.` · `Eso suena a promesa. Escribe solo el lugar o la plataforma.`
- Botón: `Confirmar`

### 5.7 Resumen

Reutiliza `boss.summary` (`label`, `title`, `lead`, `accepted`, `problem`, `desire`, `spending`, `more`, `less`, `approve`). Nuevo:

- Título del bloque: `Mercados y plataformas` (sin "(ejemplo)").
- Marca sin IA: `Sin revisión de la IA`
- Salir sin aprobar (PIX): `Tu Mundo 1 sigue abierto. Cuando vuelvas a la sala, el resumen te espera.`

### 5.8 Resumen de solo lectura (P-3)

- Botón en "Tu influencer": `Resumen del Mundo 1`
- Entrada: `Así quedó tu Mundo 1. Aquí solo se mira; para cambiar algo, ve a su zona.`
- Botón: `Cerrar` (existe en `buttons.close`).

### 5.9 Portal en construcción

Se usan `boss.pix.portal` y `boss.pix.portalAgain` (grabadas, D144). No hay texto nuevo.
