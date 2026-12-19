"""Catálogo de 28 cantones de Ecuador (4 regiones) usados por HidroAlerta."""

COSTA = "Costa"
SIERRA = "Sierra"
AMAZONIA = "Amazonía"
INSULAR = "Insular"

# Codificación numérica de la región para el modelo de ML.
REGION_A_NUM = {COSTA: 0, SIERRA: 1, AMAZONIA: 2, INSULAR: 3}

# Caudal base típico (m³/s) por región. Se usa en el dataset y en el respaldo.
CAUDAL_BASE = {COSTA: 120.0, SIERRA: 40.0, AMAZONIA: 300.0, INSULAR: 2.0}


def _c(id_, nombre, provincia, region, lat, lng):
    return {"id": id_, "nombre": nombre, "provincia": provincia,
            "region": region, "lat": lat, "lng": lng}


CANTONES = [
    # Costa
    _c("machala", "Machala", "El Oro", COSTA, -3.2586, -79.9554),
    _c("pasaje", "Pasaje", "El Oro", COSTA, -3.3261, -79.8044),
    _c("buenavista", "Buenavista", "El Oro", COSTA, -3.4333, -79.9833),
    _c("rio_jubones", "Río Jubones", "El Oro", COSTA, -3.2900, -79.7400),
    _c("guayaquil", "Guayaquil", "Guayas", COSTA, -2.1894, -79.8891),
    _c("milagro", "Milagro", "Guayas", COSTA, -2.1345, -79.5942),
    _c("salinas", "Salinas", "Santa Elena", COSTA, -2.2167, -80.9500),
    _c("esmeraldas", "Esmeraldas", "Esmeraldas", COSTA, 0.9592, -79.6539),
    _c("manta", "Manta", "Manabí", COSTA, -0.9677, -80.7089),
    _c("portoviejo", "Portoviejo", "Manabí", COSTA, -1.0546, -80.4545),
    _c("chone", "Chone", "Manabí", COSTA, -0.6833, -80.1000),
    _c("santo_domingo", "Santo Domingo", "Santo Domingo de los Tsáchilas", COSTA, -0.2530, -79.1754),
    _c("babahoyo", "Babahoyo", "Los Ríos", COSTA, -1.8022, -79.5344),
    _c("quevedo", "Quevedo", "Los Ríos", COSTA, -1.0225, -79.4604),
    # Sierra
    _c("zaruma", "Zaruma", "El Oro", SIERRA, -3.6906, -79.6119),
    _c("quito", "Quito", "Pichincha", SIERRA, -0.1807, -78.4678),
    _c("ibarra", "Ibarra", "Imbabura", SIERRA, 0.3517, -78.1223),
    _c("latacunga", "Latacunga", "Cotopaxi", SIERRA, -0.9352, -78.6155),
    _c("ambato", "Ambato", "Tungurahua", SIERRA, -1.2417, -78.6197),
    _c("banos", "Baños", "Tungurahua", SIERRA, -1.3964, -78.4247),
    _c("riobamba", "Riobamba", "Chimborazo", SIERRA, -1.6636, -78.6546),
    _c("cuenca", "Cuenca", "Azuay", SIERRA, -2.9001, -79.0059),
    _c("loja", "Loja", "Loja", SIERRA, -3.9931, -79.2042),
    # Amazonía
    _c("lago_agrio", "Lago Agrio", "Sucumbíos", AMAZONIA, 0.0847, -76.8950),
    _c("tena", "Tena", "Napo", AMAZONIA, -0.9938, -77.8129),
    _c("puyo", "Puyo", "Pastaza", AMAZONIA, -1.4924, -78.0024),
    _c("macas", "Macas", "Morona Santiago", AMAZONIA, -2.3087, -78.1114),
    # Insular
    _c("puerto_ayora", "Puerto Ayora", "Galápagos", INSULAR, -0.7430, -90.3135),
]

# Ciudades donde la simulación de tormenta inyecta lluvia y crecida.
CIUDADES_TORMENTA = ["machala", "rio_jubones", "guayaquil", "quito", "tena"]


def amenaza_por_region(region: str) -> str:
    """Costa e Insular: inundación. Sierra y Amazonía: deslizamiento."""
    if region in (SIERRA, AMAZONIA):
        return "Deslizamiento/Deslave"
    return "Inundación Urbana"
