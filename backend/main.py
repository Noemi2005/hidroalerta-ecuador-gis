"""API de HidroAlerta Ecuador GIS. Ejecutar: uvicorn main:app --host 0.0.0.0 --port $PORT"""
from contextlib import asynccontextmanager
from typing import Literal

from dotenv import load_dotenv
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

import alerta  # noqa: E402
import clima  # noqa: E402
from modelo import obtener_modelo  # noqa: E402
from reportes import RepositorioReportes  # noqa: E402

repositorio = RepositorioReportes()


@asynccontextmanager
async def ciclo_de_vida(app: FastAPI):
    obtener_modelo()
    await repositorio.iniciar()
    yield


app = FastAPI(title="HidroAlerta Ecuador GIS", version="1.0.0", lifespan=ciclo_de_vida)
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_credentials=False,
                   allow_methods=["*"], allow_headers=["*"])


class NuevoReporte(BaseModel):
    tipo: str = Field(min_length=1, max_length=80)
    descripcion: str = Field(min_length=1, max_length=500)
    ciudad: str = Field(min_length=1, max_length=80)
    urgencia: Literal["ALTO", "MEDIO", "BAJO"]
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class DatosAlerta(BaseModel):
    ciudad: str = Field(min_length=1, max_length=80)
    lluvia_mm: float = Field(ge=0, le=1000)
    caudal_rio_m3s: float = Field(ge=0, le=100000)
    riesgo_ml: Literal["BAJO", "MEDIO", "ALTO"]
    amenaza: str = Field(min_length=1, max_length=80)


@app.get("/")
async def raiz():
    return {"servicio": "HidroAlerta Ecuador GIS", "docs": "/docs", "reportes": repositorio.modo}


@app.get("/health")
async def salud():
    """Comprobación de salud para Render y herramientas de monitoreo."""
    return {"estado": "ok", "reportes": repositorio.modo}


@app.get("/api/ecuador/clima")
async def obtener_clima():
    puntos, fuente = await clima.obtener_puntos_base()
    return clima.armar_respuesta("REAL", puntos, fuente)


@app.get("/api/ecuador/simular-tormenta")
async def simular_tormenta():
    puntos, fuente = await clima.obtener_puntos_base()
    return clima.armar_respuesta("SIMULACION", clima.inyectar_tormenta(puntos), fuente)


@app.get("/api/ecuador/reportes")
async def listar_reportes():
    return await repositorio.listar()


@app.get("/api/ecuador/reportes/cercanos")
async def reportes_cercanos(lat: float = Query(ge=-90, le=90), lng: float = Query(ge=-180, le=180),
                            radio_km: float = Query(15, gt=0, le=500)):
    return await repositorio.cercanos(lat, lng, radio_km)


@app.post("/api/ecuador/reportes", status_code=201)
async def crear_reporte(reporte: NuevoReporte):
    return await repositorio.crear(reporte.model_dump())


@app.post("/api/ecuador/alerta-ia")
async def alerta_ia(datos: DatosAlerta):
    return {"boletin": await alerta.generar_boletin(datos.model_dump())}
