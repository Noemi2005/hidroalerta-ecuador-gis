import { Component, HostListener, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IonSpinner } from '@ionic/angular';
import { Riesgo, TIPOS_REPORTE } from '../models';
import { AvisoService } from '../services/aviso.service';
import { EstadoService } from '../services/estado.service';

@Component({
  selector: 'app-modal-reporte',
  standalone: true,
  imports: [FormsModule, IonSpinner],
  template: `
    @if (estado.modalAbierto()) {
    <div class="fondo-modal" (click)="estado.cerrarModalReporte()">
      <form
        class="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-reporte"
        novalidate
        (click)="$event.stopPropagation()"
        (ngSubmit)="enviar()"
      >
        <header class="modal-cab">
          <h2 id="titulo-reporte" class="modal-titulo">Nuevo reporte ciudadano</h2>
          <div class="modal-acciones">
            <button class="icono-btn" type="button" aria-label="Cerrar" (click)="estado.cerrarModalReporte()">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </header>

        <div class="modal-cuerpo form-grid">
          <label class="campo">
            <span class="etiqueta">Tipo</span>
            <select class="input" name="tipo" [(ngModel)]="tipo" [class.invalido]="intento() && !tipo">
              @for (t of tipos; track t) {
                <option [value]="t">{{ t }}</option>
              }
            </select>
          </label>

          <label class="campo">
            <span class="etiqueta">Urgencia</span>
            <select class="input" name="urgencia" [(ngModel)]="urgencia">
              <option value="ALTO">ALTO</option>
              <option value="MEDIO">MEDIO</option>
              <option value="BAJO">BAJO</option>
            </select>
          </label>

          <label class="campo">
            <span class="etiqueta">Ciudad</span>
            <input
              class="input"
              name="ciudad"
              maxlength="80"
              placeholder="Ej. Machala"
              [(ngModel)]="ciudad"
              [class.invalido]="intento() && !ciudad.trim()"
            />
            @if (intento() && !ciudad.trim()) { <span class="error-campo">Escribe la ciudad.</span> }
          </label>

          <div class="campo">
            <span class="etiqueta">Ubicación</span>
            <div class="ubicacion">
              <span class="mono ubicacion-valor" [class.invalido-texto]="intento() && !estado.ubicacionReporte()">
                @if (estado.ubicacionReporte(); as u) {
                  {{ u.lat.toFixed(5) }}, {{ u.lng.toFixed(5) }}
                } @else {
                  Sin ubicación
                }
              </span>
            </div>
            <div class="fila-botones">
              <button class="btn btn-sm" type="button" [disabled]="obteniendoGps()" (click)="usarGps()">
                @if (obteniendoGps()) { <ion-spinner name="dots"></ion-spinner> } @else { <i class="bi bi-crosshair"></i> }
                Usar mi GPS
              </button>
              <button class="btn btn-sm" type="button" (click)="estado.elegirEnMapa()">
                <i class="bi bi-cursor"></i> Elegir en el mapa
              </button>
            </div>
            @if (intento() && !estado.ubicacionReporte()) { <span class="error-campo">Fija la ubicación del reporte.</span> }
          </div>

          <label class="campo completo">
            <span class="etiqueta">Descripción</span>
            <textarea
              class="input area"
              name="descripcion"
              rows="4"
              maxlength="500"
              placeholder="Describe lo que ocurre…"
              [(ngModel)]="descripcion"
              [class.invalido]="intento() && !descripcion.trim()"
            ></textarea>
            @if (intento() && !descripcion.trim()) { <span class="error-campo">Escribe una descripción.</span> }
          </label>
        </div>

        <footer class="modal-pie">
          <button class="btn btn-ghost" type="button" (click)="estado.cerrarModalReporte()">Cancelar</button>
          <button class="btn btn-primary" type="submit" [disabled]="estado.enviandoReporte()">
            @if (estado.enviandoReporte()) { <ion-spinner name="dots"></ion-spinner> }
            Enviar reporte
          </button>
        </footer>
      </form>
    </div>
    }
  `,
})
export class ModalReporte {
  readonly estado = inject(EstadoService);
  private readonly aviso = inject(AvisoService);

  readonly tipos = TIPOS_REPORTE;
  tipo = TIPOS_REPORTE[0];
  urgencia: Riesgo = 'MEDIO';
  ciudad = '';
  descripcion = '';

  readonly intento = signal(false);
  readonly obteniendoGps = signal(false);

  @HostListener('document:keydown.escape')
  cerrar(): void {
    if (this.estado.modalAbierto()) this.estado.cerrarModalReporte();
  }

  async usarGps(): Promise<void> {
    this.obteniendoGps.set(true);
    try {
      const { lat, lng } = await this.estado.obtenerGps();
      this.estado.ubicacionReporte.set({ lat, lng });
    } catch (e) {
      this.aviso.error((e as Error).message);
    } finally {
      this.obteniendoGps.set(false);
    }
  }

  /** Limpia el formulario tras un envío exitoso. */
  private reiniciar(): void {
    this.tipo = TIPOS_REPORTE[0];
    this.urgencia = 'MEDIO';
    this.ciudad = '';
    this.descripcion = '';
    this.intento.set(false);
  }

  enviar(): void {
    this.intento.set(true);
    const u = this.estado.ubicacionReporte();
    if (!this.tipo || !this.ciudad.trim() || !this.descripcion.trim() || !u) return;
    this.estado.enviarReporte({
      tipo: this.tipo,
      descripcion: this.descripcion.trim(),
      ciudad: this.ciudad.trim(),
      urgencia: this.urgencia,
      lat: u.lat,
      lng: u.lng,
    }, () => this.reiniciar());
  }
}
