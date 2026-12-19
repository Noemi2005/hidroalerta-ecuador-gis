"""Reportes ciudadanos: MongoDB (2dsphere + $nearSphere) con respaldo en memoria."""
import math
import os
from datetime import datetime, timezone

RADIO_TIERRA_KM = 6371.0088

REPORTES_INICIALES = [
    {"id": "1", "tipo": "Calle Inundada", "descripcion": "Agua acumulada en el centro, tránsito cerrado.",
     "ciudad": "Machala", "urgencia": "ALTO", "lng": -79.9554, "lat": -3.2586},
    {"id": "2", "tipo": "Deslizamiento", "descripcion": "Derrumbe parcial en la vía a Zaruma.",
     "ciudad": "Zaruma", "urgencia": "ALTO", "lng": -79.6119, "lat": -3.6906},
    {"id": "3", "tipo": "Desbordamiento de Río", "descripcion": "El estero Salado sube de nivel en Guayaquil.",
     "ciudad": "Guayaquil", "urgencia": "MEDIO", "lng": -79.8891, "lat": -2.1894},
    {"id": "4", "tipo": "Quebrada Taponada", "descripcion": "Alcantarilla obstruida en el sur de Quito.",
     "ciudad": "Quito", "urgencia": "MEDIO", "lng": -78.5249, "lat": -0.2500},
    {"id": "5", "tipo": "Crecida de Río", "descripcion": "El río Tena arrastra troncos y sedimento.",
     "ciudad": "Tena", "urgencia": "ALTO", "lng": -77.8129, "lat": -0.9938},
]


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    f1, f2 = math.radians(lat1), math.radians(lat2)
    df, dl = f2 - f1, math.radians(lng2 - lng1)
    a = math.sin(df / 2) ** 2 + math.cos(f1) * math.cos(f2) * math.sin(dl / 2) ** 2
    return 2 * RADIO_TIERRA_KM * math.asin(math.sqrt(a))


def _a_geojson(r: dict) -> dict:
    return {"id": r["id"], "tipo": r["tipo"], "descripcion": r["descripcion"],
            "ciudad": r["ciudad"], "urgencia": r["urgencia"],
            "ubicacion": {"type": "Point", "coordinates": [r["lng"], r["lat"]]},
            "fecha": r["fecha"]}


def _iniciales_en_memoria() -> list[dict]:
    ahora = datetime.now(timezone.utc).isoformat()
    return [_a_geojson({**r, "fecha": ahora}) for r in REPORTES_INICIALES]


class RepositorioReportes:
    def __init__(self):
        self.memoria: list[dict] = _iniciales_en_memoria()
        self.coleccion = None
        self.cliente = None
        self.modo = "memoria"

    async def iniciar(self):
        """Conecta a MongoDB si hay MONGODB_URI; ante cualquier fallo usa memoria."""
        uri = os.getenv("MONGODB_URI")
        if not uri:
            return
        try:
            from motor.motor_asyncio import AsyncIOMotorClient
            self.cliente = AsyncIOMotorClient(uri, serverSelectionTimeoutMS=3000)
            await self.cliente.admin.command("ping")
            coleccion = self.cliente[os.getenv("MONGODB_DB", "hidroalerta")]["reportes_ciudadanos"]
            await coleccion.create_index([("ubicacion", "2dsphere")])
            if await coleccion.count_documents({}) == 0:
                await coleccion.insert_many([{k: v for k, v in r.items() if k != "id"}
                                             for r in _iniciales_en_memoria()])
            self.coleccion, self.modo = coleccion, "mongodb"
        except Exception:
            self.coleccion, self.modo = None, "memoria"

    def _fallo_mongo(self):
        self.coleccion, self.modo = None, "memoria"

    @staticmethod
    def _doc_a_reporte(doc: dict) -> dict:
        doc = dict(doc)
        doc["id"] = str(doc.pop("_id"))
        return doc

    async def listar(self) -> list[dict]:
        if self.coleccion is not None:
            try:
                return [self._doc_a_reporte(d) async for d in self.coleccion.find().sort("fecha", -1).limit(500)]
            except Exception:
                self._fallo_mongo()
        return sorted(self.memoria, key=lambda r: r["fecha"], reverse=True)

    async def crear(self, datos: dict) -> dict:
        reporte = {"tipo": datos["tipo"], "descripcion": datos["descripcion"],
                   "ciudad": datos["ciudad"], "urgencia": datos["urgencia"],
                   "ubicacion": {"type": "Point", "coordinates": [datos["lng"], datos["lat"]]},
                   "fecha": datetime.now(timezone.utc).isoformat()}
        if self.coleccion is not None:
            try:
                resultado = await self.coleccion.insert_one(dict(reporte))
                return {"id": str(resultado.inserted_id), **reporte}
            except Exception:
                self._fallo_mongo()
        reporte = {"id": str(len(self.memoria) + 1), **reporte}
        self.memoria.append(reporte)
        return reporte

    async def cercanos(self, lat: float, lng: float, radio_km: float) -> list[dict]:
        if self.coleccion is not None:
            try:
                consulta = {"ubicacion": {"$nearSphere": {
                    "$geometry": {"type": "Point", "coordinates": [lng, lat]},
                    "$maxDistance": radio_km * 1000}}}
                return [self._doc_a_reporte(d) async for d in self.coleccion.find(consulta).limit(200)]
            except Exception:
                self._fallo_mongo()
        con_distancia = []
        for r in self.memoria:
            rlng, rlat = r["ubicacion"]["coordinates"]
            d = haversine_km(lat, lng, rlat, rlng)
            if d <= radio_km:
                con_distancia.append((d, r))
        return [r for _, r in sorted(con_distancia, key=lambda x: x[0])]
