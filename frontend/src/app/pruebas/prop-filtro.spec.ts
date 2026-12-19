import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { filtrarPuntos } from '../logica-controles';
import { PuntoClima, Riesgo } from '../models';

const REGIONES = ['Costa', 'Sierra', 'Amazonía', 'Insular'];
const RIESGOS: Riesgo[] = ['BAJO', 'MEDIO', 'ALTO'];

const arbPunto: fc.Arbitrary<PuntoClima> = fc.record({
  id: fc.uuid(),
  nombre: fc.string({ minLength: 1, maxLength: 12 }),
  provincia: fc.string({ minLength: 1, maxLength: 12 }),
  region: fc.constantFrom(...REGIONES),
  lat: fc.double({ min: -5, max: 2, noNaN: true }),
  lng: fc.double({ min: -92, max: -75, noNaN: true }),
  lluvia_mm: fc.double({ min: 0, max: 100, noNaN: true }),
  prob_lluvia: fc.integer({ min: 0, max: 100 }),
  temp: fc.double({ min: 0, max: 35, noNaN: true }),
  caudal_rio_m3s: fc.double({ min: 0, max: 500, noNaN: true }),
  riesgo_ml: fc.constantFrom(...RIESGOS),
  amenaza: fc.constantFrom('Inundación Urbana', 'Deslizamiento/Deslave'),
  pronostico_48h: fc.array(fc.double({ min: 0, max: 100, noNaN: true }), { maxLength: 49 }),
});

describe('Feature: controles-interactivos-geovisor, Property 3', () => {
  it('filtrarPuntos devuelve exactamente la intersección de región y riesgo', () => {
    // **Validates: Requirements 5.3, 5.4, 5.7**
    fc.assert(
      fc.property(
        fc.array(arbPunto, { maxLength: 40 }),
        fc.option(fc.constantFrom(...REGIONES), { nil: null }),
        fc.option(fc.constantFrom(...RIESGOS), { nil: null }),
        (puntos, region, riesgo) => {
          const res = filtrarPuntos(puntos, region, riesgo);
          const esperado = puntos.filter(
            (p) => (region === null || p.region === region) && (riesgo === null || p.riesgo_ml === riesgo),
          );
          expect(res).toEqual(esperado);
          expect(res.every((p) => puntos.includes(p))).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});
