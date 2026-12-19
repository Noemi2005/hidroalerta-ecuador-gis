"""Genera dataset_ecuador.csv (1500 registros) y entrena modelo_riesgo.pkl.

Uso:  python entrenar_modelo.py

El dataset es sintético pero calibrado con reglas hidrometeorológicas simples
(lluvia inmediata, lluvia acumulada 48 h, probabilidad y crecida relativa del
río). No hay un histórico etiquetado público, así que se declara como supuesto.
"""
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split

from cantones import CAUDAL_BASE, REGION_A_NUM

BASE = Path(__file__).parent
RUTA_CSV = BASE / "dataset_ecuador.csv"
RUTA_MODELO = BASE / "modelo_riesgo.pkl"

CARACTERISTICAS = ["region", "lluvia_mm", "prob_lluvia", "caudal_rio_m3s", "lluvia_48h"]
NUM_A_REGION = {v: k for k, v in REGION_A_NUM.items()}


def puntaje_riesgo(region: int, lluvia: float, prob: float, caudal: float, l48: float) -> float:
    """Puntaje de riesgo. Sierra y Amazonía pesan más la lluvia acumulada (suelo saturado)."""
    factor_suelo = 1.3 if region in (1, 2) else 1.0
    base = CAUDAL_BASE[NUM_A_REGION[region]]
    crecida = max(caudal / base - 1.0, 0.0)
    return 0.045 * lluvia + 0.010 * factor_suelo * l48 + 0.004 * prob + 0.25 * crecida


def etiqueta(puntaje: float) -> str:
    if puntaje >= 1.2:
        return "ALTO"
    if puntaje >= 0.6:
        return "MEDIO"
    return "BAJO"


def generar_dataset(n: int = 1500, semilla: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(semilla)
    filas = []
    for _ in range(n):
        region = int(rng.choice([0, 1, 2, 3], p=[0.40, 0.30, 0.25, 0.05]))
        tipo = rng.random()
        if tipo < 0.55:
            lluvia = rng.exponential(1.5)
        elif tipo < 0.85:
            lluvia = rng.uniform(4, 25)
        else:
            lluvia = rng.uniform(25, 90)
        prob = float(np.clip(25 + lluvia * 3 + rng.normal(0, 12), 0, 100))
        l48 = float(max(lluvia * rng.uniform(3, 25) + rng.normal(0, 3), 0))
        base = CAUDAL_BASE[NUM_A_REGION[region]]
        caudal = base * rng.lognormal(0, 0.35) * (1 + lluvia / 25)
        puntaje = puntaje_riesgo(region, lluvia, prob, caudal, l48) + rng.normal(0, 0.08)
        filas.append({
            "region": region,
            "lluvia_mm": round(float(lluvia), 2),
            "prob_lluvia": round(prob, 1),
            "caudal_rio_m3s": round(float(caudal), 2),
            "lluvia_48h": round(l48, 2),
            "riesgo": etiqueta(puntaje),
        })
    return pd.DataFrame(filas)


def entrenar() -> RandomForestClassifier:
    df = generar_dataset()
    df.to_csv(RUTA_CSV, index=False)
    X_ent, X_test, y_ent, y_test = train_test_split(
        df[CARACTERISTICAS], df["riesgo"], test_size=0.2, random_state=42, stratify=df["riesgo"])
    modelo = RandomForestClassifier(n_estimators=200, max_depth=12, random_state=42,
                                    class_weight="balanced")
    modelo.fit(X_ent, y_ent)
    precision = accuracy_score(y_test, modelo.predict(X_test))
    # Se reentrena con todo el dataset para el modelo final.
    modelo.fit(df[CARACTERISTICAS], df["riesgo"])
    joblib.dump(modelo, RUTA_MODELO)
    print(f"Dataset: {len(df)} registros -> {RUTA_CSV.name}")
    print(f"Distribución: {df['riesgo'].value_counts().to_dict()}")
    print(f"Precisión en prueba: {precision:.3f}")
    print(f"Modelo guardado en {RUTA_MODELO.name}")
    return modelo


if __name__ == "__main__":
    entrenar()
