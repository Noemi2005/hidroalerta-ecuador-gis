"""Carga del modelo de riesgo y clasificación de puntos."""
import joblib
import pandas as pd

from cantones import REGION_A_NUM, amenaza_por_region
from entrenar_modelo import CARACTERISTICAS, RUTA_MODELO, entrenar

_modelo = None


def obtener_modelo():
    """Carga el modelo; si el .pkl no existe o es ilegible, lo entrena."""
    global _modelo
    if _modelo is None:
        try:
            _modelo = joblib.load(RUTA_MODELO)
        except Exception:
            _modelo = entrenar()
    return _modelo


def clasificar_puntos(puntos: list[dict]) -> list[dict]:
    """Agrega `riesgo_ml` y `amenaza` a cada punto (modifica la lista recibida)."""
    if not puntos:
        return puntos
    filas = [{
        "region": REGION_A_NUM.get(p["region"], 0),
        "lluvia_mm": p["lluvia_mm"],
        "prob_lluvia": p["prob_lluvia"],
        "caudal_rio_m3s": p["caudal_rio_m3s"],
        "lluvia_48h": sum(p["pronostico_48h"]),
    } for p in puntos]
    predicciones = obtener_modelo().predict(pd.DataFrame(filas, columns=CARACTERISTICAS))
    for punto, riesgo in zip(puntos, predicciones):
        punto["riesgo_ml"] = str(riesgo)
        punto["amenaza"] = amenaza_por_region(punto["region"])
    return puntos
