"""Boletín de alerta: Gemini -> Groq -> reglas. Nunca lanza excepciones."""
import os

from http_cliente import crear_cliente

TIMEOUT = 8


def _prompt(d: dict) -> str:
    return (
        "Eres un coordinador de gestión de riesgos de Ecuador. Redacta un boletín de alerta "
        "breve (máximo 70 palabras), claro y en español, para la población de "
        f"{d['ciudad']}. Datos: lluvia {d['lluvia_mm']} mm/h, caudal del río {d['caudal_rio_m3s']} m³/s, "
        f"riesgo {d['riesgo_ml']}, amenaza {d['amenaza']}. Incluye 2 acciones concretas."
    )


def boletin_por_reglas(d: dict) -> str:
    ciudad, riesgo, amenaza = d["ciudad"], d["riesgo_ml"], d["amenaza"]
    datos = f"Lluvia de {d['lluvia_mm']} mm/h y caudal de río de {d['caudal_rio_m3s']} m³/s."
    if riesgo == "ALTO":
        return (f"ALERTA ROJA en {ciudad}: riesgo ALTO de {amenaza}. {datos} "
                "Aléjese de ríos, quebradas y laderas. Evacúe a zonas altas si se lo indican "
                "y llame al 911 ante una emergencia.")
    if riesgo == "MEDIO":
        return (f"ALERTA AMARILLA en {ciudad}: riesgo MEDIO de {amenaza}. {datos} "
                "Evite transitar por zonas bajas o inestables y prepare una mochila de emergencia.")
    return (f"SIN ALERTA en {ciudad}: riesgo BAJO de {amenaza}. {datos} "
            "Manténgase informado y reporte cualquier cambio en su entorno.")


async def _gemini(prompt: str) -> str | None:
    clave = os.getenv("GEMINI_API_KEY")
    if not clave:
        return None
    modelo = os.getenv("GEMINI_MODEL", "gemini-flash-lite-latest")
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
    async with crear_cliente(TIMEOUT) as c:
        r = await c.post(url, headers={"x-goog-api-key": clave},
                         json={"contents": [{"parts": [{"text": prompt}]}]})
        r.raise_for_status()
        return r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()


async def _groq(prompt: str) -> str | None:
    clave = os.getenv("GROQ_API_KEY")
    if not clave:
        return None
    async with crear_cliente(TIMEOUT) as c:
        r = await c.post("https://api.groq.com/openai/v1/chat/completions",
                         headers={"Authorization": f"Bearer {clave}"},
                         json={"model": os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile"),
                               "messages": [{"role": "user", "content": prompt}]})
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()


async def generar_boletin(d: dict) -> str:
    prompt = _prompt(d)
    for proveedor in (_gemini, _groq):
        try:
            texto = await proveedor(prompt)
            if texto:
                return texto
        except Exception:
            continue
    return boletin_por_reglas(d)


