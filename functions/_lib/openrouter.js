// Llamada a OpenRouter con respaldo de modelos. `fetch` se inyecta para poder probarla sin internet.

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';

/**
 * Pide texto a un modelo. Devuelve { ok: true, text } o { ok: false, busy } (busy: límite de la cuenta o del modelo).
 * No lanza y no registra ningún texto.
 */
export async function askModel({ env, fetchFn, model, prompt, timeoutMs }) {
  try {
    const response = await fetchFn(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
        'content-type': 'application/json',
        'x-title': 'Canonia',
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        provider: { data_collection: 'deny' },
        max_tokens: 1500,
        temperature: 0.7,
      }),
      signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(timeoutMs) : undefined,
    });
    if (!response.ok) return { ok: false, busy: response.status === 429 };
    const data = await response.json();
    const text = data?.choices?.[0]?.message?.content;
    return typeof text === 'string' && text.trim() ? { ok: true, text } : { ok: false, busy: false };
  } catch {
    return { ok: false, busy: false };
  }
}
