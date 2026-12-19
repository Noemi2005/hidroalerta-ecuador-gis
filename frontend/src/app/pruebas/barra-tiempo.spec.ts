import '@angular/compiler';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrowserTestingModule, platformBrowserTesting } from '@angular/platform-browser/testing';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { BarraTiempo } from '../components/barra-tiempo';
import { EstadoService } from '../services/estado.service';

describe('BarraTiempo', () => {
  const horizonteH = signal(0);
  const puntosFiltrados = signal<any[]>([]);

  beforeAll(() => {
    try {
      TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
    } catch {
      /* ya inicializado */
    }
  });

  beforeEach(() => {
    horizonteH.set(0);
    puntosFiltrados.set([]);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: EstadoService, useValue: { horizonteH, puntosFiltrados } }],
    });
  });

  function montar() {
    const fixture = TestBed.createComponent(BarraTiempo);
    fixture.detectChanges();
    return fixture;
  }

  it('horizonte inicial 0: Ahora, índice 0 y sin indicador de proyección', () => {
    const f = montar();
    const el: HTMLElement = f.nativeElement;
    expect(f.componentInstance.indice()).toBe(0);
    expect(f.componentInstance.etiqueta()).toBe('Ahora');
    expect(el.querySelector('.linea-tiempo-proyeccion')).toBeNull();
  });

  it('el slider (input value 3) fija horizonteH en 24 y muestra Proyección', () => {
    const f = montar();
    const el: HTMLElement = f.nativeElement;
    const slider = el.querySelector('input.linea-tiempo-slider') as HTMLInputElement;
    slider.value = '3';
    slider.dispatchEvent(new Event('input'));
    f.detectChanges();
    expect(horizonteH()).toBe(12);
    expect(f.componentInstance.indice()).toBe(3);
    expect(el.querySelector('.linea-tiempo-proyeccion')?.textContent).toContain('Proyección +12h');
  });

  it('elegir(4) fija horizonteH en 24', () => {
    const f = montar();
    f.componentInstance.elegir(4);
    expect(horizonteH()).toBe(24);
    expect(f.componentInstance.etiqueta()).toBe('+24h');
  });

  it('clic en la etiqueta +6h fija horizonteH en 6 y la marca activa', () => {
    const f = montar();
    const el: HTMLElement = f.nativeElement;
    const botones = Array.from(el.querySelectorAll('button.linea-tiempo-etiqueta')) as HTMLButtonElement[];
    botones.find((b) => b.textContent?.trim() === '+6h')!.click();
    f.detectChanges();
    expect(horizonteH()).toBe(6);
    expect(el.querySelector('button.activa')?.textContent?.trim()).toBe('+6h');
    expect(el.querySelector('.linea-tiempo-proyeccion')).not.toBeNull();
  });

  it('elegir acota valores fuera de rango y no finitos', () => {
    const f = montar();
    f.componentInstance.elegir(99);
    expect(horizonteH()).toBe(48);
    f.componentInstance.elegir(-5);
    expect(horizonteH()).toBe(0);
    f.componentInstance.elegir(NaN);
    expect(horizonteH()).toBe(0);
  });
});
