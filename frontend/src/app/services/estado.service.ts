import { Injectable, computed, inject, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AvisoService } from './aviso.service';
import {
  Modo,
  NuevoReporte,
  ORDEN_RIESGO,
  PuntoClima,
  Reporte,
  RespuestaClima,
  normalizar,
} from '../models';
import { calcularKpis, proyectar } from '../logica-controles';

export type Pestana = 'cantones' | 'reportes' | 'alertas';
export type ClaveFiltro = 'region' | 'riesgo' | 'amenaza';
export interface Boletin {
  cargando: boolean;
  texto?: string;
  error?: boolean;
}
export interface Seleccion {
  tipo: 'punto' | 'reporte';
  id: string;
  tick: number;
}
export interface Cercanos {
  lat: number;
  lng: number;
  radioKm: number;
  items: Reporte[];
}

export const RADIO_CERCANOS_KM = 15;

/** Estado único de la aplicación con signals. Los componentes solo leen y llaman métodos. */
@Injectable({ providedIn: 'root' })
export class EstadoService {
  private readonly api = inject(ApiService);
  private readonly aviso = inject(AvisoService);

  // Clima
  readonly puntos = signal<PuntoClima[]>([]);
  readonly modo = signal<Modo>('REAL');
  readonly resumen = signal<RespuestaClima['resumen'] | null>(null);
  readonly cargandoClima = signal(false);
  readonly errorClima = signal(false);
  readonly ultimaActualizacion = signal<Date | null>(null);

  // Reportes
  readonly reportes = signal<Reporte[]>([]);
  readonly cargandoReportes = signal(false);
  readonly errorReportes = signal(false);
  readonly mostrarReportes = signal(true);
  readonly mostrarLluvia = signal(true);
  readonly cercanos = signal<Cercanos | null>(null);
  readonly cargandoCercanos = signal(false);

  // Interfaz
  readonly busqueda = signal('');
  readonly pestana = signal<Pestana>('cantones');
  readonly panelAbierto = signal(false);
  readonly seleccion = signal<Seleccion | null>(null);
  readonly baseSatelital = signal(false);
  readonly coordenadas = signal<{ lat: number; lng: number } | null>(null);
  readonly zoom = signal(7);
  readonly boletines = signal<Record<string, Boletin>>({});

  // Modal de reporte
  readonly modalAbierto = signal(false);
  readonly eligiendoUbicacion = signal(false);
  readonly ubicacionReporte = signal<{ lat: number; lng: number } | null>(null);
  readonly enviandoReporte = signal(false);

  // Filtros (vacío = todas las opciones)
  readonly filtros = signal<Record<ClaveFiltro, Set<string>>>({
    region: new Set(),
    riesgo: new Set(),
    amenaza: new Set(),
  });

  readonly puntosFiltrados = computed(() => {
    const f = this.filtros();
    const q = normalizar(this.busqueda());
    return this.puntos()
      .filter((p) => !f.region.size || f.region.has(p.region))
      .filter((p) => !f.riesgo.size || f.riesgo.has(p.riesgo_ml))
      .filter((p) => !f.amenaza.size || f.amenaza.has(p.amenaza))
      .filter((p) => !q || normalizar(p.nombre).includes(q) || normalizar(p.provincia).includes(q))
      .sort((a, b) => ORDEN_RIESGO[a.riesgo_ml] - ORDEN_RIESGO[b.riesgo_ml] || b.lluvia_mm - a.lluvia_mm);
  });

  readonly horizonteH = signal(0);
  readonly mostrarMarcadores = signal(true);
  readonly kpis = computed(() => calcularKpis(this.puntos()));
  readonly puntosProyectados = computed(() => proyectar(this.puntosFiltrados(), this.horizonteH()));

  /** Reportes visibles en la pestaña: los cercanos si hay búsqueda GPS, si no todos. */
  readonly reportesLista = computed(() => {
    const base = this.cercanos()?.items ?? this.reportes();
    const q = normalizar(this.busqueda());
    return q
      ? base.filter((r) => normalizar(r.tipo + ' ' + r.ciudad + ' ' + r.descripcion).includes(q))
      : base;
  });

  /** Opciones de un filtro con su contador, calculadas sobre todos los puntos. */
  opciones(clave: ClaveFiltro): { valor: string; cuenta: number }[] {
    const campo = clave === 'riesgo' ? 'riesgo_ml' : clave;
    const mapa = new Map<string, number>();
    for (const p of this.puntos()) mapa.set(p[campo], (mapa.get(p[campo]) ?? 0) + 1);
    const orden = ['ALTO', 'MEDIO', 'BAJO'];
    return [...mapa]
      .map(([valor, cuenta]) => ({ valor, cuenta }))
      .sort((a, b) =>
        clave === 'riesgo' ? orden.indexOf(a.valor) - orden.indexOf(b.valor) : a.valor.localeCompare(b.valor),
      );
  }

  alternarFiltro(clave: ClaveFiltro, valor: string): void {
    this.filtros.update((f) => {
      const s = new Set(f[clave]);
      if (s.has(valor)) s.delete(valor);
      else s.add(valor);
      return { ...f, [clave]: s };
    });
  }

  limpiarFiltro(clave: ClaveFiltro): void {
    this.filtros.update((f) => ({ ...f, [clave]: new Set<string>() }));
  }

  /** Reemplaza el filtro por un solo valor, o lo vacía si valor es null. */
  fijarFiltroUnico(clave: 'region' | 'riesgo', valor: string | null): void {
    this.filtros.update((f) => ({ ...f, [clave]: valor === null ? new Set<string>() : new Set([valor]) }));
  }

  /** Devuelve el valor solo si el filtro tiene exactamente un elemento. */
  valorFiltroUnico(clave: 'region' | 'riesgo'): string | null {
    const s = this.filtros()[clave];
    return s.size === 1 ? [...s][0] : null;
  }

  // ---- Clima ----
  cargarClima(simular = false): void {
    this.cargandoClima.set(true);
    this.errorClima.set(false);
    (simular ? this.api.simularTormenta() : this.api.clima()).subscribe({
      next: (r) => {
        this.puntos.set(r.puntos ?? []);
        this.modo.set(r.modo);
        this.resumen.set(r.resumen);
        this.ultimaActualizacion.set(new Date());
        this.cargandoClima.set(false);
        if (r.modo === 'SIMULACION') this.aviso.ok('Simulación de tormenta activa.');
      },
      error: () => {
        this.cargandoClima.set(false);
        this.errorClima.set(true);
        this.aviso.error('No se pudo cargar el clima. Intenta de nuevo.');
      },
    });
  }

  alternarSimulacion(): void {
    this.cargarClima(this.modo() === 'REAL');
  }

  // ---- Reportes ----
  cargarReportes(): void {
    this.cargandoReportes.set(true);
    this.errorReportes.set(false);
    this.api.reportes().subscribe({
      next: (r) => {
        this.reportes.set(r);
        this.cargandoReportes.set(false);
      },
      error: () => {
        this.cargandoReportes.set(false);
        this.errorReportes.set(true);
        this.aviso.error('No se pudieron cargar los reportes ciudadanos.');
      },
    });
  }

  /** Obtiene la posición del dispositivo. Rechaza con un mensaje en español. */
  obtenerGps(): Promise<{ lat: number; lng: number }> {
    return new Promise((resolver, rechazar) => {
      if (!('geolocation' in navigator)) {
        rechazar(new Error('Tu dispositivo no permite geolocalización.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (p) => resolver({ lat: p.coords.latitude, lng: p.coords.longitude }),
        (e) =>
          rechazar(
            new Error(
              e.code === e.PERMISSION_DENIED
                ? 'Permiso de ubicación denegado. Actívalo en tu navegador.'
                : 'No se pudo obtener tu ubicación.',
            ),
          ),
        { enableHighAccuracy: true, timeout: 10000 },
      );
    });
  }

  async buscarCercanos(): Promise<void> {
    this.cargandoCercanos.set(true);
    try {
      const { lat, lng } = await this.obtenerGps();
      this.api.reportesCercanos(lat, lng, RADIO_CERCANOS_KM).subscribe({
        next: (items) => {
          this.cercanos.set({ lat, lng, radioKm: RADIO_CERCANOS_KM, items });
          this.cargandoCercanos.set(false);
          this.pestana.set('reportes');
          this.aviso.ok(
            items.length
              ? `${items.length} incidente(s) a menos de ${RADIO_CERCANOS_KM} km.`
              : `Sin incidentes a menos de ${RADIO_CERCANOS_KM} km.`,
          );
        },
        error: () => {
          this.cargandoCercanos.set(false);
          this.aviso.error('No se pudieron consultar los reportes cercanos.');
        },
      });
    } catch (e) {
      this.cargandoCercanos.set(false);
      this.aviso.error((e as Error).message);
    }
  }

  limpiarCercanos(): void {
    this.cercanos.set(null);
  }

  // ---- Selección ----
  seleccionar(tipo: 'punto' | 'reporte', id: string): void {
    this.seleccion.set({ tipo, id, tick: Date.now() });
    this.panelAbierto.set(false);
  }

  // ---- Alertas IA ----
  generarBoletin(p: PuntoClima): void {
    this.boletines.update((b) => ({ ...b, [p.id]: { cargando: true } }));
    this.api
      .alertaIa({
        ciudad: p.nombre,
        lluvia_mm: p.lluvia_mm,
        caudal_rio_m3s: p.caudal_rio_m3s,
        riesgo_ml: p.riesgo_ml,
        amenaza: p.amenaza,
      })
      .subscribe({
        next: (r) => this.boletines.update((b) => ({ ...b, [p.id]: { cargando: false, texto: r.boletin } })),
        error: () => {
          this.boletines.update((b) => ({ ...b, [p.id]: { cargando: false, error: true } }));
          this.aviso.error('No se pudo generar el boletín de IA.');
        },
      });
  }

  // ---- Modal de reporte ----
  abrirModalReporte(): void {
    this.modalAbierto.set(true);
    this.eligiendoUbicacion.set(false);
  }

  cerrarModalReporte(): void {
    this.modalAbierto.set(false);
    this.eligiendoUbicacion.set(false);
  }

  /** Cierra el modal y espera un clic en el mapa para fijar la ubicación. */
  elegirEnMapa(): void {
    this.modalAbierto.set(false);
    this.eligiendoUbicacion.set(true);
    this.aviso.ok('Toca el mapa para fijar la ubicación del reporte.');
  }

  fijarUbicacion(lat: number, lng: number): void {
    this.ubicacionReporte.set({ lat, lng });
    this.eligiendoUbicacion.set(false);
    this.modalAbierto.set(true);
  }

  enviarReporte(reporte: NuevoReporte, alExito?: () => void): void {
    this.enviandoReporte.set(true);
    this.api.crearReporte(reporte).subscribe({
      next: () => {
        this.enviandoReporte.set(false);
        this.modalAbierto.set(false);
        this.ubicacionReporte.set(null);
        alExito?.();
        this.cargarReportes();
        this.aviso.ok('Reporte enviado. ¡Gracias por avisar!');
      },
      error: () => {
        this.enviandoReporte.set(false);
        this.aviso.error('No se pudo guardar el reporte. Tus datos se conservaron.');
      },
    });
  }
}
