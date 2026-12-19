import { Component, ElementRef, HostListener, computed, inject, input, signal } from '@angular/core';
import { ClaveFiltro, EstadoService } from '../services/estado.service';
import { normalizar } from '../models';
import { etiquetaRegion } from '../logica-controles';

/** Filtro segmentado: etiqueta, valor debajo y menú con buscador y casillas con contador. */
@Component({
  selector: 'app-filtro-desplegable',
  standalone: true,
  template: `
    <div class="filtro" [class.abierto]="abierto()">
      <button
        class="filtro-btn"
        type="button"
        aria-haspopup="listbox"
        [attr.aria-expanded]="abierto()"
        (click)="abierto.set(!abierto())"
      >
        <span class="filtro-etiqueta">{{ etiqueta() }}</span>
        <span class="filtro-valor">{{ valor() }}</span>
        <i class="bi bi-chevron-down" aria-hidden="true"></i>
      </button>

      @if (abierto()) {
        <div class="menu" role="listbox" [attr.aria-label]="etiqueta()">
          <input
            class="input"
            type="search"
            placeholder="Buscar…"
            [attr.aria-label]="'Buscar en ' + etiqueta()"
            [value]="texto()"
            (input)="texto.set($any($event.target).value)"
          />
          <div class="menu-lista">
            @for (o of visibles(); track o.valor) {
              <label class="menu-item">
                <input
                  type="checkbox"
                  [checked]="estado.filtros()[clave()].has(o.valor)"
                  (change)="estado.alternarFiltro(clave(), o.valor)"
                />
                <span class="caja" aria-hidden="true"></span>
                <span class="menu-texto">{{ mostrar(o.valor) }}</span>
                <span class="contador mono">{{ o.cuenta }}</span>
              </label>
            } @empty {
              <div class="vacio-mini">Sin resultados</div>
            }
          </div>
          @if (estado.filtros()[clave()].size) {
            <button class="btn btn-ghost btn-sm menu-limpiar" type="button" (click)="estado.limpiarFiltro(clave())">
              Limpiar selección
            </button>
          }
        </div>
      }
    </div>
  `,
})
export class FiltroDesplegable {
  readonly estado = inject(EstadoService);
  private readonly ref = inject(ElementRef<HTMLElement>);

  readonly clave = input.required<ClaveFiltro>();
  readonly etiqueta = input.required<string>();

  readonly abierto = signal(false);
  readonly texto = signal('');

  /** Texto mostrado de una opción; el valor guardado no cambia. */
  mostrar(v: string): string {
    return this.clave() === 'region' ? etiquetaRegion(v) : v;
  }

  readonly visibles = computed(() => {
    const q = normalizar(this.texto());
    return this.estado.opciones(this.clave()).filter((o) => !q || normalizar(this.mostrar(o.valor)).includes(q));
  });

  readonly valor = computed(() => {
    const sel = [...this.estado.filtros()[this.clave()]];
    if (!sel.length) return 'Todos';
    return sel.length === 1 ? this.mostrar(sel[0]) : `${sel.length} seleccionados`;
  });

  @HostListener('document:click', ['$event'])
  cerrarAlTocarFuera(e: Event): void {
    if (this.abierto() && !this.ref.nativeElement.contains(e.target)) this.abierto.set(false);
  }

  @HostListener('document:keydown.escape')
  cerrarConEsc(): void {
    this.abierto.set(false);
  }
}
