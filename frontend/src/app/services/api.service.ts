import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DatosAlerta, NuevoReporte, Reporte, RespuestaClima } from '../models';

/** Cliente de los endpoints definidos en .kiro/steering/api-contract.md. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBase}/api/ecuador`;

  clima(): Observable<RespuestaClima> {
    return this.http.get<RespuestaClima>(`${this.base}/clima`);
  }

  simularTormenta(): Observable<RespuestaClima> {
    return this.http.get<RespuestaClima>(`${this.base}/simular-tormenta`);
  }

  reportes(): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(`${this.base}/reportes`);
  }

  reportesCercanos(lat: number, lng: number, radioKm: number): Observable<Reporte[]> {
    return this.http.get<Reporte[]>(`${this.base}/reportes/cercanos`, {
      params: { lat, lng, radio_km: radioKm },
    });
  }

  crearReporte(reporte: NuevoReporte): Observable<Reporte> {
    return this.http.post<Reporte>(`${this.base}/reportes`, reporte);
  }

  alertaIa(datos: DatosAlerta): Observable<{ boletin: string }> {
    return this.http.post<{ boletin: string }>(`${this.base}/alerta-ia`, datos);
  }
}
