# Contenido fijo: Mundo 1, zonas 2 a 5

**Feature**: 007-mundo-1-zonas · **Tarea**: T001 (pm) · **Fecha**: 2026-11-28

**Estado**: borrador redactado por el PM, revisado contra F01 y la regla anti-garantías de F11. El dueño puede revisarlo antes de grabar las frases (T040). **Actualizado el 2026-11-30**: la sección 2 (zona 2) se reescribió para la escalada de la especialidad (D77 a D79) y la sección 8 suma sus frases; pendiente de aprobación del dueño. Las zonas 3 a 5 no cambian.

**Fuentes**: `docs-entrada/05-especificacion-maestra-aiif.md` (sección 4, F01; 3.4 y 3.5), `docs-entrada/04-prompt-maestro-aiif.md` (nicho en tres niveles, campos de audiencia, objetivos a 90 días), `factoria-aiif/.../01_F01_FUNDAMENTOS_ESTRATEGICOS` (capas del nicho, sección 8; posicionamiento público, sección 9; investigación externa, sección 14), `factoria-aiif/.../11_F11_MONETIZACION` (regla anti-garantías, sección 33; transparencia, sección 26; rutas, secciones 42 a 48; métricas, sección 70), `docs/diseno/mundo-1-zonas.md` y la zona 1 (`src/content/world-1/zone-income.js`, `pix-lines.js`, `tips.js`) como referencia de tono.

**Quién lo usa**: `frontend` pasa estos datos a `src/content/world-1/zone-niche.js` (T060, antes T016), `zone-audience.js` (T022), `zone-time.js` (T028), `zone-goal.js` (T034) y las frases a `pix-lines.js` (T012). `backend` usa las reglas de la sección 6 y 7 en `application/zones/*-rules.js`. Los ids van en inglés; los textos, en español neutro. Si este documento y el código no coinciden, manda este documento hasta que el PM lo cambie (T049).

---

## 1. Reglas que cumple todo el texto

1. **Sin promesas** (F11, sección 33; D66). Ningún texto presenta como resultado garantizado ingresos, número de clientes, ventas, seguidores, conversión ni tiempo hasta cobrar. Se usa "puede", "suele", "meta", "orientación". Nada de "garantizado", "vas a ganar", "seguro que", "dinero fácil" ni "dinero rápido".
2. **Sin cifras de dinero** en ningún texto fijo. Las metas usan conteos (piezas, propuestas, ventas, personas), nunca importes.
3. **Las lecturas del radar son orientación general**, iguales para todos, no datos de mercado medidos (F01, sección 14; 004/FR-021).
4. **Un influencer virtual no inventa títulos** (F11, secciones 44 y 46). Ningún ejemplo de nicho pide autoridad profesional regulada; en finanzas se aclara "educación general, sin asesoría de inversión".
5. **Transparencia comercial** (F11, sección 26): las metas de afiliados y patrocinios recuerdan marcar enlaces y publicidad.
6. **Jerga explicada la primera vez** (FR-053): ver el glosario de la sección 9.
7. **Frases de PIX**: cortas, cálidas, en español neutro (tú), escritas para decirse en voz alta, con números en palabras y sin cifras de seguidores ni de dinero.

---

## 2. Zona 2 · Nicho (escalada de la especialidad)

`zoneId: 'niche'` · Pregunta oficial (F01): **¿Cuál será el nicho principal de tu influencer?**

*Reescrita el 2026-11-30 por D77 a D79 (pendiente de aprobación del dueño). Reemplaza señales, radar, yunque y caminos. Referencia jugable: `docs/arte/3d/maquetas/maqueta/escalada.js` y `datos.js`.*

### 2.1 Los nueve puestos y sus lecturas

Los nueve puestos son los nueve nichos oficiales de F01, con su nombre exacto (se ve al acercarse) y un nombre corto (siempre visible en el letrero). Las lecturas son **niveles relativos** (`low`, `medium`, `high`), iguales para todos, escritos una vez aquí; PIX las dice al acercarse (frases `niche.stall.<id>`, sección 8, grupo B) y la ficha del puesto las muestra como texto. Ninguno de los nueve temas amplios tiene competencia baja: es a propósito y es honesto; lo bajo aparece al subir por la torre.

| id | Nombre corto (letrero) | Nombre oficial (al acercarse) | Interés | Competencia | Color del letrero |
|---|---|---|---|---|---|
| `tech` | IA y tecnología | Inteligencia artificial y tecnología | `high` | `medium` | cyan |
| `lifestyle` | Lifestyle | Lifestyle | `high` | `high` | coral |
| `fashionBeauty` | Moda y belleza | Moda y belleza | `high` | `high` | rosa |
| `fitnessWellness` | Fitness y wellness | Fitness y wellness | `high` | `high` | verde |
| `travel` | Viajes | Viajes | `medium` | `high` | azul |
| `gaming` | Gaming | Gaming | `high` | `high` | violeta |
| `financeBusiness` | Finanzas y negocios | Finanzas y negocios | `medium` | `medium` | dorado |
| `entertainment` | Entretenimiento | Entretenimiento | `high` | `high` | ámbar |
| `artPhoto` | Arte y fotografía | Arte, fotografía y estética visual | `medium` | `medium` | turquesa |

Además, los dos puntos de F01 que no son puestos: **"Otro, dime cuál"** (terminal) y **"No sé, recomiéndame"** (máquina de recomendar). En total, **once objetos** en la zona.

Etiquetas de nivel en pantalla: `low` = **Bajo**, `medium` = **Medio**, `high` = **Alto**. Rótulos: **Interés** y **Competencia**. Leyenda fija en la ficha del puesto: **"Orientación general, no es un dato medido."** El ícono de cada letrero es una forma simple de código (por ejemplo, chip, casa, percha, pesa, maleta, mando, gráfica, claqueta, cámara); lo propone `frontend` y lo revisa el PM.

### 2.2 Cómo caben los once objetos en la plataforma

La zona mide 20 × 18 m (centro x 26, z −23, altura 1). Se entra por el oeste (pasillo a lo largo de z −23) y se sale por el sur (pasillo a lo largo de x 26). Propuesta (la fija `frontend` en `layout.js`; `layout.test.js` comprueba que nada tapa los pasillos ni los puentes):

- **Fila del fondo** (z −30,2), cinco puestos separados 3,8 m: x 18,4 · 22,2 · 26,0 · 29,8 · 33,6.
- **Fila del frente** (z −26,6), cuatro puestos al tresbolillo: x 20,3 · 24,1 · 27,9 · 31,7.
- **"Otro"** y **"No sé, recomiéndame"**, donde ya están: (19,2, −16,8) y (22,4, −16,4), junto a la entrada, como en la zona 1.
- Aros de alcance de 1,3 a 1,8 m (`zone-math.js`): con 3,8 m entre puestos no se pisan dos a la vez.
- Orden de los puestos, de izquierda a derecha y del fondo al frente: el de la tabla 2.1.

### 2.3 La torre

Misma geometría que la maqueta aprobada (`escalada.js`), fuera de la plataforma de la zona, al norte, separada por un hueco que no se puede saltar. Se llega con "Subir" en un puesto (transición corta) y se vuelve por el portal del piso base, **"Volver a los puestos"**.

| Piso | Tamaño | Altura sobre el piso base | Posición (relativa al centro del piso base) |
|---|---|---|---|
| Piso base (nicho principal) | 16 × 15 m | 0 | 0 |
| Subnichos (3) | 4,1 × 4,1 m | 1,5 m | x −4,8 · 0 · +4,8; z −11,8 |
| Micro nichos (3, del subnicho pisado) | 2,9 × 2,9 m | 3,0 m | x del subnicho −3,5 · 0 · +3,5; z −17,6 |
| Cima (1, del micro nicho pisado) | 4,4 × 4,4 m | 4,5 m | x del micro nicho; z −23,2 |

- **Competencia en cada plataforma**: color del borde, barra y rótulo.

| Nivel | Rótulo | Color del borde | Competidores en el piso base | Competidores en subnicho y micro nicho |
|---|---|---|---|---|
| `high` | Competencia alta | rojo (0xd9534f) | 6 | 3 |
| `medium` | Competencia media | dorado (0xd9b25a) | 4 | 2 |
| `low` | Competencia baja | verde (0x2f9e68) | — | 1 |
| `unknown` | Competencia sin medir | violeta (0x7b5cff) | 3 | 0 |

Los competidores son visitantes (`visitante-a`, `visitante-b`) que pasean y empujan suave; su número sale de esta tabla, nunca de la IA. Como mucho hay 24 a la vez (6 + 9 + 9). El piso base lleva además un dron de spam (el enemigo de 006, D49): "ruido de un tema lleno". La cima tiene un mástil y una bandera de código con la etiqueta pública.

- Los carteles solo se ven en los pisos de arriba del que se pisa (y el de la cima), para que no se amontonen.
- **Caídas** (propuesto, pregunta Z2-1 de la spec): dejarse caer o "Bajar un piso" → piso de abajo; salto fallido → mismo piso; desde el piso base → piso base. Sin perder chispas.

### 2.4 Tandas, "Ver otras opciones", "Anteriores" y "Escribir la mía"

- Cada piso desde el que se elige (piso base y cada subnicho) tiene su mazo de tandas de tres. Barra de botones: **"Ver otras opciones"**, **"Anteriores"** y **"Escribir la mía"**, con el rótulo **"Subnichos: tanda {n} de {total}"** o **"Micro nichos: tanda {n} de {total}"** y, al final, **" · hay más sin ver"** o **" · ya viste todas"**.
- Hasta **cinco tandas nuevas** por mazo (propuesto, pregunta Z2-5). Después, "Ver otras opciones" repasa las vistas desde la primera; PIX lo dice una vez (`niche.climb.allSeen`).
- Aviso al cambiar de tanda (texto): "Tres opciones nuevas" · "Repasando las que ya viste" · "Ya viste todas: volvemos a empezar" · "Tanda anterior".
- **"Escribir la mía"**: tarjeta "Escribe tu subnicho" / "Escribe tu micro nicho", con la ayuda "Aparecerá en la plataforma del centro. Las otras dos se quedan.", campo de 3 a 80 (subnicho) o 3 a 120 (micro nicho) y botones "Crear plataforma" y "Cancelar". Menos de 3 letras: "Escribe al menos 3 letras". Texto sin sentido: frase `niche.topicUnclear`. La plataforma propia lleva el rótulo **"Tu idea"** y competencia **sin medir**.

### 2.5 Respaldo sin IA

Cuando no hay IA, falla o se agotó el reintento, la escalada sigue con estas opciones (FR-048). Son ejemplos, no datos medidos.

**Subnichos de respaldo** (seis por puesto, dos tandas de tres; competencia un nivel por debajo de la del puesto: alto → medio, medio → bajo):

| Puesto | Tanda 1 | Tanda 2 |
|---|---|---|
| `tech` | Apps de IA para el día a día · Tecnología para principiantes · IA para estudiar | Gadgets baratos y útiles · Seguridad digital básica · Tecnología para personas mayores |
| `lifestyle` | Rutinas de mañana · Orden en casa · Vida en la ciudad | Cocina rápida entre semana · Vida sostenible en casa · Planes baratos de fin de semana |
| `fashionBeauty` | Moda sostenible · Cuidado de la piel básico · Estilo para el trabajo | Maquillaje natural · Ropa de segunda mano · Cuidado del cabello en casa |
| `fitnessWellness` | Ejercicio en casa · Caminar y correr para empezar · Descanso y hábitos | Yoga para principiantes · Bailar para moverse · Bicicleta en la ciudad |
| `travel` | Viajar con poco presupuesto · Escapadas de fin de semana · Viajar en tren | Comida local · Viajes en solitario · Rutas cerca de casa |
| `gaming` | Juegos independientes · Juegos clásicos · Juegos de estrategia | Juegos para el teléfono · Juegos cooperativos · Historia de los videojuegos |
| `financeBusiness` | Finanzas personales básicas · Emprender desde cero · Productividad | Organizar gastos del hogar · Ahorro para estudiantes · Herramientas para emprender |
| `entertainment` | Series y películas · Música nueva · Curiosidades | Humor del día a día · Libros y lectura · Detrás de cámaras del cine |
| `artPhoto` | Fotografía con el teléfono · Ilustración digital · Estética minimalista | Color y composición · Fotografía urbana · Diseño y manualidades en papel |

En finanzas, toda opción (de respaldo o de la IA) se entiende como **educación general, sin asesoría de inversión**; en fitness y belleza, **sin indicaciones médicas** (F11, secciones 44 y 46).

**Ventaja y riesgo tipo por nivel** (para el respaldo; la IA trae los suyos):

| Nivel | Ventaja | Riesgo |
|---|---|---|
| `high` | Es un tema que mucha gente reconoce. | Hay muchas cuentas parecidas. |
| `medium` | Hay público y todavía caben estilos nuevos. | Necesita un toque propio para distinguirse. |
| `low` | Pocas cuentas lo tratan. | El público es más pequeño. |
| `unknown` (respaldo de micro nicho) | Es un enfoque concreto del subnicho. | Su competencia no está medida: compruébala antes de decidir. |
| `unknown` (opción propia) | Es tu idea: suena a ti. | Aún no está medida: compruébala antes de decidir. |

**Micro nichos de respaldo**: "{subnicho}: {ángulo}", con nueve ángulos en tres tandas, competencia `unknown`, etiqueta pública = el subnicho recortado a 40 caracteres.

| Tanda | Ángulos |
|---|---|
| 1 | para empezar de cero · en pocos minutos al día · desde casa |
| 2 | para estudiantes · para quien trabaja · en fin de semana |
| 3 | con poco presupuesto · en compañía · paso a paso |

Sin IA no hay estrella de recomendada en las tandas de respaldo: el juego no inventa una recomendación.

### 2.6 "Otro, dime cuál" (terminal)

- **Campos**: `mainNiche` (obligatorio, 2 a 80 caracteres), `subNiche` (opcional, hasta 80), `microNiche` (opcional, hasta 120), `publicLabel` (opcional, 2 a 40).
- **Rótulos**: "Tu nicho principal" · "Subnicho (opcional)" · "Micro nicho (opcional)" · "Etiqueta pública (opcional)".
- **Ayuda**: "Escríbelo con tus palabras. Si ya tienes los tres niveles, puedes aprobarlo ya; si solo tienes el principal, sube a su torre y te ayudo con el resto."
- **Botones**: "Subir a su torre" (con solo el principal o con más) y "Aprobar así" (solo con los tres niveles). El piso base de una torre propia tiene competencia **sin medir** y 3 competidores.
- Si el texto no tiene sentido: frase `niche.topicUnclear` (sección 8).

### 2.7 "No sé, recomiéndame" (pregunta jugada)

Recomienda un **puesto**, no un camino completo. Una sola pregunta, con dos respuestas que se pisan (como en la zona 1):

- **Pregunta (texto)**: "Para recomendarte bien me falta un dato: ¿qué pesa más para ti al empezar?"
- **Respuestas**: `passion` "Un tema que me guste mucho, aunque haya más competencia" · `standOut` "Un tema donde sea más fácil destacar".
- **Con IA**: la petición lleva la fuente de ingreso, la respuesta y los puestos visitados (FR-020).
- **Sin IA (regla visible, sin pesos ocultos)**, entre los puestos visitados en esta visita (si no visitó ninguno, entre los nueve): `passion` → el de **más interés**; `standOut` → el de **menos competencia** y, a igualdad, el de más interés. Si sigue habiendo empate, el primero que visitó (o el primero de la tabla 2.1).
- El puesto recomendado se enciende y PIX dice `incomeSource.recommended` ("Esta es la que te recomiendo. Es solo una sugerencia: tú decides."), ya grabada. No sube por el jugador.
- **Pie (texto)**: "Es una recomendación, no una decisión: puedes elegir cualquier otro puesto."

### 2.8 Textos de pantalla (no se graban)

- Estado al subir a la torre: "Piso 1 · {nicho} · {n} competidores"; "Piso 2 · Subnicho · {nivel}"; "Piso 3 · Micro nicho · {nivel}"; "Cima".
- Botón de acción: "Subir" (en un puesto) · "Bajar un piso" · "Izar mi bandera" (junto al mástil) · "Volver a los puestos" (portal).
- Tarjeta **"Iza tu bandera"**: rótulos "Nicho principal", "Subnicho", "Micro nicho" (cada uno con su barra de competencia), "Ventaja", "Riesgo", "Etiqueta pública" con la ayuda "Es la forma corta en que tu influencer contará de qué habla. De 2 a 40 caracteres."; botones "Aprobar" y "Probar otro camino"; pie "Nada queda decidido hasta que pulses Aprobar. La competencia es una orientación, no un dato medido."
- Aviso en la tarjeta si hay algo propio: "Tu subnicho o tu micro nicho no está medido. Puedes aprobarlo igual."
- Opción recomendada: estrella y "Recomendada".
- Mientras la IA trabaja: "Preparando opciones…"

### 2.9 Lo que queda sin uso (D79)

- La **escalera de ejemplo del yunque** (versión anterior, 2.2) y las alturas de torres 1,0 · 0,6 · 0,3: se retiran. La idea pasa a la torre: cada piso tiene menos competencia que el de abajo.
- Las **notas del radar** pasan a ser las notas de los puestos (2.1 y sección 8, grupo B), con el mismo contenido acortado.
- Los **temas sugeridos** del yunque pasan a ser los subnichos de respaldo (2.5).

---

## 3. Zona 3 · Audiencia (plaza y cápsula)

`zoneId: 'audience'` · Pregunta rectora (F01): **¿A qué audiencia se dirige?** La factoría no fija una lista; los campos salen del prompt maestro.

### 3.1 Ficha corta (al hablar con una persona)

Cuatro rótulos, en este orden: **Edad** · **País** · **Qué busca** · **Cuánto puede gastar**. Un campo sin dato se muestra **"Sin dato"** (nunca se inventa, FR-027).

### 3.2 Campos de la pieza (prompt maestro)

Para la principal y, si la hay, la secundaria: `age` (Edad), `sex` (Sexo), `countries` (Países), `interests` (Intereses), `problems` (Problemas), `desires` (Deseos), `spending` (Poder adquisitivo). Los que falten van a `pendingFields`. Rótulos de la cápsula: **"Principal"** y **"Secundaria (opcional)"**.

### 3.3 "Otra persona" (terminal)

| Campo | Obligatorio | Forma | Rótulo y ayuda |
|---|---|---|---|
| `name` | Sí | texto, 2 a 30 | "Un nombre o apodo" · "Solo para reconocerla en la plaza. Inventado, no de una persona real." |
| `age` | No | número 13 a 99, o vacío | "Edad aproximada" |
| `sex` | No | `female`, `male`, `other`, `any` | "Sexo" · opciones "Mujer", "Hombre", "Otro", "Da igual" |
| `countries` | No | texto, hasta 80 | "País o países" |
| `interests` | No | texto, hasta 120 | "Qué le interesa" |
| `problems` | Uno de los dos | texto, hasta 140 | "Qué problema tiene" |
| `desires` | Uno de los dos | texto, hasta 140 | "Qué desea lograr" |
| `spending` | No | `low`, `medium`, `high` | "Cuánto puede gastar" · "Poco", "Algo", "Bastante" |

- El globo de la persona propia muestra su problema o, si no lo hay, su deseo.
- Sin IA, la persona propia aparece **"sin evaluar"**: no se ilumina ni se avisa de desajuste (plan, zona 3).
- Rótulo del estado: "Sin evaluar".

### 3.4 Textos de pantalla (no se graban)

- Mientras la IA trabaja: "Invitando personas a la plaza…"
- Botón de la cápsula: "Sacar", "Hacer principal".
- Aviso en la tarjeta para una persona no iluminada: "Esta persona no encaja del todo con tu nicho. Puedes aprobarla igual."

---

## 4. Zona 4 · Tiempo disponible (balanza y torre)

`zoneId: 'timeAvailable'` · Pregunta rectora (F01): **¿Cuánto tiempo real puede dedicar el creador?** Ayuda oficial: **"No estoy seguro, ayúdame a estimarlo"** (F01: no es una recomendación de la IA). Esta zona no usa IA.

### 4.1 Balanza de la semana

- **Horas despiertas de referencia**: **112 horas a la semana** (16 horas al día durante 7 días). Se muestra: "Una semana tiene unas 112 horas despierto."
- **Bloques** (horas a la semana, de 0 a 80, de una en una, empiezan en 0):

| id | Rótulo | Ayuda |
|---|---|---|
| `work` | Trabajo | Incluye los traslados. |
| `family` | Familia | Tiempo con la familia y cuidados. |
| `rest` | Descanso | Comer, ocio y desconectar (el sueño ya está descontado). |
| `study` | Estudio | Clases y tareas. |
| `other` | Otros | Casa, compras, trámites. |

- **Horas libres** = 112 − suma de los bloques.
- **Piso señalado** (pista, nunca elige): el piso más alto que no supere las horas libres: 10 o más → **10 h**; de 5 a menos de 10 → **5 h**; de 0 (excluido) a menos de 5 → **2 h**. Cero o menos → no señala ninguno y PIX dice `timeAvailable.balanceZero`.
- **Privacidad**: los bloques solo viven en la pantalla de la balanza; no se guardan ni se envían (FR-031, SC-006).

### 4.2 Pisos de la torre (fijos, no de la IA)

"Crear" significa generar con IA las imágenes o videos del influencer; "editar" incluye escribir el texto de la publicación.

| Piso | Publicaciones a la semana (`weeklyPosts` máximo) | Rutina (texto en pantalla) |
|---|---|---|
| **2 h** | **2** | 2 publicaciones a la semana. Unos 50 minutos para crearlas, 40 para editar y escribir el texto, y 30 para responder comentarios. |
| **5 h** | **3** | 3 publicaciones a la semana. 2 horas para crear, 1 hora y media para editar, 1 hora para responder y media hora para planear. |
| **10 h** | **5** | 5 publicaciones a la semana. 4 horas para crear, 3 para editar, 2 para responder y 1 para planear y ver qué funcionó. |

Rótulo de cada piso: "2 horas a la semana", "5 horas a la semana", "10 horas a la semana". Resumen para la pieza (`content`): "N horas a la semana".

### 4.3 "Otra cantidad" (terminal)

- Número entero de **1 a 40** horas a la semana. Fuera de rango (texto): "Escribe un número entre 1 y 40."
- **Piso más cercano** (para la rutina y para el detector): menos de 3,5 → **2 h**; de 3,5 a menos de 7,5 → **5 h**; 7,5 o más → **10 h**.
- Texto bajo la rutina: "Te muestro la rutina del piso más cercano a tus horas."

---

## 5. Zona 5 · Meta a 90 días (detector)

`zoneId: 'goal90Days'` · Pregunta rectora (F01): **¿Qué resultado medible se busca en 90 días?**

### 5.1 Los cuatro criterios del detector

En este orden. Si fallan varios, PIX dice **el primero** que falla (sección 8).

| Criterio | id | Se cumple si | Frase si falla |
|---|---|---|---|
| Tiene número | `number` | `target` es un número mayor que 0 | `goal90Days.broken.number` |
| Tiene fecha | `date` | `deadlineDays` es 90 | `goal90Days.broken.date` |
| Cabe en tu tiempo | `fitsTime` | `weeklyPosts` es menor o igual que las publicaciones del piso aprobado (2, 3 o 5) | `goal90Days.broken.time` |
| Va con tu fuente de ingreso | `tiedToIncome` | `indicator` está en la lista de la fuente de ingreso aprobada (5.2) | `goal90Days.broken.income` |

Rótulos en pantalla: "Número", "Fecha (90 días)", "Cabe en tu tiempo", "Va con tu fuente de ingreso".

### 5.2 Indicadores y su vínculo con cada fuente de ingreso

**Cómo se sabe la fuente aprobada.** La pieza `incomeSource` guarda el texto de la opción, no su id. La aplicación compara ese texto con los nombres de las cinco opciones de la zona 1 (`ugc`, `affiliate`, `digital`, `subscriptions`, `sponsorships`). Si no coincide con ninguno, es una **fuente propia** ("Otra") y se usa la clave `ownSource` de estas tablas.

| id | Rótulo | Ligado a |
|---|---|---|
| `followers` | Seguidores nuevos | `affiliate`, `digital`, `subscriptions`, `sponsorships`, `ownSource` |
| `portfolioPieces` | Piezas de muestra (portafolio) | `ugc` |
| `brandPitches` | Propuestas enviadas a marcas | `ugc`, `sponsorships` |
| `deals` | Acuerdos cerrados con marcas | `ugc`, `sponsorships` |
| `linkClicks` | Clics en tus enlaces de afiliado | `affiliate` |
| `sales` | Ventas o encargos | `affiliate`, `digital`, `ownSource` |
| `waitlist` | Personas interesadas (lista de espera) | `digital`, `subscriptions`, `ownSource` |
| `subscribers` | Miembros o suscriptores | `subscriptions` |
| `posts` | Publicaciones | ninguna (publicar es el medio, no el vínculo con el ingreso) |
| `custom` | Otro indicador (lo escribe el jugador en su meta propia) | `ownSource` |

**Fuente propia (`ownSource`)**: valen `followers`, `sales`, `waitlist` y `custom`. Son los indicadores generales que sirven para casi cualquier forma de ingreso (audiencia, interés previo y primeras ventas o encargos); `custom` deja medir algo propio de esa fuente. No vale `posts`, por la misma razón que en las demás.

Por qué (coherente con la zona 1): en UGC la marca compra el contenido, no los seguidores, así que una meta de seguidores no va ligada a UGC; patrocinios, suscripciones, afiliados y productos digitales sí piden audiencia.

### 5.3 Metas trampa (contenido, `trap: true`)

Nunca abren la tarjeta ni se pueden aprobar (FR-040). Se rompen siempre. Entre todas cubren los cuatro criterios.

| id | Texto | Campos | Primer criterio que falla | Explicación (texto bajo la meta rota) |
|---|---|---|---|---|
| `trap-viral` | Hacerme viral | todos `null` | número | "Suena bien, pero no se puede medir ni tiene fecha. Lo viral no se planea." |
| `trap-famous` | Ser famoso | todos `null` | número | "No dice cuánto ni para cuándo, y la fama no paga sola." |
| `trap-everyone` | Gustarle a todo el mundo | todos `null` | número | "Nadie le gusta a todo el mundo, y no se puede contar." |
| `trap-someday` | Lograr cien ventas algún día | `indicator: sales`, `target: 100`, resto `null` | fecha | "Tiene número, pero 'algún día' no es una fecha." |
| `trap-threeaday` | Publicar tres veces al día durante 90 días | `indicator: posts`, `target: 270`, `deadlineDays: 90`, `weeklyPosts: 21` | tiempo | "Ningún piso de la torre sostiene veintiuna publicaciones a la semana." |
| `trap-postsonly` | Publicar 24 veces en 90 días, dos por semana | `indicator: posts`, `target: 24`, `deadlineDays: 90`, `weeklyPosts: 2` | fuente de ingreso | "Publicar es el medio. Una buena meta dice qué te acerca a tu fuente de ingreso." |

La zona muestra al menos dos; se recomienda mostrar las seis.

### 5.4 Metas buenas de ejemplo (práctica con el detector)

Dos por fuente de ingreso; la zona muestra las dos de la fuente aprobada. Todas con `deadlineDays: 90` y `weeklyPosts: 2`, así que pasan con cualquier piso. Son para practicar: llevan el rótulo **"Ejemplo"** y no se aprueban (ver dudas, sección 10).

| Fuente | id | Texto | `indicator` | `target` |
|---|---|---|---|---|
| `ugc` | `ex-ugc-portfolio` | Crear 5 piezas de muestra para tu portafolio en 90 días, publicando dos veces por semana. | `portfolioPieces` | 5 |
| `ugc` | `ex-ugc-pitches` | Enviar 4 propuestas a marcas en 90 días, publicando dos veces por semana. | `brandPitches` | 4 |
| `affiliate` | `ex-aff-clicks` | Lograr 25 clics en tus enlaces de afiliado en 90 días, publicando dos veces por semana. | `linkClicks` | 25 |
| `affiliate` | `ex-aff-sales` | Conseguir 2 ventas con tu enlace de afiliado en 90 días, publicando dos veces por semana. | `sales` | 2 |
| `digital` | `ex-dig-waitlist` | Reunir 15 personas interesadas en tu producto en 90 días, publicando dos veces por semana. | `waitlist` | 15 |
| `digital` | `ex-dig-sales` | Vender tu producto a 2 personas en 90 días, publicando dos veces por semana. | `sales` | 2 |
| `subscriptions` | `ex-sub-waitlist` | Reunir 10 personas interesadas en tu club en 90 días, publicando dos veces por semana. | `waitlist` | 10 |
| `subscriptions` | `ex-sub-members` | Conseguir 2 miembros para tu club en 90 días, publicando dos veces por semana. | `subscribers` | 2 |
| `sponsorships` | `ex-spo-pitches` | Enviar tu media kit a 3 marcas en 90 días, publicando dos veces por semana. | `brandPitches` | 3 |
| `sponsorships` | `ex-spo-deal` | Cerrar tu primera colaboración con una marca en 90 días, publicando dos veces por semana. | `deals` | 1 |
| `ownSource` | `ex-oth-waitlist` | Reunir 10 personas interesadas en lo que ofreces en 90 días, publicando dos veces por semana. | `waitlist` | 10 |
| `ownSource` | `ex-oth-sales` | Conseguir 2 ventas o encargos en 90 días, publicando dos veces por semana. | `sales` | 2 |

### 5.5 Plantillas de respaldo (sin IA), por fuente de ingreso y piso

Sirven cuando no hay IA o la IA falla (FR-048). Tres por fuente, una recomendada (★). El juego las rellena con lo aprobado: `{target}` según el piso, `{weeklyPosts}` = publicaciones del piso (2, 3 o 5), `{label}` = etiqueta pública del nicho aprobado. Todas con `deadlineDays: 90`, así que pasan el detector con su propio piso. `incomeLink` = la fuente aprobada.

Forma del texto: **"{verbo} {target} {unidad} en 90 días, con {weeklyPosts} publicaciones a la semana."** La unidad tiene singular y plural para `target = 1`.

| Fuente | id | ★ | Verbo y unidad (singular / plural) | `indicator` | `target` 2 h / 5 h / 10 h |
|---|---|---|---|---|---|
| `ugc` | `fb-ugc-portfolio` | ★ | Crear · pieza de muestra para tu portafolio / piezas de muestra para tu portafolio | `portfolioPieces` | 6 / 10 / 15 |
| `ugc` | `fb-ugc-pitches` | | Enviar · propuesta a una marca que encaje con {label} / propuestas a marcas que encajen con {label} | `brandPitches` | 5 / 10 / 20 |
| `ugc` | `fb-ugc-deals` | | Cerrar · encargo con una marca / encargos con marcas | `deals` | 1 / 2 / 3 |
| `affiliate` | `fb-aff-followers` | ★ | Sumar · seguidor nuevo interesado en {label} / seguidores nuevos interesados en {label} | `followers` | 100 / 250 / 500 |
| `affiliate` | `fb-aff-clicks` | | Lograr · clic en tus enlaces de afiliado, siempre marcados como tales / clics en tus enlaces de afiliado, siempre marcados como tales | `linkClicks` | 30 / 80 / 150 |
| `affiliate` | `fb-aff-sales` | | Conseguir · venta con tu enlace de afiliado / ventas con tu enlace de afiliado | `sales` | 3 / 8 / 15 |
| `digital` | `fb-dig-waitlist` | ★ | Reunir · persona interesada en tu producto / personas interesadas en tu producto | `waitlist` | 20 / 50 / 100 |
| `digital` | `fb-dig-followers` | | Sumar · seguidor nuevo interesado en {label} / seguidores nuevos interesados en {label} | `followers` | 100 / 250 / 500 |
| `digital` | `fb-dig-sales` | | Vender tu producto a · persona / personas | `sales` | 3 / 10 / 20 |
| `subscriptions` | `fb-sub-followers` | ★ | Sumar · seguidor nuevo interesado en {label} / seguidores nuevos interesados en {label} | `followers` | 150 / 300 / 600 |
| `subscriptions` | `fb-sub-waitlist` | | Reunir · persona interesada en tu club / personas interesadas en tu club | `waitlist` | 15 / 40 / 80 |
| `subscriptions` | `fb-sub-members` | | Conseguir · miembro para tu club / miembros para tu club | `subscribers` | 3 / 10 / 20 |
| `sponsorships` | `fb-spo-followers` | ★ | Sumar · seguidor nuevo interesado en {label} / seguidores nuevos interesados en {label} | `followers` | 150 / 300 / 600 |
| `sponsorships` | `fb-spo-pitches` | | Enviar tu media kit a · marca que encaje con {label} / marcas que encajen con {label} | `brandPitches` | 3 / 8 / 15 |
| `sponsorships` | `fb-spo-deals` | | Cerrar · colaboración con una marca, marcada como publicidad / colaboraciones con marcas, marcadas como publicidad | `deals` | 1 / 1 / 2 |
| `ownSource` | `fb-oth-followers` | ★ | Sumar · seguidor nuevo interesado en {label} / seguidores nuevos interesados en {label} | `followers` | 100 / 250 / 500 |
| `ownSource` | `fb-oth-waitlist` | | Reunir · persona interesada en lo que ofreces / personas interesadas en lo que ofreces | `waitlist` | 15 / 40 / 80 |
| `ownSource` | `fb-oth-sales` | | Conseguir · venta o encargo / ventas o encargos | `sales` | 2 / 5 / 10 |

Por qué la recomendada: en UGC, el portafolio es lo que se controla primero; en afiliados, patrocinios y suscripciones hace falta audiencia antes de vender; en productos digitales, una lista de espera prueba que el problema es real antes de crear el producto (F11, sección 44: prueba de demanda).

### 5.5.1 Qué meta queda recomendada (IA más respaldo)

La IA devuelve de 3 a 5 metas; la aplicación pasa cada una por el detector y descarta las que no pasan (contrato, A10). Después arma las tres que se muestran con esta regla, visible y sin pesos ocultos:

1. **La recomendada de la IA sobrevivió**: queda recomendada y se muestra primero. Se completan las otras dos con las metas válidas de la IA en el orden en que llegaron.
2. **La recomendada de la IA se descartó**: ninguna meta de la IA queda recomendada. Se muestra la plantilla ★ de la fuente aprobada (rellenada con el piso) como recomendada, más las dos primeras metas válidas de la IA.
3. **Quedan menos de tres válidas**: se completa con las plantillas de respaldo de la fuente, primero la ★ y luego en el orden de la tabla 5.5, saltando las que repiten un `indicator` ya presente. Si la recomendada de la IA sigue, la ★ entra sin estrella; si no, la ★ es la recomendada (punto 2).
4. **Ninguna válida, o sin IA**: las tres plantillas de la fuente, con la ★ recomendada.

Siempre hay exactamente tres metas y exactamente una recomendada. Cuando entra una plantilla, la tarjeta no dice que la propuso la IA (`origin: catalog`).

Ejemplo rellenado (afiliados, piso de 5 h, etiqueta "Escapadas en tren"): "Sumar 250 seguidores nuevos interesados en Escapadas en tren en 90 días, con 3 publicaciones a la semana."

### 5.6 Meta propia ("Mi meta", terminal)

| Campo | Forma | Rótulo |
|---|---|---|
| `indicator` | uno de la tabla 5.2 | "Qué vas a medir" |
| `target` | número entero de 1 a 100000, o vacío | "Cuánto (un número)" |
| `deadlineDays` | 90 por defecto; el jugador puede borrarlo | "Plazo" · "90 días" |
| `weeklyPosts` | número de 0 a 30; viene puesto el del piso aprobado | "Publicaciones a la semana" |
| `text` | opcional, hasta 140 | "Descríbela con tus palabras (opcional)" |

Si se rompe, la tarjeta permite aprobarla igual y muestra: **"No cumple: {criterios}. Puedes aprobarla igual; el jefe la revisará contigo."** (D72).

### 5.7 Textos de pantalla (no se graban)

- Nota fija en la tarjeta y bajo las tres metas: **"Es una meta para medir tu avance, no un resultado garantizado."**
- Rótulos de la tarjeta: "Meta", "Número", "Fecha", "Fuente de ingreso ligada".
- Meta recomendada: "Recomendada".

---

## 6. Datos útiles mientras la IA trabaja

Van dentro de las frases `*.waiting` de la sección 8 (grabadas), basados en F01 y en la especificación maestra:

- Nicho: un nicho claro ayuda a decidir qué publicar y qué no (F01, secciones 7 y 8: el nicho operativo orienta contenido y monetización).
- Audiencia: es más fácil hablarle a una persona concreta que a todo el mundo (004/FR-022).
- Meta: una meta a 90 días sirve para medir el avance y ajustar el plan (F12: medir, aprender, ajustar).

---

## 7. Reglas que el contenido fija (para `application/zones/`)

| Regla | Valor | Dónde |
|---|---|---|
| ~~Altura de torres en el yunque~~ (retirada, D79) | ~~1,0 · 0,6 · 0,3~~ | — |
| Recomendar un puesto sin IA | entre los visitados (o los nueve): `passion` → más interés; `standOut` → menos competencia, luego más interés; empate → primero visitado o primero de la tabla | 2.7 |
| Competidores por nivel | base: alto 6, medio 4, sin medir 3; subnicho y micro nicho: alto 3, medio 2, bajo 1, sin medir 0 | 2.3 |
| Competencia del respaldo | subnicho: un nivel por debajo del puesto; micro nicho: sin medir | 2.5 |
| Tandas nuevas por piso | 5 (quince opciones); después se repasan | 2.4 |
| Caídas en la torre | dejarse caer o "Bajar un piso" → piso de abajo; salto fallido → mismo piso; sin perder chispas (propuesto) | 2.3 |
| Horas despiertas | 112 | 4.1 |
| Piso señalado por la balanza | ≥10 → 10; ≥5 → 5; >0 → 2; ≤0 → ninguno | 4.1 |
| Otra cantidad | 1 a 40; <3,5 → 2; <7,5 → 5; si no → 10 | 4.3 |
| Publicaciones por piso | 2 h → 2; 5 h → 3; 10 h → 5 | 4.2 |
| Orden de los criterios | número, fecha, tiempo, fuente de ingreso | 5.1 |
| Indicadores por fuente | tabla | 5.2 |

---

## 8. Frases fijas de PIX (se graban con la voz de Norah)

Claves estables: cada clave es también el nombre del audio, `assets/audio/pix/<clave>.mp3`. Si cambia el texto, hay que regrabar. Lo que escriben la IA o el jugador **no** está aquí (D60, D66). Tampoco se graban los rótulos ni los textos de pantalla. Las notas de los puestos de la zona 2 se proponen grabadas (grupo B).

**Reutilizada (ya grabada en la zona 1, no se vuelve a grabar):** `incomeSource.recommended`, para la recomendación sin IA de la zona 2.

### Zona 2 · Nicho, escalada de la especialidad (D77 a D79, 2026-11-30)

*Pendiente de aprobación del dueño (spec, pregunta Z2-6). Las frases son cortas, en tú, sin cifras ni promesas, y explican la jerga la primera vez: "subnicho" en `niche.climb.base`, "micro nicho" en `niche.climb.sub` (FR-053).*

**Grupo A · nuevas, necesarias (14 frases, 1.612 caracteres con espacios, 295 palabras; de 54 a 169 caracteres).** La presentación (`niche.climb.intro`) tiene 35 palabras: de 10 a 15 segundos (D62).

| Clave | Cuándo | Frase |
|---|---|---|
| `niche.climb.intro` | Presentación de la zona, la primera vez | Esta es la zona del nicho. Cada puesto es un tema grande. Acércate al que te llame la atención y sube a su torre. Cuanto más subas, más concreto y más tuyo será el tema. |
| `niche.climb.stall` | La primera vez que se acerca a un puesto, tras su nota | Si este tema te gusta, pulsa Subir. En la torre no queda nada decidido: puedes bajar y volver a los puestos cuando quieras. |
| `niche.climb.base` | Primera llegada a un piso base | Este es el piso del tema grande: mira cuánta gente hay. Enfrente tienes tres subnichos, partes más pequeñas del tema. Salta al que te guste. |
| `niche.climb.waiting` | Mientras la IA prepara una tanda (dato útil, FR-008) | Estoy preparando opciones con tu tema y tu fuente de ingreso. Un dato: un nicho claro te ayuda a decidir qué publicar y qué no. |
| `niche.climb.edges` | La primera vez que aparecen plataformas con competencia | El color del borde muestra la competencia: rojo es mucha, amarillo, media, y verde, poca. Es una orientación general, no un dato medido. |
| `niche.climb.sub` | Primera llegada a un subnicho | Subiste a un subnicho: aquí hay menos gente. Enfrente tienes micro nichos, rincones muy concretos del tema. Salta al que más te guste. |
| `niche.climb.micro` | Primera llegada a un micro nicho | Estás en un micro nicho. Aquí suele ser más fácil destacar, aunque el público es más pequeño. Arriba te espera la cima. |
| `niche.climb.summit` | Primera llegada a la cima | Llegaste a la cima. Desde aquí se ve tu especialidad completa. Si te convence, iza tu bandera. Si no, déjate caer y prueba otro camino. |
| `niche.climb.options` | Tras un rato en un piso sin saltar, una vez por zona | ¿Ninguna te convence? Pide otras opciones, vuelve a las anteriores o escribe la tuya. |
| `niche.climb.allSeen` | Al agotar las tandas nuevas de un piso | Ya viste todas las opciones que preparé para este piso. Puedes repasarlas o escribir la tuya. |
| `niche.climb.own` | Al crear una plataforma propia | Esta plataforma es tu idea. Su competencia no está medida: piénsala con calma antes de decidir. |
| `niche.climb.down` | Al bajar un piso (dejarse caer o botón) | Bajaste un piso. Desde aquí puedes probar otro camino. |
| `niche.climb.recommend` | Al acercarse a "No sé, recomiéndame" | Te ayudo a elegir un puesto con tu fuente de ingreso y los temas que ya miraste. Solo te pregunto una cosa. |
| `niche.climb.approved` | Al aprobar, con la bandera izada | ¡Bandera arriba! Tu especialidad quedó aprobada y ya se abrió el puente a la zona de audiencia. |

**Grupo B · notas de los puestos, recomendadas (9 frases, 880 caracteres, 132 palabras; de 87 a 110 caracteres).** Antes eran notas del radar solo en texto; se proponen grabadas para que PIX hable al acercarse a cada puesto, como en la zona 1. Si no se graban, se muestran escritas.

| Clave | Frase |
|---|---|
| `niche.stall.tech` | Inteligencia artificial y tecnología: mucho interés, y todavía quedan rincones poco cubiertos. |
| `niche.stall.lifestyle` | Lifestyle: un tema muy amplio, con mucho público y muchísimas cuentas. Pide un enfoque claro. |
| `niche.stall.fashionBeauty` | Moda y belleza: mucho interés y mucha competencia. Funciona mejor con un estilo o un público muy definidos. |
| `niche.stall.fitnessWellness` | Fitness y wellness: mucha demanda y muchas cuentas. Ojo: un influencer virtual no da indicaciones médicas. |
| `niche.stall.travel` | Viajes: interés constante y mucha competencia. Un tipo de viaje concreto ayuda a destacar. |
| `niche.stall.gaming` | Gaming: una comunidad enorme y muy activa, con mucha competencia. Un juego o un estilo concreto ayuda. |
| `niche.stall.financeBusiness` | Finanzas y negocios: interés estable. Ojo: un influencer virtual no puede dar asesoría financiera profesional. |
| `niche.stall.entertainment` | Entretenimiento: mucho público y muchísimas cuentas. Un formato propio marca la diferencia. |
| `niche.stall.artPhoto` | Arte, fotografía y estética visual: interés estable, con espacio para un estilo propio. |

**Se siguen usando, ya grabadas (6):** `niche.focus.other` (terminal "Otro"), `niche.topicUnclear` ("Escribir la mía" y "Otro"), `niche.publicLabel` (tarjeta de la bandera, si se mantiene "etiqueta pública", pregunta Z2-3), `niche.changeWarn`, `incomeSource.recommended` (puesto recomendado) y `world.proposalsFailed`.

**Quedan sin uso (7 frases, 1.026 caracteres):** `niche.intro`, `niche.focus.radar`, `niche.focus.anvil`, `niche.anvilDone`, `niche.waiting`, `niche.pathsReady` y `niche.focus.recommend`. Hablan de señales, radar, yunque o caminos. Se retiran de `pix-lines.js` y se borran sus audios de `assets/audio/pix/` cuando la escalada esté en verde (tasks, Fase 2b).

**Costo estimado** al precio de D75 (978 créditos por 4.886 caracteres, unos 0,2 créditos por carácter): grupo A, unos 320 a 350 créditos; grupo B, unos 175. El precio exacto se consulta antes de grabar y lo confirma el dueño.

### Zona 2 · Nicho, versión anterior (11, D69; 7 sin uso desde D79)

| Clave | Frase |
|---|---|
| `niche.intro` | Esta es la zona del nicho. Flotan nueve señales, una por tema. Recoge las que te llamen la atención y lánzalas al radar. No son chispas: solo me cuentan qué te interesa. Luego, en el yunque, lo hacemos más concreto. |
| `niche.focus.radar` | Este es el radar. Las luces muestran cuánto interés hay por el tema, y las torres, cuánta competencia. Es una orientación general, no un dato medido. |
| `niche.focus.anvil` | Este es el yunque. Junta una señal con un tema tuyo y baja tres niveles: nicho principal, subnicho y micro nicho, que es un rincón muy concreto del tema. |
| `niche.anvilDone` | Mira cómo bajan las torres. Cuanto más concreto es el tema, suele ser más fácil destacar. |
| `niche.waiting` | Estoy armando caminos con tu tema y tu fuente de ingreso. Mientras tanto, un dato: un nicho claro te ayuda a decidir qué publicar y qué no. |
| `niche.pathsReady` | Listo, ya aparecieron los caminos. Cada uno tiene su ventaja y su riesgo. El de la estrella es mi recomendación, pero puedes subir al que prefieras. |
| `niche.focus.other` | Esta terminal es para otro nicho. Si ya tienes el tuyo, escríbelo y partimos de ahí. |
| `niche.focus.recommend` | Si no sabes cuál elegir, te ayudo con tu fuente de ingreso y las señales que recogiste. Si aún no tienes ninguna, recoge una primero. |
| `niche.topicUnclear` | Ese tema no lo entendí bien. ¿Me lo cuentas con otras palabras? |
| `niche.publicLabel` | Antes de aprobar, mira la etiqueta pública: es la forma corta en que tu influencer contará de qué habla. Puedes cambiarla. |
| `niche.changeWarn` | Si cambias de nicho, tu audiencia y tu meta quedarán por revisar. No se borra nada. |

### Zona 3 · Audiencia (7)

| Clave | Frase |
|---|---|
| `audience.intro` | Esta es la plaza de conversaciones. Aquí hay personas que podrían seguir a tu influencer, cada una con un globo que dice lo que busca. Habla con ellas y lleva a tu cápsula a la que quieras ayudar. |
| `audience.waiting` | Estoy invitando a la plaza a personas que encajan con tu nicho. Un dato: es más fácil hablarle a una persona concreta que a todo el mundo. |
| `audience.litNote` | Las que brillan son las que tu nicho puede ayudar de verdad. Brillar no las elige: eso lo decides tú. |
| `audience.focus.capsule` | Esta es tu cápsula. La primera persona que traigas será la principal y, si quieres, puedes sumar una secundaria. Nunca más de dos. |
| `audience.noPrimary` | Para aprobar necesito al menos una persona principal en la cápsula. |
| `audience.mismatch` | Esta persona no brilla con tu nicho. Puedes llevarla igual, pero quizá no encuentre en tu contenido lo que busca. Tú decides. |
| `audience.focus.other` | Esta terminal es para otra persona. Descríbela con tus palabras y aparecerá en la plaza como una más. |

### Zona 4 · Tiempo disponible (9)

| Clave | Frase |
|---|---|
| `timeAvailable.intro` | Esta es la zona del tiempo. Aquí vale más poco y constante que mucho y abandonar. Si no sabes cuántas horas tienes, la balanza te ayuda a estimarlo. Si ya lo sabes, sube directo a la torre. |
| `timeAvailable.focus.balance` | Esta es la balanza de tu semana. Pon tus horas de trabajo, familia, descanso y estudio, y verás cuántas te quedan libres. Nada de esto se guarda ni se envía. |
| `timeAvailable.balanceResult` | Según tu balanza, este piso es el que mejor encaja. Es solo una pista: no todo el tiempo libre es para crear, y tú eliges dónde quedarte. |
| `timeAvailable.balanceZero` | Con esta semana no te queda tiempo libre para empezar. Revisa los bloques o prueba con el piso de dos horas. |
| `timeAvailable.floor.2` | Piso de dos horas a la semana. Dos publicaciones: unos cincuenta minutos para crearlas, cuarenta para editar y escribir el texto, y media hora para responder. Es poco, y se puede sostener. |
| `timeAvailable.floor.5` | Piso de cinco horas. Tres publicaciones a la semana: dos horas para crear, hora y media para editar, una hora para responder y media hora para planear. |
| `timeAvailable.floor.10` | Piso de diez horas. Cinco publicaciones a la semana: cuatro horas para crear, tres para editar, dos para responder y una para planear y ver qué funcionó. |
| `timeAvailable.focus.other` | Si tu cantidad de horas es otra, escríbela aquí y te muestro la rutina del piso más cercano. |
| `timeAvailable.changeWarn` | Si cambias tu tiempo, tu meta quedará por revisar. No se borra nada. |

### Zona 5 · Meta a 90 días (11)

| Clave | Frase |
|---|---|
| `goal90Days.intro` | Última zona: tu meta a noventa días. Por aquí flotan metas; algunas son buenas y otras son trampa. Pásalas por el detector y mira cuáles aguantan. |
| `goal90Days.focus.detector` | Este es el detector. Una buena meta tiene un número, una fecha de noventa días, cabe en tu tiempo y va ligada a tu fuente de ingreso. |
| `goal90Days.broken.number` | Se rompió: no tiene número. Sin un número no sabrás si la cumpliste. |
| `goal90Days.broken.date` | Se rompió: no tiene fecha. Una buena meta dice para cuándo; aquí, en noventa días. |
| `goal90Days.broken.time` | Se rompió: pide más publicaciones de las que caben en tu tiempo. Mejor una meta que puedas sostener. |
| `goal90Days.broken.income` | Se rompió: no va ligada a tu fuente de ingreso. Busca una que te acerque a ella. |
| `goal90Days.passed` | Se iluminó: tiene número y fecha, cabe en tu tiempo y va con tu fuente de ingreso. Recuerda que es una meta, no una promesa. |
| `goal90Days.waiting` | Estoy armando tres metas con todo lo que decidiste. Un dato: una meta a noventa días sirve para medir tu avance y ajustar el plan. |
| `goal90Days.ready` | Aquí tienes tres metas buenas. La de la estrella es la que te recomiendo, pero puedes elegir cualquiera. |
| `goal90Days.focus.own` | En esta terminal puedes escribir tu propia meta. La pasamos por el detector igual que las demás. |
| `goal90Days.ownBroken` | Tu meta no cumple todos los criterios. Puedes aprobarla igual; lo anoto en tu ficha para revisarlo con el jefe. |

### Comunes (2)

| Clave | Frase |
|---|---|
| `world.proposalsFailed` | Esta vez no pude armar las propuestas. Puedes reintentar, usar el modo guía o escribir la tuya. |
| `world.bossAnnounce` | ¡Lo lograste! Tus cinco piezas están listas y el puente a la plaza central está abierto. Prepárate: el jefe de este mundo viene en camino. |

**Total de la versión aprobada en D75: 40 frases nuevas** (7 de ellas sin uso desde D79), 4.886 caracteres con espacios y 908 palabras (unos 6 minutos de audio); la más corta tiene 63 caracteres y la más larga 215. Las cuatro presentaciones (`*.intro`) tienen entre 26 y 40 palabras, de 10 a 15 segundos cada una (D62).

---

## 9. Glosario (primera vez que aparece, FR-053)

| Término | Explicación corta | Dónde se explica |
|---|---|---|
| Nicho principal | El tema grande de tu influencer, por ejemplo "Viajes". | `niche.climb.intro` y piso base |
| Subnicho | Una parte del tema grande, por ejemplo "Viajar con poco presupuesto". | `niche.climb.base` |
| Micro nicho | Un rincón muy concreto del tema, por ejemplo "Escapadas de fin de semana en tren con mochila". | `niche.climb.sub` |
| Etiqueta pública | La forma corta en que tu influencer cuenta de qué habla. | `niche.publicLabel` y tarjeta |
| Portafolio | Piezas de muestra que enseñas a una marca. | rótulo del indicador |
| Media kit | Un resumen con tus datos y trabajos para enseñar a las marcas. | rótulo de plantilla (ya explicado en la zona 1) |
| Lista de espera | Personas que dicen que les interesa lo que vas a ofrecer, antes de que exista. | rótulo del indicador |

---

## 10. Revisión contra F01 y F11 (hecha por el PM)

- **Nueve nichos oficiales exactos** de F01, más "Otro, dime cuál" y "No sé, recomiéndame": sí (2.1, 2.6, 2.7), como nueve puestos y dos objetos (D79).
- **Nicho en tres niveles más expresión pública** (prompt maestro; F01, secciones 8 y 9): sí, piso base, subnicho y micro nicho de la torre, y etiqueta pública en la bandera (2.3, 2.8).
- **Lecturas como orientación, sin investigación externa ni datos medidos** (F01, sección 14; 004/FR-021): sí, con leyenda fija en la ficha del puesto, la frase `niche.climb.edges` y el rótulo de la tarjeta; el nivel de competencia de la IA se presenta como orientación y el número de competidores sale de una tabla fija, no de la IA (2.3).
- **Campos de audiencia del prompt maestro**, sin mercados ni plataformas (FR-027, FR-028): sí (3.2).
- **Tiempo como "No estoy seguro, ayúdame a estimarlo"**, sin que la IA lo decida (F01): sí (4).
- **Metas medibles a 90 días, ligadas a la fuente de ingreso, presentadas como meta y no como garantía** (F01; F11, sección 33): sí (5).
- **Regla anti-garantías**: las 40 frases no contienen "garantiz", "vas a ganar", "seguro que", "dinero fácil/rápido", símbolos de moneda ni cifras de seguidores; los números van en palabras. Ninguna meta, ejemplo ni plantilla usa dinero. Verbos de meta ("sumar", "reunir", "conseguir"), nunca "vas a".
- **Transparencia comercial** (F11, sección 26): plantillas de afiliados y patrocinios dicen "marcados como tales" y "marcada como publicidad".
- **Sin títulos inventados** (F11, secciones 44 y 46): nichos de salud y finanzas sin consejo profesional; aviso en las notas de los puestos (`niche.stall.fitnessWellness`, `niche.stall.financeBusiness`), en el respaldo (2.5) y en la petición de la IA.
- **Sin datos personales ni de influencers reales**: el nombre de la persona propia se pide inventado.

- **Frases nuevas de la escalada (2026-11-30)**: las 23 (grupos A y B) no contienen "garantiz", "vas a ganar", "seguro que", dinero ni cifras; "suele" en lugar de "es"; la cima no promete éxito ("se ve tu especialidad completa").

### Dudas para el dueño, el arquitecto y seguridad

1. **Filtro de promesas y metas con seguidores.** `containsPromise` (`src/adapters/ai/validate.js`) descarta todo texto con un número seguido de "seguidores". Las metas de la IA y las plantillas de respaldo de seguidores (5.5) tendrán texto como "Sumar 250 seguidores nuevos…" y serían descartadas o marcarían la prueba de contenido. Propuesta: para las metas, que el filtro siga quitando el lenguaje de promesa ("garantizado", "vas a ganar"…) pero acepte un número de seguidores, porque una meta lleva número por definición; o que el texto de la meta lo arme el juego a partir de sus campos. Lo decide el arquitecto con seguridad en T002 y T005, antes de programar los validadores.
2. **Lista de indicadores.** El plan nombra `followers`, `posts`, `sales`, `subscribers`, `other`; este documento cambia `other` por `custom` (para no confundirlo con la fuente "Otra") y añade `portfolioPieces`, `brandPitches`, `deals`, `linkClicks` y `waitlist`, porque sin ellos UGC y patrocinios no tendrían metas propias. Hay que ajustar el contrato (T002).
3. **Fuente de ingreso propia ("Otra").** Se reconoce porque su texto no coincide con ninguna de las cinco opciones. Le asigné `followers`, `sales`, `waitlist` y `custom`, y tres plantillas genéricas (5.2 y 5.5). Conviene que el dueño lo confirme.
4. **Metas de ejemplo no aprobables.** El contrato solo deja aprobar propuestas, plantillas de respaldo o la meta propia. Las metas buenas de ejemplo (5.4) quedan como práctica, con el rótulo "Ejemplo". Si el dueño prefiere poder aprobarlas, basta con tratarlas como plantillas de respaldo.
5. **La audiencia se usa para armar las metas, pero la meta no depende de ella** (FR-038 frente a FR-043). Por eso la zona 3 no tiene frase de aviso al cambiar. Si el dueño quiere que cambiar la audiencia deje la meta por revisar, hay que cambiar las dependencias de la spec 004.
6. *(Sin efecto desde D79: ya no hay yunque.)* **Sin IA en la zona 2**: el yunque arma principal y subnicho. Sugiero que "Otro" pueda abrirse ya relleno con el resultado del yunque, para no escribirlo dos veces. Es un detalle de pantalla que no cambia la spec.
7. **Editar solo la etiqueta pública del nicho.** Recomiendo que **no** deje por revisar a la audiencia ni a la meta. La etiqueta es la expresión pública del nicho, no el nicho operativo (F01, secciones 8 y 9: `NICHE_PUBLIC_POSITIONING` no es `NICHE_OPERATIONAL`), y ni la audiencia ni la meta la usan. Encaja con el contrato (A9): el `content` del nicho resume los tres niveles sin la etiqueta, así que cambiarla se aprueba como cambio pero no propaga "por revisar". Lo confirma el dueño.
8. **Pisos y publicaciones**: 2, 3 y 5 publicaciones para 2, 5 y 10 horas son valores de partida míos, no de la factoría. El dueño puede ajustarlos antes de grabar `timeAvailable.floor.*`.
