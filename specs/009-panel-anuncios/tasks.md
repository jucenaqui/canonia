# Tasks: Panel de anuncios

**Input**: `specs/009-panel-anuncios/spec.md` (D118) y `plan.md` (D119).

**Status**: Approved (2026-12-10, D120).

Formato: `[ID] [P?] [Historia] Descripción — subagente`. `[P]` se puede hacer en paralelo con otras `[P]` de la misma fase.

## Fase 1: Posición compartida y datos

- [x] A001 [US2] `src/presentation/world3d/ad-place.js`: función pura que convierte lugar, pared (N/S/E/O), tramo (izq/cen/der), corrimiento y altura en punto y giro, con la forma real de cada lugar tomada de `layout.js` (sala redonda y zonas de 20 x 18 m), pegada por fuera de la pared y mirando hacia dentro — frontend
- [x] A002 [US2] Pruebas de `ad-place.js`: las cuatro paredes y tres tramos de la sala y de cada zona, corrimiento con tope de -14 a 14 m, y que coincide con la maqueta aprobada — qa
- [x] A003 [P] [US1] Tablas `anuncios` y `pantallas` en `functions/schema.sql` y cubo R2 `ANUNCIOS` en `wrangler.toml` — backend
- [x] A004 [P] [US1] `functions/_lib/anuncios.js`: validación (tipos imagen/video, 1 MB y 8 MB, video de 15 s como máximo según lo que declare el panel, enlaces solo https, rangos de altura, ancho, segundos y corrimiento, ids al azar) y lectura de lo vigente — backend

## Fase 2: Servidor

- [x] A005 [US4] `functions/api/anuncios.js`: `GET` público con pantallas encendidas y sus anuncios vigentes y encendidos, sin claves internas, con caché corta — backend
- [x] A006 [US4] `functions/api/anuncios/[tipo]/[id].js`: sirve archivo y portada desde R2 solo si el anuncio está vigente — backend
- [x] A007 [US1] `functions/api/admin/anuncios.js` detrás de Access y del control de origen: crear con subida, editar, apagar y borrar (también en R2) — backend
- [x] A008 [US2, US3] `functions/api/admin/pantallas.js` detrás de Access: leer y guardar todas las pantallas de un lugar de una vez — backend
- [x] A009 Pruebas del servidor con D1 y R2 simulados: rechazos de validación, sin Access no entra, la ruta pública no muestra lo vencido ni lo apagado — qa

## Fase 3: Juego (US4)

- [x] A010 [US4] `AdsPort` en `src/application/ports.js` y `src/adapters/ads/server-ads-adapter.js` con corte a los 5 s; dentro de Claude devuelve lista vacía — backend
- [x] A011 [US4] `decor.js`: quitar `AD_SLOTS` fijos y colocar las pantallas recibidas con `ad-place.js`; se desvanecen como los letreros si tapan al avatar — frontend
- [x] A012 [US4] `ad-screen.js`: anuncios del servidor (imagen o video con portada), rotación con los segundos de cada pantalla, video cargado solo cuando la pantalla está cerca; ampliar y enlace igual que D96 — frontend
- [x] A013 [US4] Sonido al ampliar (D117): el video suena al ampliarlo, con botón para silenciar, y la música y la voz de PIX bajan mientras está ampliado — frontend
- [x] A014 [US4] Quitar `?anuncio=1` y las marcas de prueba del juego publicado (quedan solo para las pruebas) — frontend
- [x] A015 Pruebas: sin pantallas si la API falla, tarda o viene vacía; posición recibida igual a la de `ad-place.js` — qa

## Fase 4: Modo editor del mundo

- [x] A016 [US2] Comprobar qué zonas arman sus objetos sin empezar a jugarse; separar la parte fija de las que no lo hagan, sin cambiar cómo se juegan — frontend
- [x] A017 [US2] `createWorld3d` en modo editor: sala y cinco zonas con sus modelos, sin avatar ni juegos, cámara libre y las vistas "Desde arriba", "General" y "Como jugador (entrada)" de cada lugar — frontend

## Fase 5: Panel

- [x] A018 [US1] `admin/anuncios.html` y `admin/anuncios.js`: biblioteca con subida, vista previa, fechas, botón, enlace, encender, apagar y borrar; avisos claros al rechazar — frontend
- [x] A019 [US2, US3] Editor de pantallas sobre el modo editor: lugar, agregar sin tope, pared, tramo, corrimiento de 1 m, altura, ancho, anuncios, segundos, encender, quitar y "Guardar cambios", como la maqueta (D116) — frontend
- [x] A020 [US2] Aviso en rojo si la pantalla tapa un objeto o la entrada, con las cajas de choque reales del juego — frontend
- [x] A021 Enlace a "Anuncios" desde la página de ajustes de IA del panel — frontend

## Fase 6: Revisión y publicación

- [x] A022 Revisión de seguridad: subida de archivos, Access en todas las rutas de escritura, enlaces https, nada fuera del dominio al abrir el juego (SC-004) — seguridad
- [x] A023 Crear el cubo R2 y las tablas en Cloudflare (con permiso del dueño), publicar con `--branch=main` — backend
- [x] A024 Prueba con el dueño: subir un anuncio con imagen y otro con video, ubicarlos en dos lugares y verlos en el teléfono (SC-001, SC-003) — qa
