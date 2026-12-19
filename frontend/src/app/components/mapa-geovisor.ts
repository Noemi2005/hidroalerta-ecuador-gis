import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  CategoryScale,
  Chart,
  Filler,
  LineController,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from 'chart.js';
import * as L from 'leaflet';
import { COLOR_RIESGO, PuntoClima, Reporte, colorCategoria } from '../models';
import { EstadoService } from '../services/estado.service';
import { CapaLluvia } from './capa-lluvia';
import { RadarService } from '../services/radar.service';

Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Filler, Tooltip);

const CENTRO_ECUADOR: L.LatLngExpression = [-1.8312, -78.1834];
const ZOOM_INICIAL = 7;
const URL_OSCURO = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const URL_SATELITE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** Crea un elemento DOM con texto plano. Evita XSS: nunca se usa innerHTML con datos de la API. */
function el(tag: string, clase = '', texto = ''): HTMLElement {
  const e = document.createElement(tag);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

function fila(icono: string, etiqueta: string, valor: string): HTMLElement {
  const f = el('div', 'pop-fila');
  const i = el('i', `bi ${icono}`);
  i.setAttribute('aria-hidden', 'true');
  f.append(i, el('span', 'pop-etiqueta', etiqueta), el('b', 'pop-valor mono', valor));
  return f;
}

@Component({
  selector: 'app-mapa-geovisor',
  standalone: true,
  template: `
    <div #contenedor class="mapa-el" [class.eligiendo]="estado.eligiendoUbicacion()"></div>

    @if (estado.eligiendoUbicacion()) {
      <div class="banner-eleccion">
        <i class="bi bi-crosshair" aria-hidden="true"></i>
        Toca el mapa para fijar la ubicación del reporte
        <button class="btn btn-sm" type="button" (click)="estado.abrirModalReporte()">Cancelar</button>
      </div>
    }

    <div class="controles-flotantes">
      <button class="ctl" type="button" title="Acercar" aria-label="Acercar" (click)="acercar()">
        <i class="bi bi-plus-lg"></i>
      </button>
      <button class="ctl" type="button" title="Alejar" aria-label="Alejar" (click)="alejar()">
        <i class="bi bi-dash-lg"></i>
      </button>
      <button
        class="ctl"
        type="button"
        [title]="estado.baseSatelital() ? 'Cambiar a mapa oscuro' : 'Cambiar a satélite'"
        [attr.aria-label]="estado.baseSatelital() ? 'Cambiar a mapa oscuro' : 'Cambiar a satélite'"
        (click)="estado.baseSatelital.set(!estado.baseSatelital())"
      >
        <i class="bi" [class.bi-moon-stars]="estado.baseSatelital()" [class.bi-globe-americas]="!estado.baseSatelital()"></i>
      </button>
      <button
        class="ctl"
        type="button"
        [class.activo]="radar.activo()"
        title="Radar de lluvia"
        aria-label="Radar de lluvia"
        [disabled]="radar.cargando()"
        (click)="radar.alternar()"
      >
        @if (radar.cargando()) {
          <i class="bi bi-arrow-repeat girar"></i>
        } @else {
          <i class="bi bi-cloud-rain-heavy"></i>
        }
      </button>
      <button
        class="ctl"
        type="button"
        [class.activo]="estado.mostrarLluvia()"
        [attr.aria-pressed]="estado.mostrarLluvia()"
        title="Lluvia en el mapa"
        aria-label="Lluvia en el mapa"
        (click)="estado.mostrarLluvia.set(!estado.mostrarLluvia())"
      >
        <i class="bi bi-cloud-drizzle"></i>
      </button>
      <button
        class="ctl"
        type="button"
        [class.activo]="estado.mostrarReportes()"
        title="Mostrar u ocultar reportes ciudadanos"
        aria-label="Mostrar u ocultar reportes ciudadanos"
        (click)="estado.mostrarReportes.set(!estado.mostrarReportes())"
      >
        <i class="bi bi-geo-alt-fill"></i>
      </button>
    </div>

    <div class="leyenda" aria-label="Leyenda de riesgo">
      <div class="seccion-titulo">Riesgo ML</div>
      <div class="leyenda-item"><span class="punto" style="background:#10b981"></span>BAJO</div>
      <div class="leyenda-item"><span class="punto" style="background:#f59e0b"></span>MEDIO</div>
      <div class="leyenda-item"><span class="punto" style="background:#ef4444"></span>ALTO</div>
      <div class="leyenda-item"><i class="bi bi-geo-alt-fill" style="color:#B380FF"></i>Reporte ciudadano</div>
    </div>

    @if (radar.activo()) {
      <div class="radar-barra">
        <button
          class="ctl"
          type="button"
          [attr.aria-label]="radar.reproduciendo() ? 'Pausar radar' : 'Reproducir radar'"
          [title]="radar.reproduciendo() ? 'Pausa' : 'Play'"
          (click)="radar.alternarReproduccion()"
        >
          <i class="bi" [class.bi-pause-fill]="radar.reproduciendo()" [class.bi-play-fill]="!radar.reproduciendo()"></i>
        </button>
        <input
          type="range"
          class="radar-rango"
          aria-label="Barra de tiempo del radar"
          min="0"
          [max]="radar.fotogramas().length - 1"
          [value]="radar.indice()"
          (input)="radar.pausar(); radar.irA(+$any($event.target).value)"
        />
        <span class="mono radar-hora">{{ radar.horaActual() }}</span>
      </div>
    }
  `,
})
export class MapaGeovisor implements AfterViewInit, OnDestroy {
  readonly estado = inject(EstadoService);
  readonly radar = inject(RadarService);

  private readonly contenedor = viewChild.required<ElementRef<HTMLElement>>('contenedor');
  private readonly listo = signal(false);

  private mapa!: L.Map;
  private baseOscura = L.tileLayer(URL_OSCURO, {
    maxZoom: 19,
    className: 'base-osm-oscura',
    attribution: '&copy; Colaboradores de <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  });
  private baseSatelite = L.tileLayer(URL_SATELITE, { maxZoom: 19, attribution: 'Tiles &copy; Esri' });
  private capaPuntos = L.layerGroup();
  private capaReportes = L.layerGroup();
  private capaCercanos = L.layerGroup();
  private capaRadar?: L.TileLayer;
  private marcadorUbicacion?: L.Marker;
  private marcadoresPunto = new Map<string, L.Marker>();
  private marcadoresReporte = new Map<string, L.Marker>();
  private grafico?: Chart;
  private lluvia?: CapaLluvia;
  private observador?: ResizeObserver;
  private alCargarPagina?: () => void;

  constructor() {
    // Marcadores de riesgo según filtros y búsqueda.
    effect(() => {
      if (!this.listo()) return;
      const visible = this.estado.mostrarMarcadores();
      const puntos = this.estado.puntosFiltrados();
      if (!visible) {
        this.capaPuntos.clearLayers();
        this.marcadoresPunto.clear();
        this.mapa.removeLayer(this.capaPuntos);
        return;
      }
      if (!this.mapa.hasLayer(this.capaPuntos)) this.capaPuntos.addTo(this.mapa);
      this.dibujarPuntos(puntos);
    });
    // Capa de reportes ciudadanos.
    effect(() => {
      if (!this.listo()) return;
      const reportes = this.estado.reportes();
      const visible = this.estado.mostrarReportes();
      this.capaReportes.clearLayers();
      for (const r of reportes) this.marcadoresReporte.delete(r.id);
      if (!visible) {
        this.mapa.removeLayer(this.capaReportes);
        return;
      }
      for (const r of reportes) this.capaReportes.addLayer(this.crearPinReporte(r));
      this.capaReportes.addTo(this.mapa);
    });
    // Círculo de 15 km e incidentes cercanos.
    effect(() => {
      if (!this.listo()) return;
      const c = this.estado.cercanos();
      this.capaCercanos.clearLayers();
      if (!c) return;
      const centro = L.latLng(c.lat, c.lng);
      const circulo = L.circle(centro, {
        radius: c.radioKm * 1000,
        color: '#9046FF',
        weight: 2,
        fillColor: '#9046FF',
        fillOpacity: 0.12,
      });
      const yo = L.circleMarker(centro, {
        radius: 7,
        color: '#fff',
        weight: 2,
        fillColor: '#9046FF',
        fillOpacity: 1,
      }).bindTooltip('Tu ubicación');
      this.capaCercanos.addLayer(circulo).addLayer(yo);
      this.mapa.fitBounds(circulo.getBounds(), { padding: [30, 30] });
    });
    // Efecto de lluvia por cantón: se actualiza con cada refresco de /clima o de filtros.
    effect(() => {
      if (!this.listo()) return;
      this.lluvia?.actualizar(this.estado.puntosProyectados(), this.estado.modo());
    });
    // Interruptor "Lluvia en el mapa".
    effect(() => {
      if (!this.listo()) return;
      this.lluvia?.activar(this.estado.mostrarLluvia());
    });
    // Cambio de mapa base.
    effect(() => {
      if (!this.listo()) return;
      const sat = this.estado.baseSatelital();
      const [nueva, vieja] = sat ? [this.baseSatelite, this.baseOscura] : [this.baseOscura, this.baseSatelite];
      if (this.mapa.hasLayer(vieja)) this.mapa.removeLayer(vieja);
      if (!this.mapa.hasLayer(nueva)) nueva.addTo(this.mapa).bringToBack();
    });
    // Fotograma de radar.
    effect(() => {
      if (!this.listo()) return;
      const url = this.radar.urlTeselas();
      if (!url) {
        if (this.capaRadar) this.mapa.removeLayer(this.capaRadar);
        this.capaRadar = undefined;
        return;
      }
      if (!this.capaRadar) {
        this.capaRadar = L.tileLayer(url, { opacity: 0.7, maxNativeZoom: 7, maxZoom: 19, zIndex: 300 });
        this.capaRadar.addTo(this.mapa);
      } else {
        this.capaRadar.setUrl(url);
      }
    });
    // Vuelo a la selección de la lista.
    effect(() => {
      if (!this.listo()) return;
      const s = this.estado.seleccion();
      if (!s) return;
      if (s.tipo === 'punto') {
        const p = this.estado.puntos().find((x) => x.id === s.id);
        if (!p) return;
        this.mapa.flyTo([p.lat, p.lng], Math.max(this.mapa.getZoom(), 10), { duration: 1.2 });
        const m = this.marcadoresPunto.get(s.id);
        this.mapa.once('moveend', () => m?.openPopup());
      } else {
        const r = [...this.estado.reportes(), ...(this.estado.cercanos()?.items ?? [])].find((x) => x.id === s.id);
        if (!r) return;
        const [lng, lat] = r.ubicacion.coordinates;
        this.mapa.flyTo([lat, lng], Math.max(this.mapa.getZoom(), 12), { duration: 1.2 });
        const m = this.marcadoresReporte.get(s.id);
        this.mapa.once('moveend', () => m?.openPopup());
      }
    });
    // Marcador de la ubicación elegida para un nuevo reporte.
    effect(() => {
      if (!this.listo()) return;
      const u = this.estado.ubicacionReporte();
      this.marcadorUbicacion?.remove();
      this.marcadorUbicacion = undefined;
      if (!u) return;
      this.marcadorUbicacion = L.marker([u.lat, u.lng], {
        icon: L.divIcon({
          className: 'pin-reporte',
          html: '<i class="bi bi-pin-map-fill" style="color:#F4B400"></i>',
          iconSize: [28, 28],
          iconAnchor: [14, 26],
        }),
      }).addTo(this.mapa);
    });
  }

  ngAfterViewInit(): void {
    this.mapa = L.map(this.contenedor().nativeElement, {
      center: CENTRO_ECUADOR,
      zoom: ZOOM_INICIAL,
      zoomControl: false,
      attributionControl: true,
    });
    this.baseOscura.addTo(this.mapa);
    this.capaPuntos.addTo(this.mapa);
    this.capaCercanos.addTo(this.mapa);
    this.mapa.attributionControl.setPrefix(false);
    this.lluvia = new CapaLluvia(this.mapa);

    this.mapa.on('mousemove', (e: L.LeafletMouseEvent) =>
      this.estado.coordenadas.set({ lat: e.latlng.lat, lng: e.latlng.lng }),
    );
    this.mapa.on('zoomend', () => this.estado.zoom.set(this.mapa.getZoom()));
    this.mapa.on('click', (e: L.LeafletMouseEvent) => {
      if (this.estado.eligiendoUbicacion()) this.estado.fijarUbicacion(e.latlng.lat, e.latlng.lng);
    });
    this.mapa.on('popupclose', () => this.destruirGrafico());

    // Mantiene el mapa correcto al abrir/cerrar el panel o girar el dispositivo.
    // Si el contenedor aún no tenía tamaño al crear el mapa (estilos o fuentes cargando),
    // al recibir su tamaño real se recalcula y se reubica la vista inicial.
    let vistaFijada = false;
    this.observador = new ResizeObserver(() => {
      const caja = this.contenedor().nativeElement;
      if (!caja.clientWidth || !caja.clientHeight) return;
      this.mapa.invalidateSize({ animate: false });
      if (!vistaFijada) {
        vistaFijada = true;
        this.mapa.setView(CENTRO_ECUADOR, ZOOM_INICIAL, { animate: false });
      }
    });
    this.observador.observe(this.contenedor().nativeElement);
    // Red de seguridad: cuando termina de cargar toda la página (CSS, fuentes), se recalcula el tamaño.
    this.alCargarPagina = () => this.mapa.invalidateSize({ animate: false });
    if (document.readyState === 'complete') requestAnimationFrame(this.alCargarPagina);
    else window.addEventListener('load', this.alCargarPagina, { once: true });
    this.listo.set(true);
  }

  ngOnDestroy(): void {
    if (this.alCargarPagina) window.removeEventListener('load', this.alCargarPagina);
    this.observador?.disconnect();
    this.destruirGrafico();
    this.lluvia?.destruir();
    this.mapa?.remove();
  }

  acercar(): void {
    this.mapa.zoomIn();
  }

  alejar(): void {
    this.mapa.zoomOut();
  }

  // ---- Marcadores de riesgo ----
  private dibujarPuntos(puntos: PuntoClima[]): void {
    this.capaPuntos.clearLayers();
    this.marcadoresPunto.clear();
    for (const p of puntos) {
      const color = COLOR_RIESGO[p.riesgo_ml];
      const icono = L.divIcon({
        className: 'marcador-riesgo',
        html: `<span class="rm ${p.riesgo_ml === 'ALTO' ? 'rm-alto' : ''}" style="--c:${color}"></span>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      const m = L.marker([p.lat, p.lng], { icon: icono, title: `${p.nombre} · ${p.riesgo_ml}` });
      m.bindPopup(() => this.popupPunto(p), {
        minWidth: 268,
        maxWidth: 268,
        className: 'popup-ha',
        autoPanPadding: [20, 70],
      });
      m.on('popupopen', (e) => this.crearGrafico(e.popup.getElement(), p, color));
      this.capaPuntos.addLayer(m);
      this.marcadoresPunto.set(p.id, m);
    }
  }

  private popupPunto(p: PuntoClima): HTMLElement {
    const color = COLOR_RIESGO[p.riesgo_ml];
    const raiz = el('div', 'pop');
    const cab = el('div', 'pop-cab');
    cab.style.background = color;
    const titulo = el('div', 'pop-titulo', p.nombre);
    const sub = el('div', 'pop-sub', `${p.provincia} · Riesgo ${p.riesgo_ml}`);
    cab.append(titulo, sub);
    const cuerpo = el('div', 'pop-cuerpo');
    cuerpo.append(
      fila('bi-cloud-rain', 'Lluvia', `${p.lluvia_mm.toFixed(1)} mm/h`),
      fila('bi-water', 'Caudal del río', `${p.caudal_rio_m3s.toFixed(1)} m³/s`),
      fila('bi-exclamation-triangle', 'Amenaza', p.amenaza),
    );
    const t = el('div', 'seccion-titulo', 'Pronóstico 48 h (mm)');
    t.style.margin = '10px 0 4px';
    const caja = el('div', 'pop-grafico');
    caja.append(document.createElement('canvas'));
    cuerpo.append(t, caja);
    raiz.append(cab, cuerpo);
    return raiz;
  }

  private crearGrafico(popup: HTMLElement | undefined, p: PuntoClima, color: string): void {
    this.destruirGrafico();
    const canvas = popup?.querySelector('canvas');
    if (!canvas) return;
    const datos = p.pronostico_48h ?? [];
    this.grafico = new Chart(canvas, {
      type: 'line',
      data: {
        labels: datos.map((_, i) => `+${i}h`),
        datasets: [
          {
            data: datos,
            borderColor: color,
            backgroundColor: color + '33',
            fill: true,
            tension: 0.35,
            pointRadius: 0,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: '#9A92AB', font: { size: 9 }, maxTicksLimit: 5 }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { color: '#9A92AB', font: { size: 9 }, maxTicksLimit: 4 }, grid: { color: '#2C2438' } },
        },
      },
    });
  }

  private destruirGrafico(): void {
    this.grafico?.destroy();
    this.grafico = undefined;
  }

  // ---- Reportes ----
  private crearPinReporte(r: Reporte): L.Marker {
    const [lng, lat] = r.ubicacion.coordinates; // GeoJSON: [lng, lat]
    const color = colorCategoria(r.tipo);
    const m = L.marker([lat, lng], {
      icon: L.divIcon({
        className: 'pin-reporte',
        html: `<i class="bi bi-geo-alt-fill" style="color:${color}"></i>`,
        iconSize: [28, 28],
        iconAnchor: [14, 26],
      }),
      title: r.tipo,
    });
    m.bindPopup(() => this.popupReporte(r, color), { minWidth: 268, maxWidth: 268, className: 'popup-ha' });
    this.marcadoresReporte.set(r.id, m);
    return m;
  }

  private popupReporte(r: Reporte, color: string): HTMLElement {
    const raiz = el('div', 'pop');
    const cab = el('div', 'pop-cab');
    cab.style.background = color;
    cab.append(el('div', 'pop-titulo', r.tipo), el('div', 'pop-sub', `${r.ciudad} · Urgencia ${r.urgencia}`));
    const cuerpo = el('div', 'pop-cuerpo');
    cuerpo.append(el('p', 'pop-texto', r.descripcion));
    const fecha = new Date(r.fecha);
    cuerpo.append(
      fila('bi-clock', 'Fecha', isNaN(fecha.getTime()) ? '—' : fecha.toLocaleString('es-EC')),
      fila('bi-exclamation-circle', 'Urgencia', r.urgencia),
    );
    raiz.append(cab, cuerpo);
    return raiz;
  }
}
