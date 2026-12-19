// Feature: controles-interactivos-geovisor, Property 1: KPIs consistentes con los datos
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { calcularKpis, filtrarPuntos, proyectar } from '../logica-controles';
import { PuntoClima, Riesgo } from '../models';

const riesgoArb: fc.Arbitrary<Riesgo> = fc.constantFrom<Riesgo>('BAJO', 'MEDIO', 'ALTO');

const puntoArb: fc.Arbitrary<PuntoClima> = fc.record({
  id: fc.string({ minLength: 1, maxLength: 12 }),
  nombre: fc.string({ minLength: 1, maxLength: 20 }),
  provincia: fc.string({ minLength: 1, maxLength: 20 }),
  region: fc.constantFrom('Costa', 'Sierra', 'Amazonía', 'Insular'),
  lat: fc.double({ min: -5, max: 2, noNaN: true }),
  lng: fc.double({ min: -92, max: -75, noNaN: true }),
  lluvia_mm: fc.double({ min: 0, max: 200, noNaN: true, noDefaultInfinity: true }),
  prob_lluvia: fc.integer({ min: 0, max: 100 }),
  temp: fc.double({ min: 0, max: 40, noNaN: true }),
  caudal_rio_m3s: fc.double({ min: 0, max: 500, noNaN: true }),
  riesgo_ml: riesgoArb,
  amenaza: fc.constantFrom('Inundación Urbana', 'Deslizamiento/Deslave'),
  pronostico_48h: fc.array(fc.double({ min: 0, max: 200, noNaN: true }), { maxLength: 48 }),
});

const listaArb = fc.array(puntoArb, { minLength: 1, maxLength: 40 });

describe('Feature: controles-interactivos-geovisor, Property 1: KPIs consistentes con los datos', () => {
  it('alertasRojas, precipMax y cantonMasLluvioso son consistentes con la lista', () => {
    // **Validates: Requirements 3.2, 3.3, 3.4, 3.7**
    fc.assert(
      fc.property(listaArb, (puntos) => {
        const k = calcularKpis(puntos);
        const max = Math.max(...puntos.map((p) => p.lluvia_mm));
        expect(k.alertasRojas).toBe(puntos.filter((p) => p.riesgo_ml === 'ALTO').length);
        expect(k.precipMax).toBe(max);
        expect(puntos.some((p) => p.nombre === k.cantonMasLluvioso && p.lluvia_mm === max)).toBe(true);
      }),
      { numRuns: 100 },
    );
  });

  it('depende solo de la lista: copia profunda, filtros y horizonte no la alteran', () => {
    // **Validates: Requirements 3.2, 3.3, 3.4, 3.7**
    fc.assert(
      fc.property(
        listaArb,
        fc.constantFrom<string | null>(null, 'Costa', 'Sierra', 'Amazonía', 'Insular'),
        fc.option(riesgoArb, { nil: null }),
        fc.integer({ min: 0, max: 48 }),
        (puntos, region, riesgo, horas) => {
          const antes = JSON.stringify(puntos);
          const base = calcularKpis(puntos);
          const copia = JSON.parse(antes) as PuntoClima[];
          // Operaciones de filtro/horizonte sobre la misma lista no cambian el resultado.
          filtrarPuntos(puntos, region, riesgo);
          proyectar(puntos, horas);
          expect(calcularKpis(puntos)).toEqual(base);
          expect(calcularKpis(copia)).toEqual(base);
          expect(JSON.stringify(puntos)).toBe(antes); // no muta la entrada
        },
      ),
      { numRuns: 100 },
    );
  });
});
