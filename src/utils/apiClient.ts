export async function postJson<T>(url: string, payload: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const rawText = await res.text();
  let parsed: Record<string, unknown> | null = null;

  if (rawText.trim()) {
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      throw new Error(
        `El servidor respondió con un error inesperado (HTTP ${res.status}). Verifica que GEMINI_API_KEY esté configurada en el entorno del servidor (Vercel Environment Variables o Settings > Secrets) y revisa los logs del despliegue.`
      );
    }
  }

  if (!res.ok) {
    const serverMsg =
      parsed && typeof parsed.error === 'string' && parsed.error.trim()
        ? parsed.error
        : `No se pudo completar la solicitud (HTTP ${res.status}).`;
    throw new Error(serverMsg);
  }

  return (parsed ?? {}) as T;
}
