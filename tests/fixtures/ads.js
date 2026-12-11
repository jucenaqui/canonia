// Anuncios de prueba (solo para las pruebas): la forma de la respuesta de GET /api/anuncios. Marcas inventadas.
export const ADS_FIXTURE = Object.freeze({
  pantallas: [
    { id: 'p1', lugar: 'hall', pared: 'S', tramo: 'cen', corrido: 0, alto: 4.2, ancho: 6.4, segundos: 7, anuncios: ['a1', 'a2'] },
    { id: 'p2', lugar: 'incomeSource', pared: 'N', tramo: 'izq', corrido: 2, alto: 5.4, ancho: 8, segundos: 5, anuncios: ['a2'] },
    { id: 'p3', lugar: 'lugar-que-no-existe', pared: 'N', tramo: 'cen', corrido: 0, alto: 4, ancho: 6.4, segundos: 7, anuncios: ['a1'] },
    { id: 'p4', lugar: 'hall', pared: 'E', tramo: 'cen', corrido: 0, alto: 4, ancho: 6.4, segundos: 7, anuncios: ['no-existe'] },
  ],
  anuncios: {
    a1: { marca: 'Nubo Mic', tipo: 'imagen', boton: 'Conócelo', enlace: 'https://nubo.example/microfono', archivo: '/api/anuncios/archivo/a1', portada: '/api/anuncios/portada/a1' },
    a2: { marca: 'Pulso Live', tipo: 'video', boton: 'Pruébalo', enlace: 'https://pulso.example/live', archivo: '/api/anuncios/archivo/a2', portada: '/api/anuncios/portada/a2' },
  },
});
