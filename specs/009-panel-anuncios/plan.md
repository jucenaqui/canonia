# Implementation Plan: Panel de anuncios

**Branch**: `claude/project-thread-2c0wsh` | **Date**: 2026-12-10 | **Spec**: `specs/009-panel-anuncios/spec.md` (aprobada, D118)

**Status**: Approved (2026-12-10, D119).

## Summary

El panel `/admin/` gana una sección **Anuncios** con dos partes: la biblioteca (subir y editar anuncios) y el editor de pantallas de la maqueta aprobada (D116). Los datos van en la base D1 que ya existe y los archivos en **Cloudflare R2** (D118). El juego, al cargar, pide a su propio servidor `/api/anuncios` y dibuja las pantallas con el mismo código de pantalla que hoy (`ad-screen.js`), en la posición que sale de pared, lugar en la pared, corrimiento y altura.

Para que el editor sea **fiel al juego** (D118), no copia formas: monta el **mismo mundo 3D del juego** (`createWorld3d`, con sus modelos y medidas) en modo "editor": sin avatar ni juego, con una cámara que se mueve libre y las tres vistas de la maqueta (desde arriba, general y como jugador al entrar). La posición de cada pantalla la calcula una sola función compartida por el juego y el editor, así lo que se ve al editar es exactamente lo que se ve al jugar.

## Technical Context

**Language/Version**: JavaScript (ES2022) en módulos, tipos en JSDoc, como el resto del juego y del servidor (Cloudflare Pages Functions).

**Primary Dependencies**: ninguna nueva. R2 y D1 son servicios de Cloudflare que se enlazan en `wrangler.toml`.

**Storage**:
- D1 (base `canonia-uso`): tablas nuevas `anuncios` y `pantallas` (ver modelo de datos).
- R2 (cubo nuevo `canonia-anuncios`): archivo y portada de cada anuncio. Se sirven desde el propio dominio en `/api/anuncios/archivo/<id>` para cumplir D65 (nada fuera del dominio del juego).

**Testing**: `node --test`. Función compartida de posición (pared, lugar, corrimiento, altura → punto y giro) probada para sala redonda y zonas; validación del servidor (tipos, tamaños, https, rangos); API pública solo con lo vigente y encendido; juego sin pantallas si la API falla o tarda. Revisión en pantalla del editor y del juego en teléfono.

**Target Platform**: el panel en computadora; el juego en su dirección web, sobre todo en el teléfono. Dentro de Claude el juego no llama al servidor y se ve sin anuncios.

**Performance Goals**: `/api/anuncios` responde en menos de 1 s y el juego no la espera más de 5 s (FR-007). Los videos solo se cargan cuando la pantalla está cerca.

**Constraints**: imagen hasta 1 MB, video hasta 8 MB y 15 s (D118); enlaces solo https; sin contar vistas ni datos del jugador (FR-010); panel y API de escritura detrás de Cloudflare Access (D108).

**Scale/Scope**: una sección del panel con editor 3D, dos rutas de servidor (pública y de administración), dos tablas, un cubo R2 y el cambio de las pantallas fijas por pantallas leídas del servidor.

## Constitution Check

| Principio | Cómo lo cumple el plan | Estado |
|---|---|---|
| I. El jugador decide | Los anuncios no cambian decisiones ni el avance; el video solo suena si el jugador lo amplía (D117). | Cumple |
| II. Fidelidad a la factoría | Sin cambios en contenido de la factoría. | Cumple |
| III. Arquitectura por capas | La lectura de anuncios es un puerto nuevo (`AdsPort`) con su adaptador de servidor; la presentación solo recibe la lista. La función de posición es pura y vive en `world3d/ad-place.js`. | Cumple |
| IV. Pruebas obligatorias | Pruebas de posición, validación, API y respaldo sin anuncios. | Cumple |
| V. Simplicidad tecnológica | Sin dependencias nuevas; el editor reutiliza el mundo del juego en vez de crear otro. | Cumple |
| VI. Errores con personaje | Si no hay anuncios, el juego no muestra error; en el panel, avisos claros al rechazar un archivo. | Cumple |

## Modelo de datos

```sql
CREATE TABLE IF NOT EXISTS anuncios (
  id TEXT PRIMARY KEY,           -- corto, al azar
  marca TEXT NOT NULL,
  tipo TEXT NOT NULL,            -- imagen | video
  archivo TEXT NOT NULL,         -- clave en R2
  portada TEXT NOT NULL,         -- clave en R2 (imagen)
  boton TEXT NOT NULL DEFAULT 'Conócelo',
  enlace TEXT,                   -- solo https
  desde TEXT NOT NULL, hasta TEXT NOT NULL,   -- AAAA-MM-DD
  encendido INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS pantallas (
  id TEXT PRIMARY KEY,
  lugar TEXT NOT NULL,           -- hall | incomeSource | niche | audience | timeAvailable | goal90Days
  pared TEXT NOT NULL,           -- N | S | E | O
  tramo TEXT NOT NULL,           -- izq | cen | der
  corrido REAL NOT NULL DEFAULT 0, -- metros, de -14 a 14
  alto REAL NOT NULL,            -- metros, de 1,5 a 12
  ancho REAL NOT NULL DEFAULT 6.4, -- metros, de 2 a 10
  segundos INTEGER NOT NULL DEFAULT 7, -- de 4 a 20
  anuncios TEXT NOT NULL,        -- JSON con ids, en orden
  encendida INTEGER NOT NULL DEFAULT 1
);
```

## Rutas del servidor

| Ruta | Quién | Qué hace |
|---|---|---|
| `GET /api/anuncios` | Público | Pantallas encendidas con sus anuncios vigentes y encendidos (sin ids internos de R2). Caché corta. |
| `GET /api/anuncios/archivo/<id>` y `/portada/<id>` | Público | Sirve el archivo desde R2, solo si el anuncio está vigente. |
| `GET/POST/PUT/DELETE /api/admin/anuncios` | Dueño (Access) | Biblioteca: crear con subida del archivo, editar, apagar y borrar (borra también en R2). |
| `GET/PUT /api/admin/pantallas?lugar=` | Dueño (Access) | Lee y guarda todas las pantallas de un lugar de una vez (botón "Guardar cambios"). |

Todas las rutas de escritura verifican Access y el origen, como `ajustes-ia.js`.

## Estructura del código

```text
functions/
  api/anuncios.js                 # pública: lista vigente
  api/anuncios/[tipo]/[id].js        # pública: archivo y portada
  api/admin/anuncios.js           # biblioteca (Access)
  api/admin/pantallas.js          # pantallas por lugar (Access)
  _lib/anuncios.js                # validación y lectura de D1/R2
  schema.sql                      # + tablas anuncios y pantallas
src/
  application/ports.js            # + AdsPort { listar() }
  adapters/ads/server-ads-adapter.js   # pide /api/anuncios con tiempo máximo de 5 s
  presentation/world3d/ad-place.js     # pared+tramo+corrido+alto → {x, y, z, giro} (compartida)
  presentation/world3d/ad-screen.js    # usa anuncios del servidor; video mudo, sonido al ampliar (D117)
  presentation/world3d/decor.js        # quita AD_SLOTS fijos; coloca las pantallas recibidas
  presentation/world3d/world.js        # + modo editor: sin avatar ni zonas jugables, cámara libre
admin/
  anuncios.html, anuncios.js      # biblioteca y editor (usa createWorld3d en modo editor)
tests/
  engine/ad-place.test.js, server/anuncios.test.js, adapters/server-ads.test.js
```

## Fases

1. **Posición compartida y datos.** `ad-place.js` con pruebas; tablas D1; validación del servidor; R2 en `wrangler.toml`.
2. **Servidor.** Rutas públicas y de administración con sus pruebas.
3. **Juego.** `AdsPort` y adaptador; `decor.js` y `ad-screen.js` dibujan lo recibido; sin pantallas si falla; sonido solo al ampliar con bajada de música y PIX; se quita `?anuncio=1`.
4. **Modo editor del mundo.** `createWorld3d` en modo editor: arma sala y zonas con sus modelos, sin avatar ni juego; cámaras de la maqueta. Hay que comprobar que cada zona arma sus objetos sin empezar a jugarla; si alguna los crea solo al jugar, se separa su parte fija.
5. **Panel.** Biblioteca con subida y vista previa; editor con pared, lugar, corrimiento de 1 m, altura, ancho, anuncios, segundos, encendido y aviso si tapa un objeto o la entrada (con las cajas de choque reales del juego).
6. **Publicar y probar.** Crear el cubo R2 y las tablas, publicar, subir un anuncio real de prueba, ubicarlo y verlo en el teléfono. Revisión de seguridad antes de publicar.

## Riesgos

- **Archivos grandes en el teléfono**: se cargan solo la portada al inicio y el video cuando la pantalla está cerca.
- **El editor pesa lo mismo que el juego**: es aceptable porque solo lo usa el dueño en computadora.
- **Cambios futuros de forma de un lugar**: la posición por pared y tramo los absorbe (edge case de la spec).

## Lo que tiene que hacer el dueño

- Crear el cubo R2 `canonia-anuncios` en su cuenta de Cloudflare (un clic; se le darán los pasos), o autorizar que se cree con `wrangler`.
