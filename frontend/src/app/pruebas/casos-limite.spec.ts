// Casos límite de la lógica de controles del geovisor.
import { describe, it, expect } from 'vitest';
import {
  calcularKpis,
  etiquetaRegion,
  lluviaProyectada,
  maxProyectado,
  proyectar,
  sugerencias,
} from '../logica-controles';
import { PuntoClima } from '../models';

function punto(extra: Partial<PuntoClima> = {}): PuntoClima {
  return {
    id: 'machala',
    nombre: 'Machala',
    provincia: 'El Oro',
    region: 'Costa',
    lat: -3.2586,
    lng: -79.9554,
    lluvia_mm: 18.5,
    prob_lluvia: 85,
    temp: 26.2,
    caudal_rio_m3s: 145,
    riesgo_ml: 'ALTO',
    amenaza: 'Inundación Urbana',
    pronostico_48h: [],
    ...extra,
  };
}

describe('Casos límite: logica-controles', () => {
  it('calcularKpis([]) devuelve valores vacíos', () => {
    expect(calcularKpis([])).toEqual({ cantonMasLluvioso: null, alertasRojas: 0, precipMax: null });
  });

  it('sugerencias con lista vacía devuelve []', () => {
    expect(sugerencias([], 'x')).toEqual([]);
  });

  it('sugerencias con consulta vacía devuelve []', () => {
    expect(sugerencias([punto()], '')).toEqual([]);
  });

  it('sugerencias sin coincidencias devuelve []', () => {
    expect(sugerencias([punto()], 'zzzz')).toEqual([]);
  });

  it('lluviaProyectada con pronóstico vacío devuelve lluvia_mm', () => {
    expect(lluviaProyectada(punto({ pronostico_48h: [] }), 24)).toBe(18.5);
  });

  it('lluviaProyectada con pronóstico corto devuelve el último elemento', () => {
    expect(lluviaProyectada(punto({ pronostico_48h: [1, 2, 3] }), 48)).toBe(3);
  });

  it('maxProyectado([]) es 0', () => {
    expect(maxProyectado([], 12)).toBe(0);
  });

  it('proyectar([]) devuelve []', () => {
    expect(proyectar([], 12)).toEqual([]);
  });

  it('etiquetaRegion traduce Insular y respeta Costa', () => {
    expect(etiquetaRegion('Insular')).toBe('Galápagos');
    expect(etiquetaRegion('Costa')).toBe('Costa');
  });
});
