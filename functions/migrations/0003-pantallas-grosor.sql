-- D124: grosor (alto de la franja) de la cinta de anuncios, de 0,5 a 3 m. Pantallas viejas = 0,7 m.
ALTER TABLE pantallas ADD COLUMN grosor REAL NOT NULL DEFAULT 0.7;
