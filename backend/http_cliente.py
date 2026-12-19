"""Cliente HTTPX con certificados del sistema (útil tras proxys/antivirus con CA propia)."""
import ssl

import httpx


def crear_cliente(timeout: float) -> httpx.AsyncClient:
    try:
        import truststore
        verificar = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
    except Exception:
        verificar = True  # certifi por defecto (Render y Linux)
    return httpx.AsyncClient(timeout=timeout, verify=verificar)
