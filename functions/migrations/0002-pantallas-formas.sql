-- D124: forma, distancia y giros de las pantallas de anuncio. Pantallas viejas = pared, sin distancia ni giro.
ALTER TABLE pantallas ADD COLUMN forma TEXT NOT NULL DEFAULT 'pared';
ALTER TABLE pantallas ADD COLUMN distancia REAL NOT NULL DEFAULT 0;
ALTER TABLE pantallas ADD COLUMN giroY REAL NOT NULL DEFAULT 0;
ALTER TABLE pantallas ADD COLUMN giroX REAL NOT NULL DEFAULT 0;
