import { Component, computed, inject } from '@angular/core';
import { IonSpinner } from '@ionic/angular';
import { COLOR_RIESGO, PuntoClima, Reporte, colorCategoria } from '../models';
import { EstadoService, Pestana } from '../services/estado.service';

@Component({
  selector: 'app-panel-lateral',
  standalone: true,
  imports: [IonSpinner],
  template: `
    <div class="panel-buscador">
      <i class="bi bi-search" aria-hidden="true"></i>
      <input
        class="input"
        type="search"
        placeholder="Buscar cantón o provincia…"
        aria-label="Buscar cantón o provincia"
        [value]="estado.busqueda()"
        (input)="estado.busqueda.set($any($event.target).value)"
      />
    </div>

    <div class="pestanas" role="tablist">
      @for (t of pestanas; track t.id) {
        <button
          class="pestana"
          type="button"
          role="tab"
          [class.activa]="estado.pestana() === t.id"
          [attr.aria-selected]="estado.pestana() === t.id"
          (click)="estado.pestana.set(t.id)"
        >
          {{ t.texto }}
          <span class="contador mono">{{ cuenta(t.id) }}</span>
        </button>
      }
    </div>

    <div class="panel-cuerpo">
      @switch (estado.pestana()) {
        @case ('cantones') {
          @if (estado.cargandoClima()) {
            <div class="estado-centro"><ion-spinner name="crescent"></ion-spinner><span>Cargando cantones…</span></div>
          } @else if (estado.errorClima()) {
            <div class="estado-centro">
              <i class="bi bi-wifi-off icono-estado" aria-hidden="true"></i>
              <span>No se pudo cargar el clima.</span>
              <button class="btn btn-primary" type="button" (click)="estado.cargarClima(estado.modo() === 'SIMULACION')">
                Reintentar
              </button>
            </div>
          } @else if (!estado.puntosFiltrados().length) {
            <div class="estado-centro">
              <i class="bi bi-search icono-estado" aria-hidden="true"></i>
              <span>Ningún cantón coincide con los filtros.</span>
            </div>
          } @else {
            @for (p of estado.puntosFiltrados(); track p.id) {
              <button class="item" type="button" [class.activo]="activoId('punto') === p.id" (click)="estado.seleccionar('punto', p.id)">
                <span class="punto" [style.background]="color(p)"></span>
                <span class="item-texto">
                  <span class="item-titulo">{{ p.nombre }}</span>
                  <span class="item-sub">{{ p.provincia }} · {{ p.amenaza }}</span>
                </span>
                <span class="item-dato mono">{{ p.lluvia_mm.toFixed(1) }}<small> mm/h</small></span>
              </button>
            }
          }
        }

        @case ('reportes') {
          <div class="acciones-panel">
            <button class="btn btn-primary" type="button" (click)="estado.abrirModalReporte()">
              <i class="bi bi-plus-circle" aria-hidden="true"></i> Nuevo reporte
            </button>
            <button class="btn" type="button" [disabled]="estado.cargandoCercanos()" (click)="estado.buscarCercanos()">
              <i class="bi bi-geo-alt" aria-hidden="true"></i> Alertas cerca de mí (GPS)
            </button>
          </div>
          @if (estado.cercanos(); as c) {
            <div class="chip-fila">
              <span class="chip"><i class="bi bi-bullseye" aria-hidden="true"></i> Radio {{ c.radioKm }} km · {{ c.items.length }} incidentes</span>
              <button class="btn btn-ghost btn-sm" type="button" (click)="estado.limpiarCercanos()">Ver todos</button>
            </div>
          }
          @if (estado.cargandoReportes() || estado.cargandoCercanos()) {
            <div class="estado-centro"><ion-spinner name="crescent"></ion-spinner><span>Cargando reportes…</span></div>
          } @else if (estado.errorReportes()) {
            <div class="estado-centro">
              <i class="bi bi-wifi-off icono-estado" aria-hidden="true"></i>
              <span>No se pudieron cargar los reportes.</span>
              <button class="btn btn-primary" type="button" (click)="estado.cargarReportes()">Reintentar</button>
            </div>
          } @else if (!estado.reportesLista().length) {
            <div class="estado-centro">
              <i class="bi bi-inbox icono-estado" aria-hidden="true"></i>
              <span>{{ estado.cercanos() ? 'Sin incidentes cerca de ti.' : 'Aún no hay reportes ciudadanos.' }}</span>
            </div>
          } @else {
            @for (r of estado.reportesLista(); track r.id) {
              <button class="item" type="button" [class.activo]="activoId('reporte') === r.id" (click)="estado.seleccionar('reporte', r.id)">
                <span class="punto" [style.background]="colorReporte(r)"></span>
                <span class="item-texto">
                  <span class="item-titulo">{{ r.tipo }}</span>
                  <span class="item-sub">{{ r.ciudad }} · {{ r.descripcion }}</span>
                </span>
                <span class="chip chip-{{ r.urgencia }}">{{ r.urgencia }}</span>
              </button>
            }
          }
        }

        @case ('alertas') {
          @if (estado.cargandoClima()) {
            <div class="estado-centro"><ion-spinner name="crescent"></ion-spinner><span>Cargando cantones…</span></div>
          } @else if (estado.errorClima()) {
            <div class="estado-centro">
              <i class="bi bi-wifi-off icono-estado" aria-hidden="true"></i>
              <span>No se pudo cargar el clima.</span>
              <button class="btn btn-primary" type="button" (click)="estado.cargarClima(estado.modo() === 'SIMULACION')">
                Reintentar
              </button>
            </div>
          } @else if (!alertables().length) {
            <div class="estado-centro">
              <i class="bi bi-shield-check icono-estado" aria-hidden="true"></i>
              <span>Ningún cantón coincide con los filtros.</span>
            </div>
          } @else {
            @for (p of alertables(); track p.id) {
              <article class="tarjeta">
                <header class="tarjeta-cab">
                  <span class="punto" [style.background]="color(p)"></span>
                  <b>{{ p.nombre }}</b>
                  <span class="chip chip-{{ p.riesgo_ml }}">{{ p.riesgo_ml }}</span>
                </header>
                <div class="item-sub">{{ p.amenaza }} · {{ p.lluvia_mm.toFixed(1) }} mm/h · {{ p.caudal_rio_m3s.toFixed(1) }} m³/s</div>
                @if (estado.boletines()[p.id]; as b) {
                  @if (b.cargando) {
                    <div class="estado-fila"><ion-spinner name="dots"></ion-spinner> Generando boletín…</div>
                  } @else if (b.error) {
                    <div class="estado-fila error">No se pudo generar el boletín.</div>
                  } @else {
                    <p class="boletin">{{ b.texto }}</p>
                  }
                }
                <button class="btn btn-sm" type="button" [disabled]="estado.boletines()[p.id]?.cargando" (click)="estado.generarBoletin(p)">
                  <i class="bi bi-stars" aria-hidden="true"></i>
                  {{ estado.boletines()[p.id]?.texto ? 'Regenerar boletín' : 'Generar boletín' }}
                </button>
              </article>
            }
          }
        }
      }
    </div>

    <footer class="panel-pie">
      HidroAlerta Ecuador · Datos Open-Meteo y RainViewer · Modelo ML de riesgo
    </footer>
  `,
})
export class PanelLateral {
  readonly estado = inject(EstadoService);

  readonly pestanas: { id: Pestana; texto: string }[] = [
    { id: 'cantones', texto: 'Cantones' },
    { id: 'reportes', texto: 'Reportes' },
    { id: 'alertas', texto: 'Alertas IA' },
  ];

  /** Para Alertas IA: todos los cantones filtrados, ya ordenados por riesgo. */
  readonly alertables = computed(() => this.estado.puntosFiltrados());

  cuenta(id: Pestana): number {
    if (id === 'cantones') return this.estado.puntosFiltrados().length;
    if (id === 'reportes') return this.estado.reportesLista().length;
    return this.alertables().length;
  }

  color(p: PuntoClima): string {
    return COLOR_RIESGO[p.riesgo_ml];
  }

  colorReporte(r: Reporte): string {
    return colorCategoria(r.tipo);
  }

  activoId(tipo: 'punto' | 'reporte'): string | null {
    const s = this.estado.seleccion();
    return s && s.tipo === tipo ? s.id : null;
  }
}
