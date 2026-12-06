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
