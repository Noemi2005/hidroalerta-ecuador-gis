// Tipos del contrato de API (.kiro/steering/api-contract.md). No agregar campos inventados.
export type Riesgo = 'BAJO' | 'MEDIO' | 'ALTO';
export type Modo = 'REAL' | 'SIMULACION';

export interface PuntoClima {
  id: string;
  nombre: string;
  provincia: string;
  region: string;
  lat: number;
  lng: number;
  lluvia_mm: number;
  prob_lluvia: number;
  temp: number;
  caudal_rio_m3s: number;
  riesgo_ml: Riesgo;
  amenaza: string;
  pronostico_48h: number[];
}

export interface RespuestaClima {
  modo: Modo;
  resumen: { ciudad_mas_lluviosa: string; max_mm: number; alertas_altas: number };
  puntos: PuntoClima[];
}

export interface Reporte {
  id: string;
  tipo: string;
  descripcion: string;
  ciudad: string;
  urgencia: Riesgo;
  ubicacion: { type: 'Point'; coordinates: [number, number] }; // [lng, lat]
  fecha: string;
}

export interface NuevoReporte {
  tipo: string;
  descripcion: string;
  ciudad: string;
  urgencia: Riesgo;
  lat: number;
  lng: number;
}

export interface DatosAlerta {
  ciudad: string;
  lluvia_mm: number;
  caudal_rio_m3s: number;
  riesgo_ml: Riesgo;
  amenaza: string;
}

export const COLOR_RIESGO: Record<Riesgo, string> = {
  BAJO: '#10b981',
  MEDIO: '#f59e0b',
  ALTO: '#ef4444',
};

export const ORDEN_RIESGO: Record<Riesgo, number> = { ALTO: 0, MEDIO: 1, BAJO: 2 };

export const COLORES_CATEGORIA = ['#1565C0', '#C62828', '#2E7D32', '#EF6C00', '#6A1B9A', '#00838F', '#607D8B'];

export const TIPOS_REPORTE = [
  'Calle Inundada',
  'Deslizamiento',
  'Desbordamiento de Río',
  'Crecida de Río',
  'Quebrada Taponada',
  'Vía Bloqueada',
  'Otro',
];

/** Color estable de un tipo de reporte según la paleta de categorías. */
export function colorCategoria(tipo: string): string {
  let h = 0;
  for (const c of tipo) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORES_CATEGORIA[h % COLORES_CATEGORIA.length];
}

export function normalizar(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}
