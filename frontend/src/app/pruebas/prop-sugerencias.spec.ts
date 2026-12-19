// Feature: controles-interactivos-geovisor, Property 2: Sugerencias válidas y acotadas
// **Validates: Requirements 4.1, 4.2**
import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { sugerencias } from '../logica-controles';
import { PuntoClima, normalizar } from '../models';

const letras = 'aeiouáéíóúüñAEIOUÁÉÍÓÚÑbcdlmnrstBCDLMNRST ';
const texto = fc
  .array(fc.constantFrom(...letras.split('')), { minLength: 1, maxLength: 12 })
  .map((a) => a.join(''));

const puntoArb: fc.Arbitrary<PuntoClima> = fc.record({
  id: fc.uuid(),
  nombre: texto,
  provincia: texto,
  region: fc.constantFrom('Costa', 'Sierra', 'Amazonía', 'Insular'),
  lat: fc.double({ min: -5, max: 2, noNaN: true }),
  lng: fc.double({ min: -92, max: -75, noNaN: true }),
  lluvia_mm: fc.double({ min: 0, max: 100, noNaN: true }),
  prob_lluvia: fc.integer({ min: 0, max: 100 }),
  temp: fc.double({ min: 5, max: 35, noNaN: true }),
  caudal_rio_m3s: fc.double({ min: 0, max: 500, noNaN: true }),
  riesgo_ml: fc.constantFrom('BAJO', 'MEDIO', 'ALTO') as fc.Arbitrary<PuntoClima['riesgo_ml']>,
  amenaza: fc.constantFrom('Inundación Urbana', 'Deslizamiento/Deslave'),
  pronostico_48h: fc.array(fc.double({ min: 0, max: 100, noNaN: true }), { maxLength: 48 }),
});

/** Lista de puntos y una consulta: subcadena de un nombre/provincia (con otra capitalización) o texto libre. */
const casoArb = fc
  .tuple(
    fc.array(puntoArb, { maxLength: 30 }),
    texto,
    fc.nat(),
    fc.nat(),
    fc.nat(),
    fc.constantFrom('igual', 'mayus', 'minus'),
    fc.boolean(),
  )
  .map(([puntos, libre, i, a, b, caso, usarSubcadena]) => {
    let consulta = libre;
    if (usarSubcadena && puntos.length > 0) {
      const p = puntos[i % puntos.length];
      const base = i % 2 === 0 ? p.nombre : p.provincia;
      const ini = a % base.length;
      const fin = ini + 1 + (b % (base.length - ini));
      consulta = base.slice(ini, fin);
    }
    if (caso === 'mayus') consulta = consulta.toUpperCase();
    if (caso === 'minus') consulta = consulta.toLowerCase();
    return { puntos, consulta };
  });

describe('Property 2: Sugerencias válidas y acotadas', () => {
  it('devuelve ≤ 8 coincidencias válidas y todas si hay 8 o menos', () => {
    fc.assert(
      fc.property(casoArb, ({ puntos, consulta }) => {
        const q = normalizar(consulta);
        const res = sugerencias(puntos, consulta);
        const coincidentes = puntos.filter(
          (p) => normalizar(p.nombre).includes(q) || normalizar(p.provincia).includes(q),
        );

        expect(res.length).toBeLessThanOrEqual(8);
        for (const p of res) {
          expect(puntos).toContain(p);
          expect(normalizar(p.nombre).includes(q) || normalizar(p.provincia).includes(q)).toBe(true);
        }
        if (q !== '' && coincidentes.length <= 8) {
          expect(res.length).toBe(coincidentes.length);
          for (const p of coincidentes) expect(res).toContain(p);
        }
      }),
      { numRuns: 200 },
    );
  });
});
