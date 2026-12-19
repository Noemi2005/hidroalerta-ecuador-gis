import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { AvisoService } from './aviso.service';

interface Fotograma {
  time: number;
  path: string;
}

interface RespuestaRainViewer {
  host: string;
  radar: { past: Fotograma[] };
}

const URL_API = 'https://api.rainviewer.com/public/weather-maps.json';
const INTERVALO_MS = 600;

/** Radar RainViewer: solo fotogramas pasados (desde 2026 la API gratuita no incluye pronóstico). */
@Injectable({ providedIn: 'root' })
export class RadarService {
  private readonly http = inject(HttpClient);
  private readonly aviso = inject(AvisoService);
  private temporizador: ReturnType<typeof setInterval> | null = null;

  readonly activo = signal(false);
  readonly cargando = signal(false);
  readonly reproduciendo = signal(false);
  readonly indice = signal(0);
  private readonly host = signal('');
  readonly fotogramas = signal<Fotograma[]>([]);

  /** Plantilla de URL de teselas del fotograma actual, o null si no hay datos. */
  readonly urlTeselas = computed(() => {
    const f = this.fotogramas()[this.indice()];
    return f && this.activo() ? `${this.host()}${f.path}/256/{z}/{x}/{y}/2/1_1.png` : null;
  });

  /** Hora local legible del fotograma actual. */
  readonly horaActual = computed(() => {
    const f = this.fotogramas()[this.indice()];
    return f ? new Date(f.time * 1000).toLocaleTimeString('es-EC', { hour: '2-digit', minute: '2-digit' }) : '--:--';
  });

  alternar(): void {
    if (this.activo()) {
      this.detener();
      this.activo.set(false);
      return;
    }
    this.cargar();
  }

  private cargar(): void {
    this.cargando.set(true);
    this.http.get<RespuestaRainViewer>(URL_API).subscribe({
      next: (r) => {
        const past = r.radar?.past ?? [];
        this.cargando.set(false);
        if (!past.length) {
          this.aviso.error('El radar no tiene fotogramas disponibles ahora.');
          return;
        }
        this.host.set(r.host);
        this.fotogramas.set(past);
        this.indice.set(past.length - 1);
        this.activo.set(true);
        this.reproducir();
      },
      error: () => {
        this.cargando.set(false);
        this.aviso.error('No se pudo cargar el radar de lluvia. El mapa sigue disponible.');
      },
    });
  }

  reproducir(): void {
    if (!this.fotogramas().length) return;
    this.detener();
    this.reproduciendo.set(true);
    this.temporizador = setInterval(
      () => this.indice.update((i) => (i + 1) % this.fotogramas().length),
      INTERVALO_MS,
    );
  }

  pausar(): void {
    this.detener();
  }

  alternarReproduccion(): void {
    if (this.reproduciendo()) this.pausar();
    else this.reproducir();
  }

  irA(i: number): void {
    this.indice.set(Math.max(0, Math.min(i, this.fotogramas().length - 1)));
  }

  private detener(): void {
    if (this.temporizador) clearInterval(this.temporizador);
    this.temporizador = null;
    this.reproduciendo.set(false);
  }
}
