import '@angular/compiler';
import { Injector } from '@angular/core';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { EstadoService } from '../services/estado.service';
import { ApiService } from '../services/api.service';
import { AvisoService } from '../services/aviso.service';

const punto = (id: string, region = 'Costa'): any => ({
  id,
  nombre: id,
  provincia: 'X',
  region,
  lat: 0,
  lng: 0,
  lluvia_mm: 10,
  prob_lluvia: 50,
  temp: 20,
  caudal_rio_m3s: 5,
  riesgo_ml: 'BAJO',
  amenaza: 'Inundación Urbana',
  pronostico_48h: [10, 12],
});

const resp = (modo: 'REAL' | 'SIMULACION', ids: string[]): any => ({
  modo,
  resumen: { ciudad_mas_lluviosa: ids[0], max_mm: 10, alertas_altas: 0 },
  puntos: ids.map((i) => punto(i)),
});

function crear(api: Partial<Record<keyof ApiService, unknown>>) {
  const aviso = { ok: vi.fn(), error: vi.fn() };
  const inj = Injector.create({
    providers: [
      { provide: ApiService, useValue: api },
      { provide: AvisoService, useValue: aviso },
      { provide: EstadoService, useClass: EstadoService, deps: [] },
    ],
  });
  return inj.get(EstadoService);
}

describe('EstadoService', () => {
  it('fijarFiltroUnico comparte filtros con valorFiltroUnico y alternarFiltro', () => {
    const e = crear({});
    e.fijarFiltroUnico('region', 'Insular');
    expect(e.filtros().region.has('Insular')).toBe(true);
    expect(e.valorFiltroUnico('region')).toBe('Insular');
    e.alternarFiltro('region', 'Insular');
    expect(e.filtros().region.size).toBe(0);
    e.alternarFiltro('region', 'Insular');
    expect(e.valorFiltroUnico('region')).toBe('Insular');
    e.fijarFiltroUnico('region', null);
    expect(e.filtros().region.size).toBe(0);
    expect(e.valorFiltroUnico('region')).toBeNull();
  });

  it('cargarClima(true) usa simularTormenta y fija SIMULACION', () => {
    const api = { simularTormenta: vi.fn(() => of(resp('SIMULACION', ['a', 'b']))), clima: vi.fn() };
    const e = crear(api);
    e.cargarClima(true);
    expect(api.simularTormenta).toHaveBeenCalledOnce();
    expect(api.clima).not.toHaveBeenCalled();
    expect(e.modo()).toBe('SIMULACION');
    expect(e.puntos().map((p) => p.id)).toEqual(['a', 'b']);
  });

  it('cargarClima(false) usa clima', () => {
    const api = { simularTormenta: vi.fn(), clima: vi.fn(() => of(resp('REAL', ['a']))) };
    const e = crear(api);
    e.cargarClima(false);
    expect(api.clima).toHaveBeenCalledOnce();
    expect(api.simularTormenta).not.toHaveBeenCalled();
    expect(e.modo()).toBe('REAL');
  });

  it('ante error conserva puntos previos, cargandoClima false y errorClima true', () => {
    let fallar = false;
    const api = {
      clima: vi.fn(() => (fallar ? throwError(() => new Error('x')) : of(resp('REAL', ['a', 'b'])))),
    };
    const e = crear(api);
    e.cargarClima();
    fallar = true;
    e.cargarClima();
    expect(e.puntos().length).toBe(2);
    expect(e.cargandoClima()).toBe(false);
    expect(e.errorClima()).toBe(true);
  });

  it('horizonteH se conserva tras recargar puntos', () => {
    const api = { clima: vi.fn(() => of(resp('REAL', ['a']))) };
    const e = crear(api);
    e.horizonteH.set(24);
    e.cargarClima();
    e.cargarClima();
    expect(e.horizonteH()).toBe(24);
  });
});
