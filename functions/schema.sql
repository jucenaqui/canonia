-- Contadores diarios de uso de la IA del servidor (D1). No guarda ningún texto del jugador.
-- La dirección de la conexión y el número del jugador solo se guardan como resumen irreversible
-- (hash con sal diaria), y las filas de días anteriores se borran solas.
-- Crear la tabla:  wrangler d1 execute canonia-uso --file=functions/schema.sql
CREATE TABLE IF NOT EXISTS uso_diario (
  dia      TEXT    NOT NULL,            -- AAAA-MM-DD en UTC
  tipo     TEXT    NOT NULL,            -- total | operacion | resultado | jugador | red
  clave    TEXT    NOT NULL,            -- '' | nombre de la operación | resultado | resumen irreversible
  cantidad INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (dia, tipo, clave)
);

-- Ajustes de la IA que el dueño cambia desde el panel de administración (D108). Una fila: clave 'ia',
-- valor = JSON { modelos, topeJugador, topeRed, topeTotal }. Sin fila, se usan los valores de wrangler.toml.
CREATE TABLE IF NOT EXISTS ajustes (
  clave TEXT PRIMARY KEY,
  valor TEXT NOT NULL
);

-- Panel de anuncios (spec 009). Los archivos viven en R2 (binding ANUNCIOS); aquí solo sus claves.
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
  lugar TEXT NOT NULL,           -- hall | incomeSource | niche | nicheTower | audience | timeAvailable | goal90Days
  forma TEXT NOT NULL DEFAULT 'pared', -- pared | portico | cinta | totem (D124)
  pared TEXT NOT NULL,           -- N | S | E | O
  tramo TEXT NOT NULL,           -- izq | cen | der
  corrido REAL NOT NULL DEFAULT 0, -- metros, de -14 a 14
  alto REAL NOT NULL,            -- metros, de 1,5 a 12
  ancho REAL NOT NULL DEFAULT 6.4, -- metros, de 2 a 10
  grosor REAL NOT NULL DEFAULT 0.7, -- metros, de 0,5 a 3 (solo la cinta, D124)
  distancia REAL NOT NULL DEFAULT 0, -- metros, de 0 a 8
  giroY REAL NOT NULL DEFAULT 0,     -- grados, de -45 a 45
  giroX REAL NOT NULL DEFAULT 0,     -- grados, de -30 a 30 (positivo = mira hacia abajo)
  segundos INTEGER NOT NULL DEFAULT 7, -- de 4 a 20
  anuncios TEXT NOT NULL,        -- JSON con ids, en orden
  encendida INTEGER NOT NULL DEFAULT 1
);
