import { Component, computed, inject, signal } from '@angular/core';
import { IonSpinner } from '@ionic/angular';
import { REGIONES_UI, sugerencias } from '../logica-controles';
import { COLOR_RIESGO, PuntoClima } from '../models';
import { EstadoService } from '../services/estado.service';
import { RadarService } from '../services/radar.service';

/** Panel de controles: KPIs (4.1). Las tareas 4.2 a 4.5 añaden buscador, filtros, capas y demo. */
@Component({
  selector: 'app-panel-controles',
  standalone: true,
  imports: [IonSpinner],
  template: `
    <section class="ctrl-raiz">
      <!-- KPIs -->
      <div class="kpi-rejilla">
        <article class="kpi-tarjeta">
          <i class="bi bi-geo-alt-fill kpi-icono" aria-hidden="true"></i>
          <span class="kpi-etiqueta">Cantón más lluvioso ahora</span>
          <strong class="kpi-valor">{{ cantonMasLluvioso() }}</strong>
        </article>
        <article class="kpi-tarjeta">
          <i class="bi bi-exclamation-triangle-fill kpi-icono" aria-hidden="true"></i>
          <span class="kpi-etiqueta">Alertas Rojas activas</span>
          <strong class="kpi-valor">{{ alertasRojas() }}</strong>
        </article>
        <article class="kpi-tarjeta">
          <i class="bi bi-cloud-rain-heavy-fill kpi-icono" aria-hidden="true"></i>
          <span class="kpi-etiqueta">Precipitación máxima</span>
          <strong class="kpi-valor">{{ precipMax() }}</strong>
        </article>
      </div>

      <!-- Buscador con autocompletado -->
      <div class="ctrl-buscador">
        <input
          class="ctrl-busqueda-input"
          type="search"
          role="combobox"
          autocomplete="off"
          aria-label="Buscar cantón o provincia"
          placeholder="Buscar cantón o provincia…"
          aria-autocomplete="list"
          aria-controls="ctrl-sugerencias"
          [attr.aria-expanded]="listaVisible()"
          [attr.aria-activedescendant]="idActivo()"
          [value]="estado.busqueda()"
          (input)="alEscribir($event)"
          (focus)="abierta.set(true)"
          (blur)="abierta.set(false)"
          (keydown)="alTeclear($event)"
        />
        @if (listaVisible()) {
          <ul class="ctrl-sugerencias" id="ctrl-sugerencias" role="listbox" aria-label="Sugerencias">
            @for (p of lista(); track p.id; let i = $index) {
              <li
                class="ctrl-sugerencia"
                [class.ctrl-sugerencia-activa]="i === indice()"
                role="option"
                [id]="'ctrl-sug-' + p.id"
                [attr.aria-selected]="i === indice()"
                (mousedown)="elegir(p, $event)"
              >
                <span class="ctrl-punto" [style.background]="color(p)"></span>
                <span class="ctrl-sug-nombre">{{ p.nombre }}</span>
                <span class="ctrl-sug-prov">{{ p.provincia }}</span>
              </li>
            }
          </ul>
        } @else if (sinResultados()) {
          <div class="ctrl-sin-resultados" role="status">Sin resultados</div>
        }
      </div>

      <!-- Filtros -->
      <div class="ctrl-filtros">
        <div class="ctrl-grupo" role="group" aria-label="Filtro de región">
          <span class="ctrl-titulo">Región</span>
          <div class="ctrl-pastillas">
            @for (r of regiones; track r.etiqueta) {
              <button
                type="button"
                class="ctrl-pastilla"
                [class.activa]="estado.valorFiltroUnico('region') === r.valor"
                [attr.aria-pressed]="estado.valorFiltroUnico('region') === r.valor"
                (click)="estado.fijarFiltroUnico('region', r.valor)"
              >
                {{ r.etiqueta }}
              </button>
            }
          </div>
        </div>
        <div class="ctrl-grupo" role="group" aria-label="Filtro de nivel de riesgo">
          <span class="ctrl-titulo">Riesgo</span>
          <div class="ctrl-pastillas">
            @for (n of niveles; track n.etiqueta) {
              <button
                type="button"
                class="ctrl-pastilla"
                [class.activa]="estado.valorFiltroUnico('riesgo') === n.valor"
                [attr.aria-pressed]="estado.valorFiltroUnico('riesgo') === n.valor"
                (click)="estado.fijarFiltroUnico('riesgo', n.valor)"
              >
                @if (n.valor) {
                  <span class="ctrl-punto" [style.background]="n.color"></span>
                }
                {{ n.etiqueta }}
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Capas -->
      <div class="ctrl-capas" role="group" aria-label="Capas del mapa">
        <span class="ctrl-titulo">Capas</span>
        <button
          type="button"
          class="ctrl-capa"
          role="switch"
          [attr.aria-checked]="radar.activo()"
          [disabled]="radar.cargando()"
          (click)="radar.alternar()"
        >
          <i class="bi bi-cloud-drizzle-fill" aria-hidden="true"></i>
          <span class="ctrl-capa-texto">Radar RainViewer</span>
          <span class="ctrl-switch" [class.ctrl-switch-activo]="radar.activo()" aria-hidden="true"></span>
        </button>
        <button
          type="button"
          class="ctrl-capa"
          role="switch"
          [attr.aria-checked]="estado.mostrarMarcadores()"
          (click)="estado.mostrarMarcadores.set(!estado.mostrarMarcadores())"
        >
          <i class="bi bi-geo-alt-fill" aria-hidden="true"></i>
          <span class="ctrl-capa-texto">Marcadores ML</span>
          <span class="ctrl-switch" [class.ctrl-switch-activo]="estado.mostrarMarcadores()" aria-hidden="true"></span>
        </button>
        <button
          type="button"
          class="ctrl-capa"
          role="switch"
          [attr.aria-checked]="estado.mostrarReportes()"
          (click)="estado.mostrarReportes.set(!estado.mostrarReportes())"
        >
          <i class="bi bi-megaphone-fill" aria-hidden="true"></i>
          <span class="ctrl-capa-texto">Reportes Ciudadanos</span>
          <span class="ctrl-switch" [class.ctrl-switch-activo]="estado.mostrarReportes()" aria-hidden="true"></span>
        </button>
      </div>

      <!-- Demo -->
      <div class="ctrl-demo">
        @if (estado.modo() === 'REAL') {
          <button
            type="button"
            class="ctrl-btn-simular"
            [disabled]="estado.cargandoClima()"
            (click)="estado.cargarClima(true)"
          >
            @if (estado.cargandoClima()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              <i class="bi bi-cloud-lightning-rain-fill" aria-hidden="true"></i>
            }
            <span>Simular Fenómeno El Niño / Tormenta Extrema</span>
          </button>
        } @else if (estado.modo() === 'SIMULACION') {
          <button
            type="button"
            class="ctrl-btn-real"
            [disabled]="estado.cargandoClima()"
            (click)="estado.cargarClima(false)"
          >
            @if (estado.cargandoClima()) {
              <ion-spinner name="crescent"></ion-spinner>
            } @else {
              <i class="bi bi-broadcast" aria-hidden="true"></i>
            }
            <span>Datos Reales en Vivo</span>
          </button>
        }
      </div>
    </section>
  `,
})
export class PanelControles {
  readonly estado = inject(EstadoService);
  readonly radar = inject(RadarService);

  private readonly sinDatos = computed(() => this.estado.puntos().length === 0);

  readonly cantonMasLluvioso = computed(() => this.estado.kpis().cantonMasLluvioso ?? '—');
  readonly alertasRojas = computed(() => (this.sinDatos() ? '—' : String(this.estado.kpis().alertasRojas)));
  readonly precipMax = computed(() => {
    const v = this.estado.kpis().precipMax;
    return v === null || v === undefined ? '—' : `${v.toFixed(1)} mm/h`;
  });

  readonly regiones = REGIONES_UI;
  readonly niveles = [
    { etiqueta: 'Todos', valor: null, color: '' },
    { etiqueta: 'ALTO', valor: 'ALTO', color: COLOR_RIESGO['ALTO'] },
    { etiqueta: 'MEDIO', valor: 'MEDIO', color: COLOR_RIESGO['MEDIO'] },
    { etiqueta: 'BAJO', valor: 'BAJO', color: COLOR_RIESGO['BAJO'] },
  ];

  readonly abierta = signal(false);
  readonly indice = signal(0);

  readonly lista = computed(() => sugerencias(this.estado.puntos(), this.estado.busqueda(), 8));
  readonly listaVisible = computed(() => this.abierta() && this.lista().length > 0);
  readonly sinResultados = computed(
    () => this.abierta() && this.estado.busqueda().trim() !== '' && this.lista().length === 0,
  );
  readonly idActivo = computed(() => {
    const p = this.listaVisible() ? this.lista()[this.indice()] : undefined;
    return p ? 'ctrl-sug-' + p.id : null;
  });

  color(p: PuntoClima): string {
    return COLOR_RIESGO[p.riesgo_ml];
  }

  alEscribir(ev: Event): void {
    this.estado.busqueda.set((ev.target as HTMLInputElement).value);
    this.indice.set(0);
    this.abierta.set(true);
  }

  alTeclear(ev: KeyboardEvent): void {
    const n = this.lista().length;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      this.abierta.set(true);
      if (n === 0) return;
      const d = ev.key === 'ArrowDown' ? 1 : -1;
      this.indice.set((this.indice() + d + n) % n);
    } else if (ev.key === 'Enter') {
      const p = this.lista()[this.indice()];
      if (this.listaVisible() && p) {
        ev.preventDefault();
        this.elegir(p);
      }
    } else if (ev.key === 'Escape') {
      this.abierta.set(false);
    }
  }

  elegir(p: PuntoClima, ev?: Event): void {
    ev?.preventDefault(); // evita perder el foco antes del clic
    this.estado.seleccionar('punto', p.id);
    this.abierta.set(false);
  }}

