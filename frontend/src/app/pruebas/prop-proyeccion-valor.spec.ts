// Feature: controles-interactivos-geovisor, Property 5: Valor proyectado
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { lluviaProyectada } from '../logica-controles';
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

describe('Feature: controles-interactivos-geovisor, Property 5: Valor proyectado', () => {
  it('devuelve lluvia_mm si horas es 0 o el pronóstico está vacío; si no, pronostico_48h[min(horas, len - 1)]', () => {
    // **Validates: Requirements 7.5, 7.6**
    fc.assert(
      fc.property(puntoArb, fc.integer({ min: 0, max: 60 }), (p, horas) => {
        const esperado =
          horas === 0 || p.pronostico_48h.length === 0
            ? p.lluvia_mm
            : p.pronostico_48h[Math.min(horas, p.pronostico_48h.length - 1)];
        expect(lluviaProyectada(p, horas)).toBe(esperado);
      }),
      { numRuns: 100 },
    );
  });
});
