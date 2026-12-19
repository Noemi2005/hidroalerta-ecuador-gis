import { Component, computed, inject } from '@angular/core';
import { HORIZONTES, maxProyectado } from '../logica-controles';
import { EstadoService } from '../services/estado.service';

/** Línea de tiempo: elige el horizonte de proyección (Ahora … +48h). */
@Component({
  selector: 'app-barra-tiempo',
  standalone: true,
  template: `
    <div class="linea-tiempo" role="group" aria-label="Horizonte de proyección de lluvia">
      <div class="linea-tiempo-cabecera">
        <span class="linea-tiempo-titulo"><i class="bi bi-clock-history" aria-hidden="true"></i> Línea de tiempo</span>
        @if (estado.horizonteH() > 0) {
          <span class="linea-tiempo-proyeccion">
            <i class="bi bi-graph-up-arrow" aria-hidden="true"></i>
            Proyección +{{ estado.horizonteH() }}h · máx. {{ maximo().toFixed(1) }} mm/h
          </span>
        }
      </div>
      <input
        class="linea-tiempo-slider"
        type="range"
        min="0"
        max="5"
        step="1"
        [value]="indice()"
        [attr.aria-label]="'Horizonte de proyección: ' + etiqueta()"
        [attr.aria-valuetext]="etiqueta()"
        (input)="elegir($any($event.target).valueAsNumber)"
      />
      <div class="linea-tiempo-etiquetas">
        @for (h of horizontes; track h.horas; let i = $index) {
          <button
            type="button"
            class="linea-tiempo-etiqueta"
            [class.activa]="i === indice()"
            [attr.aria-pressed]="i === indice()"
            (click)="elegir(i)"
          >
            {{ h.etiqueta }}
          </button>
        }
      </div>
    </div>
  `,
})
export class BarraTiempo {
  readonly estado = inject(EstadoService);
  readonly horizontes = HORIZONTES;

  readonly indice = computed(() => {
    const i = HORIZONTES.findIndex((h) => h.horas === this.estado.horizonteH());
    return i < 0 ? 0 : i;
  });
  readonly etiqueta = computed(() => HORIZONTES[this.indice()].etiqueta);
  readonly maximo = computed(() => maxProyectado(this.estado.puntosFiltrados(), this.estado.horizonteH()));

  elegir(i: number): void {
    const idx = Number.isFinite(i) ? Math.min(HORIZONTES.length - 1, Math.max(0, Math.round(i))) : 0;
    this.estado.horizonteH.set(HORIZONTES[idx].horas);
  }
}
