# Canonia — Estado del proyecto

**Última actualización:** 2026-12-17
**Regla:** este archivo se lee antes de cualquier cambio y se actualiza al cerrar cada bloque de trabajo (ver `CLAUDE.md`). La parte de arriba describe solo el presente: al cerrar un bloque se **quita** lo hecho de "Dónde estamos", "Siguiente acción" y "Pendiente" (no solo se añade), y antes de proponer el siguiente paso se comprueba contra el código y la bitácora que no esté hecho. Lo antiguo va a `docs/historial/`.

Historial completo hasta el 2026-12-16 (estado anterior y bitácora entera): `docs/historial/estado-hasta-2026-12-16.md`. Registro de decisiones: sección 14 de `ESPECIFICACION_JUEGO_AIIF.md`.

---

## 1. Dónde estamos

- **Mundo 1 jugable en 3D, salvo el jefe.** La sala de PIX Central y las cinco zonas (fuente de ingreso, nicho con la escalada, audiencia, tiempo con "Tu semana en directo" y meta con "Tus 90 días en directo") funcionan con sus modelos 3D finales y la voz de PIX (specs 006 y 007). La zona 5 termina con PIX anunciando al jefe, que todavía no existe (D70).
- **Avatar:** silueta de luz con un rasgo por zona aprobada y el "momento de luz nueva"; el aviso de IA sale al llegar a la primera zona (D110, aprobado en D126). En la pausa están la tarjeta dorada "Tu influencer" (D127) y la tarjeta celeste "Ficha" (D129); el marcador ya no tiene botón Ficha (D128).
- **Servidor en Cloudflare:** IA por OpenRouter con IA de pago baratas que no guardan ni entrenan (spec 008, D97 a D109) y panel de administración con ajustes de IA y anuncios (spec 009 terminada; formas de pantalla de D124 aprobadas).
- **Publicación:** el juego está en canonia.pages.dev; al publicar, el código se junta en un solo archivo (D125). También hay una versión dentro de Claude (https://claude.ai/artifact/K2f5fJyWLFMfbkzJhTE4XY).
- **Código:** la maqueta del jefe está en la rama `010-jefe-mundo-1`, subida a `main`. `node --test`: 1021 pruebas, 1020 pasan, 0 fallan, 1 pendiente (la del jefe en el juego real).

## 2. Siguiente acción

**Jefe del Mundo 1, "el Generalista":** maqueta jugable en canonia.pages.dev/?jefe=1 con el modelo 3D final «Mosaico de pantallas» (D141), golpes muy visibles (D138), premio de 10 chispas (D139), sin ayuda ni opción de saltar (D142), habilidad Impulso con isla de prueba y resumen del Mundo 1 en tarjetitas (D143). Voz elegida: Álvaro Bermúdez (D140); los mensajes del jefe se quedan como están (D144). Spec 010 (D145) y plan (D147) aprobados. Tareas aprobadas (D149; 39 en 6 fases, specs/010-jefe-mundo-1/tasks.md). Siguiente: construcción por fases, fase 0 hecha (contenido aprobado, D150; contrato T003 escrito); fases 1 y 2 hechas y revisadas (T003 a T017: boss-flow.js, guardado, T060 cerrada, operación reviewWorld en el servidor con revisión de seguridad). Siguiente: fase 3, la vista real del encuentro (T018 en adelante), para construir el jefe en el juego real (hoy solo existe en la maqueta). Falta probar en el juego el flujo ganar → revisión → resumen → cierre, y grabar las frases con voz (costo con el dueño antes).

## 3. Pendiente (en orden)

### Terminar el Mundo 1

1. Jefe del Mundo 1: aprobar la spec 010, plan, tareas y construcción en el juego real (la maqueta ya está). Cierra la prueba pendiente de `node --test`.
2. Cierres de la spec 007 (`specs/007-mundo-1-zonas/tasks.md`): revisiones independientes de QA en teléfono (T025, T031, T037, T069), pruebas de cambiar piezas y de jugar sin IA (T043, T044), retirar `WORLD_1_INTERESTS` de `main.js` (T045), revisión del arquitecto (T046, T071), de seguridad (T048, T070), de textos (T049) y prueba del Mundo 1 completo con tiempos por zona (T050).
3. Cierres menores: spec 006 (T019, T033, T049, T052 sin marcar; comprobar si siguen pendientes) y spec 008 (S022, prueba de aceptación en teléfono).
4. Por verificar en el juego: la IA real de la zona 3 a veces falla o tarda (2026-12-09); en la zona 5 acertar la práctica no da chispa aunque D113 lo dice.

### Después

5. **Mundo 2** (F02 Concepto, The Forge, Avatar Smith): leer las etapas internas de F02 y especificarlo.
6. **Mundo 3** (F03 Nombre y biografía, búsqueda guiada D31): solo cuando el Mundo 2 esté especificado.
7. Features sin especificar: mapa y progreso, guardado y exportación. Servidor, tercera etapa (D98): cuentas de jugador y venta de mejoras.

## 4. Preguntas abiertas

1. Nombres en español de los distritos y variación visual de cada mundo.
2. Cuentas y paso de la partida a otro dispositivo (el guardado en el navegador ya está, D39; las cuentas llegan con las mejoras, D99).
3. Medio para las contribuciones voluntarias.
4. Ideas del dueño para después del juego, aún sin contar.
5. Cómo llega la versión con servidor al celular: página instalable o tiendas (D93).
6. Qué mejoras se venden (D93).
7. Cómo se hace el cuerpo del avatar en el Mundo 6 (opciones en `docs/diseno/evolucion-avatar.md`).

## 5. Fases de Spec Kit

| Entrega | Spec | Plan | Tareas | Construcción |
|---|---|---|---|---|
| Base (brief, constitución 1.0.1, mapa de features) | Aprobados (D26, D54) | — | — | — |
| 001 a 004 (versión jugable mínima en 2D) y 005 (plan) | Aprobadas; la 001 la reemplaza la 006 (D50) | Aprobado (D33) | Aprobadas (D35, D40) | Motor 2D retirado; se conserva dominio, aplicación y adaptadores |
| 006 Motor 3D | Aprobada (D50) | Aprobado (D54) | Aprobadas (D55) | Hecha y publicada; 4 tareas sin marcar |
| 007 Zonas 2 a 5 del Mundo 1 | Aprobada (D73) | Aprobado (D74) | Aprobadas (D74) | Jugable; quedan revisiones e integración (ver Pendiente) |
| Jefe del Mundo 1 | Sin escribir (siguiente) | — | — | — |
| 008 Servidor con IA | Aprobada (D103) | Aprobado (D104) | Hechas salvo S022 | Publicada |
| 009 Panel de anuncios | Aprobada (D118) | Aprobado (D119) | Hechas (D120) | Terminada (A024) |
| Mundo 2, Mundo 3, mapa y progreso, guardado y exportación | Sin escribir | — | — | — |

Cada fase termina con un resumen y la aprobación explícita del dueño. No se encadenan fases sin aprobación.

## 6. Mapa del repositorio

| Ruta | Qué es |
|---|---|
| `ESTADO.md` | Este archivo: el presente y la siguiente acción |
| `ESPECIFICACION_JUEGO_AIIF.md` | Especificación del producto y registro de decisiones (sección 14) |
| `CLAUDE.md` | Reglas de trabajo para la IA |
| `docs/historial/` | Estados y bitácoras anteriores |
| `docs-entrada/` | Brief, mapa de features, documento The Influence Foundry y especificación maestra de la factoría (`05-...`, fuente de las zonas de cada mundo) |
| `docs/diseno/` | Diseño de las zonas del Mundo 1 y evolución del avatar |
| `docs/arte/3d/` | Modelos originales, imágenes de diseño y maquetas jugables |
| `src/` | Juego: `domain/`, `application/`, `adapters/`, `presentation/` (mundo 3D y pantallas) y `content/` |
| `tests/` | Pruebas (`node --test`) |
| `functions/`, `wrangler.toml` | Servidor en Cloudflare (IA y anuncios) y migraciones de D1 |
| `admin/` | Panel de administración (ajustes de IA y anuncios) |
| `assets/` | Modelos, audio de PIX, fuentes y anuncios de prueba |
| `scripts/` | Armado para publicar (`build-web.js`), empaquetado y compresión de modelos y audio |
| `factoria-aiif/` | Metodología AIIF, edición pública |
| `specs/` | Una carpeta por especificación |
| `.claude/agents/` | Los seis subagentes: pm, arquitecto, seguridad, frontend, backend, qa |

## 7. Cosas que no se deben romper

- **El piloto no vuelve al repositorio.** La factoría es genérica: sin proyecto de influencer específico ni sus evidencias.
- **Arte y personajes propios.** Se toma el género, no un juego existente; nada debe parecerse a una red social concreta. Todo objeto 3D nuevo se valida contra las imágenes de diseño (D82).
- **Las decisiones del influencer nunca se toman por reflejo.** Solo "Aprobar" escribe una pieza.
- **Finales de línea LF en `factoria-aiif/`.** Si se edita un archivo de ahí, se regeneran su manifiesto y su árbol.
- **IA y privacidad.** Solo IA que no guardan ni entrenan (D102); la clave vive solo en el servidor; sin rastreo ni datos del jugador en los anuncios (D65).
- **Publicar** con `node scripts/build-web.js` (un solo archivo, D125) y siempre con el sí del dueño.
- **Dentro de Claude**, una app propia no puede usar la suscripción del jugador y la IA de la página no navega (D25, D31).

## 8. Bitácora

Solo los últimos días. La bitácora completa hasta el 2026-12-16 está en `docs/historial/estado-hasta-2026-12-16.md`.

| Fecha | Qué pasó |
|---|---|
| 2026-12-15 | Panel: cada pantalla recuerda sus valores de cada forma mientras se edita (volver a Pared recupera altura, ancho y posición). Controles de tamaño, posición y giro rediseñados en filas limpias con valor en pastilla y coma decimal. 983 pruebas pasan. Publicado. Sin commit. |
| 2026-12-15 | Arreglo: al elegir Cinta en el panel, la vista 3D se congelaba (la cinta recorría también el marco de selección, que no tiene material). Ahora solo anima sus dos caras. Publicado con el sí del dueño. Sin commit. |
| 2026-12-15 | Panel de pantallas reorganizado: tarjetas compactas con chips y papelera para eliminar desde la lista; editor por secciones; Guardar fijo abajo. Publicado. Sin commit. |
| 2026-12-15 | Pórtico movido al puente de SALIDA de cada lugar (en la sala, el puente hacia la zona 1), mirando hacia dentro; corrección del dueño a D124. Aviso del pórtico: solo si queda muy bajo sobre su propio puente. 985 pruebas pasan. Publicado. Sin commit. |
| 2026-12-15 | Cinta: muestra un anuncio a la vez repetido a lo largo y cambia al siguiente cada "segundos" (opción 2 elegida por el dueño, anotada en D124). Publicado. Sin commit. |
| 2026-12-15 | Pórtico: los postes van 0,35 m detrás de la cara de la pantalla para que no tapen el anuncio. Publicado. Sin commit. |
| 2026-12-15 | Cinta: se reparte en partes iguales entre sus anuncios (cada uno una vez, imagen entera y marca al lado, separador) y corre despacio; reemplaza la versión de uno a la vez. Anotado en D124. Publicado. Sin commit. |
| 2026-12-15 | Cinta: grosor ajustable 0,5–3 m (columna `grosor`, migración `0003-pantallas-grosor.sql` aplicada en D1 con el sí del dueño). 990 pruebas pasan. Publicado. Sin commit. |
| 2026-12-15 | Cinta: se quita el nombre de la marca; cada imagen queda sola y centrada en su tramo (opción 2 del dueño). Publicado. Sin commit. |
| 2026-12-16 | El dueño da por terminados los anuncios ("los anuncios ya quedaron"): D124 aprobada. |
| 2026-12-16 | D125: el juego no cargaba (ERR_HTTP2_PROTOCOL_ERROR con ~100 módulos). `build-web.js` junta el código con esbuild en `dist/src/game.js`; prueba nueva en `tests/scripts/build-web.test.js`. 992 pruebas, 0 fallan. Publicado (main). Sin commit. |
| 2026-12-16 | Causa real del fallo de carga: una opción experimental de Chrome (chrome://flags) en el computador del dueño; con "Reset all" carga. El juego y el servidor estaban bien (Edge y el celular cargaban). D125 se mantiene: carga más rápido. Sin commit. |
| 2026-12-16 | D126: el dueño probó en el teléfono las mejoras de D110 (aviso de IA y silueta de luz) y las aprueba; su cómo pasa a [Decidido]. Pregunta si la tarjeta "Tu influencer" es la ficha actual. Sin commit. |
| 2026-12-16 | D127: el dueño aprueba la maqueta de la tarjeta "Tu influencer" (https://claude.ai/artifact/2jc8SKyn8zVf4jSqmAez9W). Programada: botón dorado con "NUEVO" en la pausa y tarjeta con avatar, luz N de 5, cinco rasgos con lo elegido, frase de PIX y botones "Seguir jugando" y "Ver ficha". El nombre del Mundo 3 aún no existe: sale "Sin nombre aún". 1000 pruebas, 999 pasan, 0 fallan, 1 pendiente. Publicado (main). Sin commit. |
| 2026-12-16 | D128: se quita el botón "Ficha" del marcador (el dueño lo confundía con la tarjeta nueva). Queda solo la pausa, que lleva el contador de piezas por revisar; en el menú de pausa siguen "Ficha" (con "N por revisar") y "Tu influencer". 1000 pruebas, 999 pasan, 0 fallan, 1 pendiente. Publicado (main). Sin commit. |
| 2026-12-16 | D129: el botón "Ficha" de la pausa pasa a ser una tarjeta celeste como la dorada de "Tu influencer" (icono, título y "Lo que elegiste en cada zona" o "N por revisar"). 999 pruebas pasan, 0 fallan. Publicado (main). Sin commit. |
| 2026-12-16 | Commits `b92d038` (D125) y `be08204` (D126 a D129) subidos a `main` en GitHub. |
| 2026-12-16 | Pedido del dueño: ordenar estado y especificación para que muestren solo lo vigente. `ESTADO.md` reescrito (de 411 a unas 120 líneas); lo anterior, con la bitácora entera, pasa a `docs/historial/estado-hasta-2026-12-16.md`. En la especificación se corrigen textos de estado y se citan las decisiones que ya cerraban marcas; en `specs/007-mundo-1-zonas/tasks.md` se marcan las tareas probadas como hechas. Regla nueva en `CLAUDE.md`. `node --test`: 1000, 999 pasan, 0 fallan, 1 pendiente. Sin commit. |
| 2026-12-16 | D130 a D132 (sí del dueño): la primera versión usa el servidor y canonia.pages.dev (sección 10 y 8 enmendadas), subtítulo "Crea tu influencer" aprobado y T052 de la spec 007 superada. Sin commit. |
| 2026-12-16 | Spec 010 (jefe del Mundo 1) en borrador por el PM, rama `010-jefe-mundo-1`, con 5 preguntas para el dueño. Sin commit. |
| 2026-12-16 | D133 a D137 (respuestas del dueño sobre el jefe) registradas y aplicadas en la spec 010, lista para aprobación. Maqueta jugable del jefe en curso (`?jefe=1`). Sin commit. |
| 2026-12-16 | Maqueta del jefe detrás de `?jefe=1` (`boss-math.js`, `boss-figure.js`, `boss-mockup.js`, `screens/boss-screens.js`): pelea de tres pisotones con fragmentos y ondas, ayuda tras 3 fallos, revisión fija, resumen, luz completa, portal "en construcción" e Impulso. 1014 pruebas, 1013 pasan, 0 fallan, 1 pendiente. Publicada. Sin commit. |
| 2026-12-17 | Maqueta del jefe: el Impulso no se notaba (la física lo frenaba en ~0,1 s). Ahora es un dash de 0,35 s con estela, sonido y vibración (`body.dash` opcional en `physics3d.js`), letrero "¡Nueva habilidad: Impulso!" tras cerrar el mundo e isla opcional con 3 chispas al oeste que solo se alcanza con Impulso. 1018 pruebas, 1017 pasan, 0 fallan, 1 pendiente. Publicado. Sin commit. |
| 2026-12-17 | Dueño: sí a pisar al jefe en el suelo si cada golpe se nota (D138) y 10 chispas de premio (D139). Golpes con pausa de impacto, destello, ondas, holograma deformado, rebote, sonido, vibración y marcador 1/3-3/3 con barra de vida. Generadas en Magnific 4 imágenes del Generalista y 3 muestras de voz (~606 créditos); página para elegir. Lista de mensajes del jefe con propuesta de recorte, pendiente de decisión. 1019 pruebas, 0 fallan. Publicado. Sin commit. |
| 2026-12-17 | Dueño elige la voz de Álvaro Bermúdez para el Generalista (D140). Las 4 imágenes salieron casi iguales (mismo texto para las 4); diseño visual pendiente. |
| 2026-12-17 | Generadas 3 ideas distintas del Generalista (pantallas, remolino de iconos, presentador de luz; 405 créditos) y añadidas a la página de elección junto al holograma humano. Falta que el dueño elija. |
| 2026-12-17 | Dueño elige el diseño 2 del Generalista, «Mosaico de pantallas» (D141). Siguiente: su sí para generar el modelo 3D. |
| 2026-12-17 | Modelo 3D del Generalista «Mosaico de pantallas» generado (1.035 créditos): original en docs/arte/3d/modelos/generalista-pantallas.glb, reducido en assets/models/. Cargado en la maqueta ?jefe=1 (2 m, glitch y golpes por código, núcleo dorado en el pecho). 0 fallos. Publicado. Sin commit. |
| 2026-12-17 | Jefe sin pantalla de ayuda ni opción de saltar (D142). Resumen del Mundo 1 rediseñado en tarjetitas por pieza (D143). 1021 pruebas, 0 fallan. Publicado. Sin commit. Falta probar en el juego el flujo revisión → resumen → cierre. |
| 2026-12-17 | Dueño: los mensajes del jefe se quedan como están (D144). Subidos los cambios del jefe a main. |
| 2026-12-17 | Dueño aprueba la spec 010 del jefe (D145). Empieza el plan técnico. |
| 2026-12-17 | Dueño aprueba el plan del jefe (D147); drones de spam en la pelea y más drones y más rápidos en las zonas (D146). |
| 2026-12-17 | D146 aplicado: sala y piso base del nicho pasan de 1 a 2 drones a 2,7 m/s (antes 2,1); en la pelea de la maqueta, 4 drones a 3,0 m/s. Las otras 4 zonas no tienen drones. Tareas del jefe escritas (39). 1022 pruebas, 0 fallan. Publicado. Sin commit. |
| 2026-12-17 | Dueño: drones en todas las zonas (D148) y tareas del jefe aprobadas (D149). |
| 2026-12-17 | Dueño aprueba las 7 frases nuevas del Generalista y las listas de mercados y plataformas (D150). |
| 2026-12-17 | D148 aplicado: 2 drones a 2,7 m/s en fuente de ingreso, audiencia, tiempo y meta. Fase 1 del jefe hecha (T004 a T011), T060 en verde. 1064 pruebas, 0 fallan, 0 pendientes. Publicado. Sin commit. |
| 2026-12-17 | Jefe: T012 (arquitecto) y fase 2 (T013 a T017, reviewWorld en servidor, modo guía y demostración; revisión de seguridad aprobada). 1087 pruebas, 0 fallan. Publicado. Sin commit. |
