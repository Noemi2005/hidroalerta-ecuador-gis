// Feature: controles-interactivos-geovisor, Property 7: Máximo proyectado
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { lluviaProyectada, maxProyectado } from '../logica-controles';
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

describe('Feature: controles-interactivos-geovisor, Property 7: Máximo proyectado', () => {
  it('maxProyectado es >= la lluvia proyectada de cada punto e igual a la de al menos uno', () => {
    // **Validates: Requirements 7.11**
    fc.assert(
      fc.property(
        fc.array(puntoArb, { minLength: 0, maxLength: 30 }),
        fc.integer({ min: 0, max: 60 }),
        (puntos, horas) => {
          const max = maxProyectado(puntos, horas);
          const valores = puntos.map((p) => lluviaProyectada(p, horas));
          for (const v of valores) expect(max).toBeGreaterThanOrEqual(v);
          if (puntos.length > 0) expect(valores).toContain(max);
        },
      ),
      { numRuns: 100 },
    );
  });
});
