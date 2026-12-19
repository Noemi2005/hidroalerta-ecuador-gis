// Feature: controles-interactivos-geovisor, Property 6: La proyección solo cambia la lluvia
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { lluviaProyectada, proyectar } from '../logica-controles';
import { PuntoClima, Riesgo } from '../models';

const riesgoArb: fc.Arbitrary<Riesgo> = fc.constantFrom<Riesgo>('BAJO', 'MEDIO', 'ALTO');

const puntoArb: fc.Arbitrary<PuntoClima> = fc.record({
  id: fc.string({ minLength: 1, maxLength: 12 }),
  nombre: fc.string({ minLength: 1, maxLength: 20 }),
  provincia: fc.string({ minLength: 1, maxLength: 20 }),
  region: fc.constantFrom('Costa', 'Sierra', 'Amazonía', 'Insular'),
  lat: fc.double({ min: -5, max: 2, noNaN: true }),
  lng: fc.double({ min: -92, max: -75, noNaN: true }),
  lluvia_mm: fc.double({ min: 0, max: 200, noNaN: true }),
  prob_lluvia: fc.integer({ min: 0, max: 100 }),
  temp: fc.double({ min: 0, max: 40, noNaN: true }),
  caudal_rio_m3s: fc.double({ min: 0, max: 500, noNaN: true }),
  riesgo_ml: riesgoArb,
  amenaza: fc.constantFrom('Inundación Urbana', 'Deslizamiento/Deslave'),
  pronostico_48h: fc.array(fc.double({ min: 0, max: 200, noNaN: true }), { minLength: 0, maxLength: 48 }),
});

describe('Feature: controles-interactivos-geovisor, Property 6: La proyección solo cambia la lluvia', () => {
  it('conserva longitud, orden y todos los campos salvo lluvia_mm', () => {
    // **Validates: Requirements 7.13**
    fc.assert(
      fc.property(fc.array(puntoArb, { maxLength: 30 }), fc.integer({ min: 0, max: 60 }), (puntos, horas) => {
        const res = proyectar(puntos, horas);
        expect(res.length).toBe(puntos.length);
        puntos.forEach((orig, i) => {
          const { lluvia_mm: _a, ...restoOrig } = orig;
          const { lluvia_mm, ...restoRes } = res[i];
          expect(restoRes).toEqual(restoOrig);
          expect(lluvia_mm).toBe(lluviaProyectada(orig, horas));
          expect(res[i].riesgo_ml).toBe(orig.riesgo_ml);
        });
      }),
      { numRuns: 100 },
    );
  });
});
