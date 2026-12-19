import os
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
os.environ.pop("MONGODB_URI", None)
os.environ.pop("GEMINI_API_KEY", None)
os.environ.pop("GROQ_API_KEY", None)

from fastapi.testclient import TestClient  # noqa: E402

import clima  # noqa: E402
import main  # noqa: E402
from entrenar_modelo import generar_dataset  # noqa: E402

# main.py carga backend/.env; las pruebas deben ser independientes de él (sin red ni claves).
for _variable in ("MONGODB_URI", "GEMINI_API_KEY", "GROQ_API_KEY"):
    os.environ.pop(_variable, None)


@pytest.fixture(scope="module")
def cliente():
    async def sin_red():
        raise RuntimeError("sin red")
    clima._descargar = sin_red  # Pruebas offline: fuerza el respaldo.
    clima._cache["puntos"] = None
    with TestClient(main.app) as c:
        yield c


CAMPOS_PUNTO = {"id", "nombre", "provincia", "region", "lat", "lng", "lluvia_mm", "prob_lluvia",
                "temp", "caudal_rio_m3s", "riesgo_ml", "amenaza", "pronostico_48h"}


def test_clima_formato_y_28_puntos(cliente):
    d = cliente.get("/api/ecuador/clima").json()
    assert d["modo"] == "REAL"
    assert {"ciudad_mas_lluviosa", "max_mm", "alertas_altas"} <= set(d["resumen"])
    assert len(d["puntos"]) == 28
    assert {p["region"] for p in d["puntos"]} == {"Costa", "Sierra", "Amazonía", "Insular"}
    for p in d["puntos"]:
        assert CAMPOS_PUNTO <= set(p)
        assert p["riesgo_ml"] in {"BAJO", "MEDIO", "ALTO"}
        assert len(p["pronostico_48h"]) == 48


def test_amenaza_por_region(cliente):
    for p in cliente.get("/api/ecuador/clima").json()["puntos"]:
        if p["region"] in ("Sierra", "Amazonía"):
            assert p["amenaza"] == "Deslizamiento/Deslave"
        else:
            assert p["amenaza"] == "Inundación Urbana"


def test_simulacion_tormenta(cliente):
    d = cliente.get("/api/ecuador/simular-tormenta").json()
    assert d["modo"] == "SIMULACION"
    por_id = {p["id"]: p for p in d["puntos"]}
    for ciudad in ["machala", "rio_jubones", "guayaquil", "quito", "tena"]:
        assert por_id[ciudad]["lluvia_mm"] > 55
        assert por_id[ciudad]["riesgo_ml"] == "ALTO"
    assert d["resumen"]["alertas_altas"] >= 5


def test_simulacion_no_contamina_clima_real(cliente):
    cliente.get("/api/ecuador/simular-tormenta")
    d = cliente.get("/api/ecuador/clima").json()
    assert d["modo"] == "REAL"
    assert max(p["lluvia_mm"] for p in d["puntos"]) < 55


def test_dataset_1500_y_tres_clases():
    df = generar_dataset()
    assert len(df) == 1500
    assert set(df["riesgo"]) == {"BAJO", "MEDIO", "ALTO"}


def test_reportes_iniciales_geojson(cliente):
    r = cliente.get("/api/ecuador/reportes").json()
    assert len(r) >= 5
    assert r[0]["ubicacion"]["type"] == "Point"


def test_reportes_cercanos_filtra_por_radio(cliente):
    cerca = cliente.get("/api/ecuador/reportes/cercanos",
                        params={"lat": -3.25, "lng": -79.95, "radio_km": 15}).json()
    ciudades = {r["ciudad"] for r in cerca}
    assert "Machala" in ciudades
    assert "Quito" not in ciudades


def test_crear_reporte_y_consultarlo(cliente):
    nuevo = {"tipo": "Calle Inundada", "descripcion": "Prueba", "ciudad": "Cuenca",
             "urgencia": "BAJO", "lat": -2.9001, "lng": -79.0059}
    r = cliente.post("/api/ecuador/reportes", json=nuevo)
    assert r.status_code == 201
    assert r.json()["ubicacion"]["coordinates"] == [-79.0059, -2.9001]
    cerca = cliente.get("/api/ecuador/reportes/cercanos",
                        params={"lat": -2.9, "lng": -79.0, "radio_km": 5}).json()
    assert any(x["ciudad"] == "Cuenca" for x in cerca)


@pytest.mark.parametrize("cambio", [{"urgencia": "CRITICO"}, {"lat": 120}, {"lng": -300}])
def test_reporte_invalido_422(cliente, cambio):
    base = {"tipo": "x", "descripcion": "x", "ciudad": "x", "urgencia": "ALTO", "lat": 0, "lng": 0}
    assert cliente.post("/api/ecuador/reportes", json={**base, **cambio}).status_code == 422


def test_alerta_ia_con_respaldo_por_reglas(cliente):
    datos = {"ciudad": "Machala", "lluvia_mm": 45, "caudal_rio_m3s": 210,
             "riesgo_ml": "ALTO", "amenaza": "Inundación Urbana"}
    r = cliente.post("/api/ecuador/alerta-ia", json=datos)
    assert r.status_code == 200
    assert "Machala" in r.json()["boletin"]


def test_cors_habilitado(cliente):
    r = cliente.get("/api/ecuador/clima", headers={"Origin": "https://ejemplo.onrender.com"})
    assert r.headers["access-control-allow-origin"] == "*"


def test_health(cliente):
    r = cliente.get("/health")
    assert r.status_code == 200
    assert r.json()["estado"] == "ok"
