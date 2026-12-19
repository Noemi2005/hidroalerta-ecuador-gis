// Lógica pura de los controles interactivos del geovisor. Sin dependencias de Angular.
import { PuntoClima, Riesgo, normalizar } from './models';

export const HORIZONTES = [
  { horas: 0, etiqueta: 'Ahora' },
  { horas: 3, etiqueta: '+3h' },
  { horas: 6, etiqueta: '+6h' },
  { horas: 12, etiqueta: '+12h' },
  { horas: 24, etiqueta: '+24h' },
  { horas: 48, etiqueta: '+48h' },
] as const;

export const REGIONES_UI = [
  { etiqueta: 'Todas', valor: null },
  { etiqueta: 'Costa', valor: 'Costa' },
  { etiqueta: 'Sierra', valor: 'Sierra' },
  { etiqueta: 'Amazonía', valor: 'Amazonía' },
  { etiqueta: 'Galápagos', valor: 'Insular' },
] as const;

export interface Kpis {
  cantonMasLluvioso: string | null;
  alertasRojas: number;
  precipMax: number | null;
}

export type Horizonte = (typeof HORIZONTES)[number];

/** 'Insular' (valor de la API) se muestra como 'Galápagos'. Otros valores no cambian. */
export function etiquetaRegion(valor: string): string {
  return valor === 'Insular' ? 'Galápagos' : valor;
}

export function calcularKpis(puntos: PuntoClima[]): Kpis {
  if (puntos.length === 0) return { cantonMasLluvioso: null, alertasRojas: 0, precipMax: null };
  let max = puntos[0];
  let alertas = 0;
  for (const p of puntos) {
    if (p.lluvia_mm > max.lluvia_mm) max = p;
    if (p.riesgo_ml === 'ALTO') alertas++;
  }
  return { cantonMasLluvioso: max.nombre, alertasRojas: alertas, precipMax: max.lluvia_mm };
}

export function sugerencias(puntos: PuntoClima[], consulta: string, max = 8): PuntoClima[] {
  const q = normalizar(consulta);
  if (!q) return [];
  const porNombre = (p: PuntoClima) => normalizar(p.nombre).includes(q);
  return puntos
    .filter((p) => porNombre(p) || normalizar(p.provincia).includes(q))
    .sort((a, b) => Number(porNombre(b)) - Number(porNombre(a)) || b.lluvia_mm - a.lluvia_mm)
    .slice(0, max);
}

export function filtrarPuntos(puntos: PuntoClima[], region: string | null, riesgo: Riesgo | null): PuntoClima[] {
  return puntos.filter(
    (p) => (region === null || p.region === region) && (riesgo === null || p.riesgo_ml === riesgo),
  );
}

export function lluviaProyectada(p: PuntoClima, horas: number): number {
  const serie = p.pronostico_48h;
  if (horas <= 0 || !serie || serie.length === 0) return p.lluvia_mm;
  return serie[Math.min(horas, serie.length - 1)];
}

export function proyectar(puntos: PuntoClima[], horas: number): PuntoClima[] {
  return puntos.map((p) => ({ ...p, lluvia_mm: lluviaProyectada(p, horas) }));
}

export function maxProyectado(puntos: PuntoClima[], horas: number): number {
  if (puntos.length === 0) return 0;
  return Math.max(...puntos.map((p) => lluviaProyectada(p, horas)));
}
