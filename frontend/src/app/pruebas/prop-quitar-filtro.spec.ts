// Feature: controles-interactivos-geovisor, Property 4: Quitar un filtro restaura la lista
// **Validates: Requirements 5.6**
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { filtrarPuntos } from '../logica-controles';
import { PuntoClima, Riesgo } from '../models';

const REGIONES = ['Costa', 'Sierra', 'Amazonía', 'Insular'];

const arbRiesgo: fc.Arbitrary<Riesgo> = fc.constantFrom<Riesgo>('BAJO', 'MEDIO', 'ALTO');

const arbPunto: fc.Arbitrary<PuntoClima> = fc.record({
  id: fc.uuid(),
  nombre: fc.string({ minLength: 1, maxLength: 20 }),
  provincia: fc.string({ minLength: 1, maxLength: 20 }),
  region: fc.constantFrom(...REGIONES),
  lat: fc.double({ min: -5, max: 2, noNaN: true }),
  lng: fc.double({ min: -92, max: -75, noNaN: true }),
  lluvia_mm: fc.double({ min: 0, max: 100, noNaN: true }),
  prob_lluvia: fc.integer({ min: 0, max: 100 }),
  temp: fc.double({ min: 0, max: 40, noNaN: true }),
  caudal_rio_m3s: fc.double({ min: 0, max: 500, noNaN: true }),
  riesgo_ml: arbRiesgo,
  amenaza: fc.constantFrom('Inundación Urbana', 'Deslizamiento/Deslave'),
  pronostico_48h: fc.array(fc.double({ min: 0, max: 100, noNaN: true }), { maxLength: 48 }),
});

describe('Property 4: Quitar un filtro restaura la lista', () => {
  it('filtrar por región y luego quitar el filtro (null) devuelve la lista completa', () => {
    fc.assert(
      fc.property(fc.array(arbPunto, { maxLength: 40 }), fc.constantFrom(...REGIONES), (puntos, region) => {
        const filtrada = filtrarPuntos(puntos, region, null);
        expect(filtrada.every((p) => p.region === region)).toBe(true);
        expect(filtrada.length).toBeLessThanOrEqual(puntos.length);

        const restaurada = filtrarPuntos(puntos, null, null);
        expect(restaurada).toEqual(puntos);
        expect(restaurada.length).toBe(puntos.length);
      }),
      { numRuns: 100 },
    );
  });
});
