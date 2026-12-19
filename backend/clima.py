"""Datos de clima: Open-Meteo (Weather + Flood) con respaldo y simulación de tormenta."""
import copy
import random
import time
from datetime import datetime

from cantones import CANTONES, CAUDAL_BASE, CIUDADES_TORMENTA
from http_cliente import crear_cliente
from modelo import clasificar_puntos

URL_CLIMA = "https://api.open-meteo.com/v1/forecast"
URL_CAUDAL = "https://flood-api.open-meteo.com/v1/flood"
TTL_CACHE = 300  # segundos
_cache = {"t": 0.0, "puntos": None, "fuente": None}


def _como_lista(datos) -> list:
    """Open-Meteo devuelve un dict si hay 1 ubicación y una lista si hay varias."""
    return datos if isinstance(datos, list) else [datos]


async def _descargar() -> tuple[list, list | None]:
    """Consulta en lote los 28 cantones. Falla si el clima no responde; el caudal es opcional."""
    lats = ",".join(str(c["lat"]) for c in CANTONES)
    lngs = ",".join(str(c["lng"]) for c in CANTONES)
    async with crear_cliente(20) as cliente:
        r = await cliente.get(URL_CLIMA, params={
            "latitude": lats, "longitude": lngs,
            "current": "precipitation,temperature_2m",
            "hourly": "precipitation,precipitation_probability",
            "forecast_hours": 48, "timezone": "auto"})
        r.raise_for_status()
        clima = _como_lista(r.json())
        try:
            rc = await cliente.get(URL_CAUDAL, params={
                "latitude": lats, "longitude": lngs,
                "daily": "river_discharge", "forecast_days": 2})
            rc.raise_for_status()
            caudal = _como_lista(rc.json())
        except Exception:
            caudal = None
    if len(clima) != len(CANTONES):
        raise ValueError("Open-Meteo devolvió una cantidad inesperada de ubicaciones")
    return clima, caudal


def _numero(valor, defecto=0.0) -> float:
    return float(valor) if isinstance(valor, (int, float)) else defecto


def _punto_desde_api(canton: dict, clima: dict, caudal: dict | None) -> dict:
    horario = clima.get("hourly", {})
    lluvia_h = [_numero(v) for v in (horario.get("precipitation") or [])][:48]
    lluvia_h += [0.0] * (48 - len(lluvia_h))
    probs = [_numero(v) for v in (horario.get("precipitation_probability") or [])][:3]
    actual = clima.get("current", {})
    q = None
    if caudal:
        valores = (caudal.get("daily", {}) or {}).get("river_discharge") or []
        q = valores[0] if valores and isinstance(valores[0], (int, float)) else None
    if q is None:
        q = CAUDAL_BASE[canton["region"]]
    return {**canton,
            "lluvia_mm": round(_numero(actual.get("precipitation")), 2),
            "prob_lluvia": round(max(probs) if probs else 0.0),
            "temp": round(_numero(actual.get("temperature_2m"), 20.0), 1),
            "caudal_rio_m3s": round(float(q), 1),
            "pronostico_48h": [round(v, 2) for v in lluvia_h]}


def _puntos_respaldo() -> list[dict]:
    """Datos calibrados y plausibles cuando Open-Meteo no está disponible."""
    puntos = []
    for canton in CANTONES:
        rng = random.Random(f"{canton['id']}-{datetime.now():%Y%m%d%H}")
        region = canton["region"]
        llueve = rng.random() < (0.45 if region in ("Costa", "Amazonía") else 0.3)
        lluvia = round(rng.uniform(0.5, 9.0), 2) if llueve else 0.0
        pronostico = [round(lluvia * rng.uniform(0.0, 0.8), 2) if rng.random() < 0.35 else 0.0 for _ in range(48)]
        temp = {"Costa": 27.0, "Sierra": 14.0, "Amazonía": 25.0, "Insular": 25.0}[region]
        puntos.append({**canton,
                       "lluvia_mm": lluvia,
                       "prob_lluvia": round(min(100, 25 + lluvia * 6 + rng.uniform(0, 15))),
                       "temp": round(temp + rng.uniform(-2, 2), 1),
                       "caudal_rio_m3s": round(CAUDAL_BASE[region] * rng.uniform(0.7, 1.4), 1),
                       "pronostico_48h": pronostico})
    return puntos


async def obtener_puntos_base() -> tuple[list[dict], str]:
    """Devuelve (puntos sin clasificar, fuente). Usa caché de 5 minutos."""
    if _cache["puntos"] and time.time() - _cache["t"] < TTL_CACHE:
        return copy.deepcopy(_cache["puntos"]), _cache["fuente"]
    try:
        clima, caudal = await _descargar()
        puntos = [_punto_desde_api(c, clima[i], caudal[i] if caudal and i < len(caudal) else None)
                  for i, c in enumerate(CANTONES)]
        fuente = "open-meteo"
    except Exception:
        puntos, fuente = _puntos_respaldo(), "respaldo"
    _cache.update(t=time.time(), puntos=copy.deepcopy(puntos), fuente=fuente)
    return puntos, fuente


def inyectar_tormenta(puntos: list[dict]) -> list[dict]:
    """Lluvia >55 mm/h y crecida de río en las ciudades de la simulación."""
    rng = random.Random(7)
    for p in puntos:
        if p["id"] in CIUDADES_TORMENTA:
            p["lluvia_mm"] = round(rng.uniform(56, 85), 1)
            p["prob_lluvia"] = 98
            p["caudal_rio_m3s"] = round(max(p["caudal_rio_m3s"], CAUDAL_BASE[p["region"]]) * rng.uniform(2.5, 4.0), 1)
            p["pronostico_48h"] = [round(p["lluvia_mm"] * rng.uniform(0.6, 1.0), 1) for _ in range(48)]
    return puntos


def armar_respuesta(modo: str, puntos: list[dict], fuente: str) -> dict:
    clasificar_puntos(puntos)
    mas_lluviosa = max(puntos, key=lambda p: p["lluvia_mm"])
    return {
        "modo": modo,
        "fuente": fuente,
        "resumen": {
            "ciudad_mas_lluviosa": mas_lluviosa["nombre"],
            "max_mm": mas_lluviosa["lluvia_mm"],
            "alertas_altas": sum(1 for p in puntos if p["riesgo_ml"] == "ALTO"),
        },
        "puntos": puntos,
    }

