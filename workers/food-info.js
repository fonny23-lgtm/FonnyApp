const ALLOWED_ORIGIN = 'https://fonny23-lgtm.github.io';
const MAX_IMAGE_BASE64_LENGTH = 8_000_000;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function jsonResponse(body, status, origin) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Vary': 'Origin'
  };
  if (origin === ALLOWED_ORIGIN) headers['Access-Control-Allow-Origin'] = ALLOWED_ORIGIN;
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

function isValidImage(image) {
  return image
    && ALLOWED_IMAGE_TYPES.has(image.mimeType)
    && typeof image.data === 'string'
    && image.data.length > 0
    && image.data.length <= MAX_IMAGE_BASE64_LENGTH
    && /^[A-Za-z0-9+/]+={0,2}$/.test(image.data);
}

function validResult(value) {
  if (!value || !Array.isArray(value.ingredients) || !Number.isFinite(value.totalCalories)) return false;
  return value.ingredients.every((ingredient) =>
    ingredient
    && typeof ingredient.name === 'string'
    && typeof ingredient.quantity === 'string'
    && Number.isFinite(ingredient.calories)
  );
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    if (origin !== ALLOWED_ORIGIN) {
      return jsonResponse({ error: 'Origen no permitido.' }, 403, origin);
    }

    if (request.method === 'OPTIONS') return jsonResponse({}, 204, origin);
    if (request.method !== 'POST') return jsonResponse({ error: 'Método no permitido.' }, 405, origin);

    const url = new URL(request.url);
    if (url.pathname !== '/api/food-info') return jsonResponse({ error: 'Ruta no encontrada.' }, 404, origin);
    if (!env.GEMINI_API_KEY || !env.GEMINI_MODEL || !env.WORKER_ACCESS_TOKEN) {
      return jsonResponse({ error: 'Falta configurar GEMINI_API_KEY, GEMINI_MODEL o WORKER_ACCESS_TOKEN en el Worker.' }, 503, origin);
    }
    if (request.headers.get('Authorization') !== `Bearer ${env.WORKER_ACCESS_TOKEN}`) {
      return jsonResponse({ error: 'Token de acceso incorrecto.' }, 401, origin);
    }

    const contentLength = Number(request.headers.get('Content-Length') || 0);
    if (contentLength > 18_000_000) {
      return jsonResponse({ error: 'Las imágenes son demasiado grandes. Reduce su tamaño e inténtalo otra vez.' }, 413, origin);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: 'La petición no contiene un JSON válido.' }, 400, origin);
    }

    if (typeof body.meal !== 'string' || body.meal.length > 40 || !Array.isArray(body.images) || body.images.length !== 2) {
      return jsonResponse({ error: 'Indica el nombre de la comida y exactamente dos fotos.' }, 400, origin);
    }
    if (!body.images.every(isValidImage)) {
      return jsonResponse({ error: 'Las fotos deben ser JPEG, PNG o WebP válidas y no superar el límite de tamaño.' }, 400, origin);
    }

    const prompt = [
      `Analiza las dos fotos proporcionadas de una misma comida (${body.meal}).`,
      'Pueden mostrar el mismo plato desde ángulos distintos: no cuentes dos veces la misma comida.',
      'Estima los ingredientes visibles, la cantidad aproximada en gramos, mililitros o unidades y las kilocalorías de cada ingrediente.',
      'Suma las kilocalorías de los ingredientes para obtener el total de la comida.',
      'No inventes precisión: si una cantidad no se puede deducir visualmente, indícala como estimación aproximada.',
      'Devuelve exclusivamente un objeto JSON con esta forma: {"ingredients":[{"name":"nombre","quantity":"cantidad aproximada","calories":123}],"totalCalories":456}.',
      'Los valores calories y totalCalories deben ser números enteros no negativos. Usa un array vacío si no puedes identificar ingredientes.'
    ].join(' ');

    let providerResponse;
    try {
      providerResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents: [{
              role: 'user',
              parts: [
                { text: prompt },
                ...body.images.map((image) => ({
                  inline_data: { mime_type: image.mimeType, data: image.data }
                }))
              ]
            }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.2
            }
          })
        }
      );
    } catch {
      return jsonResponse({ error: 'No se pudo conectar con Gemini. Comprueba la red e inténtalo de nuevo.' }, 502, origin);
    }

    if (!providerResponse.ok) {
      if (providerResponse.status === 429) {
        return jsonResponse({ error: 'Gemini ha alcanzado temporalmente su límite gratuito. Espera un poco o revisa tu cuota en Google AI Studio.' }, 429, origin);
      }
      return jsonResponse({ error: `Gemini rechazó la solicitud (${providerResponse.status}). Revisa el modelo y la clave configurados en Cloudflare.` }, 502, origin);
    }

    let result;
    try {
      const providerData = await providerResponse.json();
      const text = providerData.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('');
      result = JSON.parse(text);
    } catch {
      return jsonResponse({ error: 'Gemini no devolvió una estimación con formato válido. Inténtalo otra vez.' }, 502, origin);
    }

    if (!validResult(result)) {
      return jsonResponse({ error: 'La estimación de Gemini no tiene todos los datos esperados.' }, 502, origin);
    }

    return jsonResponse({
      ingredients: result.ingredients.map((ingredient) => ({
        name: ingredient.name.slice(0, 120),
        quantity: ingredient.quantity.slice(0, 80),
        calories: Math.max(0, Math.round(ingredient.calories))
      })),
      totalCalories: Math.max(0, Math.round(result.totalCalories))
    }, 200, origin);
  }
};
