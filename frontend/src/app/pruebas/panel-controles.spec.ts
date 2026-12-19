import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PanelControles } from '../components/panel-controles';
import { EstadoService } from '../services/estado.service';
import { RadarService } from '../services/radar.service';

function punto(id: string, nombre: string, provincia: string, lluvia = 5): any {
  return {
    id,
    nombre,
    provincia,
    region: 'Costa',
    lat: -2,
    lng: -79,
    lluvia_mm: lluvia,
    prob_lluvia: 50,
    temp: 25,
    caudal_rio_m3s: 10,
    riesgo_ml: 'MEDIO',
    amenaza: 'Inundación Urbana',
    pronostico_48h: [],
  };
}

describe('PanelControles', () => {
  const puntos = signal<any[]>([]);
  const busqueda = signal('');
  const filtros = signal<any>({});
  const modo = signal<'REAL' | 'SIMULACION' | null>('REAL');
  const cargandoClima = signal(false);
  const mostrarMarcadores = signal(true);
  const mostrarReportes = signal(true);
  const kpis = signal<any>({ cantonMasLluvioso: null, alertasRojas: 0, precipMax: null });
  const valores: Record<string, string | null> = { region: null, riesgo: null };

  const estado = {
    puntos,
    busqueda,
    filtros,
    modo,
    cargandoClima,
    mostrarMarcadores,
    mostrarReportes,
    kpis,
    seleccionar: vi.fn(),
    cargarClima: vi.fn(),
    fijarFiltroUnico: vi.fn(),
    valorFiltroUnico: vi.fn((c: string) => valores[c] ?? null),
  };
  const radar = { activo: signal(false), cargando: signal(false), alternar: vi.fn() };

  beforeAll(() => {
    try {
      TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
    } catch {
      /* ya inicializado */
    }
  });

  beforeEach(() => {
    puntos.set([]);
    busqueda.set('');
    filtros.set({});
    modo.set('REAL');
    cargandoClima.set(false);
    mostrarMarcadores.set(true);
    mostrarReportes.set(true);
    kpis.set({ cantonMasLluvioso: null, alertasRojas: 0, precipMax: null });
    radar.activo.set(false);
    radar.cargando.set(false);
    estado.seleccionar.mockClear();
    estado.cargarClima.mockClear();
    estado.fijarFiltroUnico.mockClear();
    radar.alternar.mockClear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        { provide: EstadoService, useValue: estado },
        { provide: RadarService, useValue: radar },
      ],
    });
  });

  function montar() {
    const f = TestBed.createComponent(PanelControles);
    f.detectChanges();
    return f;
  }
  const textos = (el: HTMLElement, sel: string) =>
    Array.from(el.querySelectorAll(sel)).map((n) => n.textContent!.replace(/\s+/g, ' ').trim());

  it('KPIs muestran nombre, conteo y precipitación con formato NN.N mm/h', () => {
    puntos.set([punto('machala', 'Machala', 'El Oro', 24.5)]);
    kpis.set({ cantonMasLluvioso: 'Machala', alertasRojas: 2, precipMax: 24.5 });
    const el: HTMLElement = montar().nativeElement;
    expect(textos(el, '.kpi-valor')).toEqual(['Machala', '2', '24.5 mm/h']);
  });

  it('KPIs muestran "—" con puntos vacíos', () => {
    const el: HTMLElement = montar().nativeElement;
    expect(textos(el, '.kpi-valor')).toEqual(['—', '—', '—']);
  });

  it('opciones de región: Todas, Costa, Sierra, Amazonía, Galápagos; Galápagos fija "Insular"', () => {
    const el: HTMLElement = montar().nativeElement;
    const grupo = el.querySelector('[aria-label="Filtro de región"]') as HTMLElement;
    const etiquetas = textos(grupo, 'button');
    expect(etiquetas).toEqual(['Todas', 'Costa', 'Sierra', 'Amazonía', 'Galápagos']);
    expect(grupo.textContent).not.toContain('Insular');
    (Array.from(grupo.querySelectorAll('button')).find((b) => b.textContent!.includes('Galápagos')) as HTMLElement).click();
    expect(estado.fijarFiltroUnico).toHaveBeenCalledWith('region', 'Insular');
  });

  it('opciones de riesgo: Todos, ALTO, MEDIO, BAJO y clic fija el filtro', () => {
    const el: HTMLElement = montar().nativeElement;
    const grupo = el.querySelector('[aria-label="Filtro de nivel de riesgo"]') as HTMLElement;
    expect(textos(grupo, 'button')).toEqual(['Todos', 'ALTO', 'MEDIO', 'BAJO']);
    (grupo.querySelectorAll('button')[1] as HTMLElement).click();
    expect(estado.fijarFiltroUnico).toHaveBeenCalledWith('riesgo', 'ALTO');
  });

  it('switches con role="switch" y aria-checked correcto; radar deshabilitado al cargar y alterna al clic', () => {
    mostrarReportes.set(false);
    radar.activo.set(true);
    const f = montar();
    const el: HTMLElement = f.nativeElement;
    const sw = Array.from(el.querySelectorAll('[role="switch"]')) as HTMLButtonElement[];
    expect(sw.length).toBe(3);
    expect(sw.map((s) => s.getAttribute('aria-checked'))).toEqual(['true', 'true', 'false']);
    expect(sw[0].disabled).toBe(false);
    sw[0].click();
    expect(radar.alternar).toHaveBeenCalledTimes(1);
    sw[1].click();
    expect(mostrarMarcadores()).toBe(false);
    f.detectChanges();
    expect(el.querySelectorAll('[role="switch"]')[1].getAttribute('aria-checked')).toBe('false');
    radar.cargando.set(true);
    f.detectChanges();
    expect((el.querySelectorAll('[role="switch"]')[0] as HTMLButtonElement).disabled).toBe(true);
  });

  it('demo en REAL: texto de simulación y llama cargarClima(true)', () => {
    const el: HTMLElement = montar().nativeElement;
    const b = el.querySelector('.ctrl-demo button') as HTMLButtonElement;
    expect(b.textContent).toContain('Simular Fenómeno El Niño / Tormenta Extrema');
    b.click();
    expect(estado.cargarClima).toHaveBeenCalledWith(true);
  });

  it('demo en SIMULACION: "Datos Reales en Vivo" y llama cargarClima(false)', () => {
    modo.set('SIMULACION');
    const el: HTMLElement = montar().nativeElement;
    const b = el.querySelector('.ctrl-demo button') as HTMLButtonElement;
    expect(b.textContent).toContain('Datos Reales en Vivo');
    b.click();
    expect(estado.cargarClima).toHaveBeenCalledWith(false);
  });

  it('botón de demo deshabilitado si cargandoClima', () => {
    cargandoClima.set(true);
    const el: HTMLElement = montar().nativeElement;
    expect((el.querySelector('.ctrl-demo button') as HTMLButtonElement).disabled).toBe(true);
  });

  describe('buscador', () => {
    function escribir(f: any, texto: string) {
      const input = (f.nativeElement as HTMLElement).querySelector('input') as HTMLInputElement;
      input.value = texto;
      input.dispatchEvent(new Event('input'));
      f.detectChanges();
      return input;
    }
    const teclear = (f: any, input: HTMLInputElement, key: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      f.detectChanges();
    };

    beforeEach(() => {
      puntos.set([punto('machala', 'Machala', 'El Oro', 20), punto('macas', 'Macas', 'Morona Santiago', 5)]);
    });

    it('escribir muestra sugerencias', () => {
      const f = montar();
      escribir(f, 'mac');
      expect(textos(f.nativeElement, '[role="option"]').length).toBe(2);
    });

    it('ArrowDown + Enter llama seleccionar("punto", id) y cierra la lista', () => {
      const f = montar();
      const input = escribir(f, 'mac');
      teclear(f, input, 'ArrowDown');
      teclear(f, input, 'Enter');
      expect(estado.seleccionar).toHaveBeenCalledWith('punto', 'macas');
      expect((f.nativeElement as HTMLElement).querySelector('[role="listbox"]')).toBeNull();
    });

    it('Escape cierra la lista', () => {
      const f = montar();
      const input = escribir(f, 'mac');
      teclear(f, input, 'Escape');
      expect((f.nativeElement as HTMLElement).querySelector('[role="listbox"]')).toBeNull();
    });

    it('muestra "Sin resultados" si nada coincide', () => {
      const f = montar();
      escribir(f, 'zzz');
      expect((f.nativeElement as HTMLElement).querySelector('.ctrl-sin-resultados')?.textContent).toContain('Sin resultados');
    });
  });
});
