import * as L from 'leaflet';
import { Modo, PuntoClima, normalizar } from '../models';

export type NivelLluvia = 'llovizna' | 'moderada' | 'fuerte' | 'torrencial';

interface Perfil {
  gotas: number;
  largo: [number, number];
  velocidad: [number, number]; // px/s
  alfa: number;
  velo: number; // opacidad del velo azulado
  radio: number; // px de la zona a zoom 7
}

const PERFILES: Record<NivelLluvia, Perfil> = {
  llovizna: { gotas: 25, largo: [6, 10], velocidad: [250, 350], alfa: 0.35, velo: 0.04, radio: 40 },
  moderada: { gotas: 60, largo: [9, 15], velocidad: [400, 550], alfa: 0.45, velo: 0.08, radio: 50 },
  fuerte: { gotas: 110, largo: [13, 22], velocidad: [600, 800], alfa: 0.5, velo: 0.13, radio: 60 },
  torrencial: { gotas: 180, largo: [18, 30], velocidad: [850, 1100], alfa: 0.6, velo: 0.2, radio: 70 },
};

const MAX_GOTAS = 1500;
const ZOOM_BASE = 7;
const RADIO_MIN = 30;
const RADIO_MAX = 700;
const VIENTO = 0.22; // desplazamiento horizontal por px de caída (viento leve)
const CIUDADES_SIMULADAS = ['machala', 'rio jubones', 'quito', 'tena'];

/** Clasifica la intensidad según lluvia_mm. Los cantones simulados salen torrenciales. */
export function nivelLluvia(mm: number, forzarTorrencial = false): NivelLluvia {
  if (forzarTorrencial || mm > 30) return 'torrencial';
  if (mm >= 10) return 'fuerte';
  if (mm >= 2.5) return 'moderada';
  return 'llovizna';
}

interface Gota {
  x: number; // posición horizontal normalizada [-1, 1]
  p: number; // progreso de caída [0, 1]
  velocidad: number;
  largo: number;
}

interface Zona {
  lat: number;
  lng: number;
  perfil: Perfil;
  gotas: Gota[];
}

const aleatorio = (min: number, max: number): number => min + Math.random() * (max - min);

/**
 * Capa de lluvia: un canvas sobre los tiles (pointer-events: none) con gotas animadas
 * dentro de una zona circular alrededor de cada cantón con lluvia.
 */
export class CapaLluvia {
  private readonly canvas = document.createElement('canvas');
  private readonly ctx: CanvasRenderingContext2D;
  private zonas: Zona[] = [];
  private activa = true;
  private raf = 0;
  private ultimo = 0;
  private dpr = 1;
  private readonly alCambiarVisibilidad = () => (document.hidden ? this.detener() : this.iniciar());
  private readonly alRedimensionar = () => this.ajustarTamano();

  constructor(private readonly mapa: L.Map) {
    this.canvas.setAttribute('aria-hidden', 'true');
    Object.assign(this.canvas.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      pointerEvents: 'none',
      zIndex: '401',
    });
    this.mapa.getContainer().appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d')!;
    this.mapa.on('resize', this.alRedimensionar);
    document.addEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.ajustarTamano();
  }

  /** Reconstruye las zonas con los datos de /clima. Solo lluvia_mm > 0. */
  actualizar(puntos: PuntoClima[], modo: Modo): void {
    const llueve = puntos.filter((p) => p.lluvia_mm > 0);
    const base = llueve.map((p) => {
      const forzar = modo === 'SIMULACION' && CIUDADES_SIMULADAS.includes(normalizar(p.nombre));
      return { p, perfil: PERFILES[nivelLluvia(p.lluvia_mm, forzar)] };
    });
    const total = base.reduce((s, b) => s + b.perfil.gotas, 0);
    const escala = total > MAX_GOTAS ? MAX_GOTAS / total : 1; // limita el total de gotas
    this.zonas = base.map(({ p, perfil }) => {
      const n = Math.max(4, Math.floor(perfil.gotas * escala));
      const gotas = Array.from({ length: n }, () => this.nuevaGota(perfil, true));
      return { lat: p.lat, lng: p.lng, perfil, gotas };
    });
    this.iniciar();
  }

  /** Enciende o apaga la capa. Apagada no consume CPU. */
  activar(valor: boolean): void {
    this.activa = valor;
    if (valor) this.iniciar();
    else {
      this.detener();
      this.limpiar();
    }
  }

  destruir(): void {
    this.detener();
    this.mapa.off('resize', this.alRedimensionar);
    document.removeEventListener('visibilitychange', this.alCambiarVisibilidad);
    this.canvas.remove();
  }

  private nuevaGota(perfil: Perfil, aleatorioInicial: boolean): Gota {
    return {
      x: aleatorio(-1, 1),
      p: aleatorioInicial ? Math.random() : 0,
      velocidad: aleatorio(...perfil.velocidad),
      largo: aleatorio(...perfil.largo),
    };
  }

  private iniciar(): void {
    if (!this.activa || document.hidden || this.raf || !this.zonas.length) return;
    this.ultimo = performance.now();
    this.raf = requestAnimationFrame((t) => this.cuadro(t));
  }

  private detener(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private ajustarTamano(): void {
    const { x, y } = this.mapa.getSize();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.max(1, Math.floor(x * this.dpr));
    this.canvas.height = Math.max(1, Math.floor(y * this.dpr));
  }

  private limpiar(): void {
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Radio en px: crece con el zoom (2^(zoom-7)) y se acota. */
  private radioPx(perfil: Perfil): number {
    const r = perfil.radio * Math.pow(2, this.mapa.getZoom() - ZOOM_BASE);
    return Math.min(RADIO_MAX, Math.max(RADIO_MIN, r));
  }

  private cuadro(ahora: number): void {
    this.raf = 0;
    if (!this.activa || document.hidden) return;
    const dt = Math.min(0.05, (ahora - this.ultimo) / 1000);
    this.ultimo = ahora;
    this.dibujar(dt);
    this.raf = requestAnimationFrame((t) => this.cuadro(t));
  }

  private dibujar(dt: number): void {
    const ctx = this.ctx;
    const { x: ancho, y: alto } = this.mapa.getSize();
    this.limpiar();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineWidth = 1;

    for (const z of this.zonas) {
      const R = this.radioPx(z.perfil);
      const c = this.mapa.latLngToContainerPoint([z.lat, z.lng]); // se reposiciona con zoom y movimiento
      const visible = c.x > -R && c.x < ancho + R && c.y > -R && c.y < alto + R;

      if (visible) {
        // Velo oscuro azulado con borde difuminado (gradiente radial).
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, R);
        g.addColorStop(0, `rgba(10, 30, 70, ${z.perfil.velo})`);
        g.addColorStop(0.6, `rgba(10, 30, 70, ${z.perfil.velo * 0.7})`);
        g.addColorStop(1, 'rgba(10, 30, 70, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(c.x, c.y, R, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = 0; i < z.gotas.length; i++) {
        const gota = z.gotas[i];
        const h = Math.max(0.2, Math.sqrt(1 - gota.x * gota.x)); // semialtura de la cuerda
        gota.p += (gota.velocidad * dt) / (2 * h * R);
        if (gota.p >= 1) {
          z.gotas[i] = this.nuevaGota(z.perfil, false);
          continue;
        }
        if (!visible) continue;

        const y = (-h + 2 * h * gota.p) * R;
        const x = gota.x * R + VIENTO * y;
        const r = Math.hypot(x, y) / R;
        if (r >= 1) continue;
        const t = Math.min(1, Math.max(0, (r - 0.55) / 0.45));
        const desvanecer = 1 - t * t * (3 - 2 * t); // difumina el borde
        ctx.strokeStyle = `rgba(174, 205, 255, ${(z.perfil.alfa * desvanecer).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(c.x + x, c.y + y);
        ctx.lineTo(c.x + x - VIENTO * gota.largo, c.y + y - gota.largo);
        ctx.stroke();
      }
    }
  }
}