import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { IonApp } from '@ionic/angular';
import { FiltroDesplegable } from './components/filtro-desplegable';
import { MapaGeovisor } from './components/mapa-geovisor';
import { ModalReporte } from './components/modal-reporte';
import { PanelLateral } from './components/panel-lateral';
import { EstadoService } from './services/estado.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, DatePipe, FiltroDesplegable, MapaGeovisor, ModalReporte, PanelLateral],
  template: `
    <ion-app class="app">
      <header class="topbar">
        <button
          class="icono-btn solo-movil"
          type="button"
          aria-label="Abrir panel de cantones"
          (click)="estado.panelAbierto.set(true)"
        >
          <i class="bi bi-list"></i>
        </button>

        <div class="marca flex items-center gap-2.5">
          <span class="logo" role="img" aria-label="Logo de HidroAlerta Ecuador" (contextmenu)="$event.preventDefault()" (dragstart)="$event.preventDefault()"></span>
          <span class="marca-texto">
            <b>HidroAlerta Ecuador</b>
            <small>Alerta temprana GIS</small>
          </span>
        </div>

        <nav class="filtros" aria-label="Filtros del mapa">
          <app-filtro-desplegable clave="region" etiqueta="Región" />
          <app-filtro-desplegable clave="riesgo" etiqueta="Nivel de riesgo" />
          <app-filtro-desplegable clave="amenaza" etiqueta="Amenaza" />
        </nav>

        <div class="acciones flex items-center gap-2">
          <button
            class="btn btn-tormenta"
            type="button"
            [class.btn-primary]="estado.modo() === 'REAL'"
            [disabled]="estado.cargandoClima()"
            (click)="estado.alternarSimulacion()"
          >
            <i class="bi" [class.bi-cloud-lightning-rain]="estado.modo() === 'REAL'" [class.bi-broadcast]="estado.modo() === 'SIMULACION'"></i>
            <span class="texto-btn">{{ estado.modo() === 'REAL' ? 'Simular tormenta' : 'Datos reales' }}</span>
          </button>
          <button class="icono-btn" type="button" title="Nuevo reporte ciudadano" aria-label="Nuevo reporte ciudadano" (click)="estado.abrirModalReporte()">
            <i class="bi bi-plus-circle"></i>
          </button>
          <button
            class="icono-btn"
            type="button"
            title="Alertas cerca de mí (GPS)"
            aria-label="Alertas cerca de mí (GPS)"
            [disabled]="estado.cargandoCercanos()"
            (click)="estado.buscarCercanos()"
          >
            <i class="bi bi-geo-alt"></i>
          </button>
          <button
            class="icono-btn"
            type="button"
            title="Actualizar datos"
            aria-label="Actualizar datos"
            (click)="recargar()"
          >
            <i class="bi bi-arrow-repeat" [class.girar]="estado.cargandoClima()"></i>
          </button>
        </div>
      </header>

      <div class="cuerpo">
        @if (estado.panelAbierto()) {
          <div class="fondo-cajon" (click)="estado.panelAbierto.set(false)"></div>
        }
        <aside class="panel" [class.abierto]="estado.panelAbierto()" aria-label="Panel de cantones">
          <button class="icono-btn cerrar-panel solo-movil" type="button" aria-label="Cerrar panel" (click)="estado.panelAbierto.set(false)">
            <i class="bi bi-x-lg"></i>
          </button>
          <app-panel-lateral />
        </aside>

        <main class="mapa-area">
          <app-mapa-geovisor />
          @if (estado.modo() === 'SIMULACION') {
            <div class="insignia-sim" role="status"><i class="bi bi-exclamation-triangle-fill"></i> MODO SIMULACIÓN</div>
          }
          @if (estado.cargandoClima()) {
            <div class="cargando-mapa"><i class="bi bi-arrow-repeat girar"></i> Cargando datos…</div>
          }
        </main>
      </div>

      <footer class="statusbar">
        <span class="mono">
          @if (estado.coordenadas(); as c) {
            Lat {{ c.lat.toFixed(4) }} · Lng {{ c.lng.toFixed(4) }}
          } @else {
            Lat — · Lng —
          }
        </span>
        <span>Zoom {{ estado.zoom() }}</span>
        <span class="modo" [class.sim]="estado.modo() === 'SIMULACION'">
          {{ estado.modo() === 'REAL' ? 'REAL' : 'SIMULACIÓN' }}
        </span>
        <span class="resto">
          @if (estado.ultimaActualizacion(); as u) {
            Actualizado {{ u | date: 'HH:mm:ss' }}
          } @else {
            Sin actualizar
          }
        </span>
      </footer>

      <app-modal-reporte />
    </ion-app>
  `,
})
export class App implements OnInit {
  readonly estado = inject(EstadoService);

  ngOnInit(): void {
    this.estado.cargarClima();
    this.estado.cargarReportes();
  }

  recargar(): void {
    this.estado.cargarClima(this.estado.modo() === 'SIMULACION');
    this.estado.cargarReportes();
  }
}
