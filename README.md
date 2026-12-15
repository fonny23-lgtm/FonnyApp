# FonnyApp

## Food info: configurar la estimación de comidas

FonnyApp es una página pública de GitHub Pages. **No pongas una clave de Gemini en `index.html` ni en GitHub.** La función `workers/food-info.js` actúa como intermediario: guarda la clave de Google como secreto en Cloudflare y acepta únicamente solicitudes autorizadas desde la web de FonnyApp.

1. En [Google AI Studio](https://aistudio.google.com/app/apikey), crea una clave de Gemini. Revisa las condiciones y la cuota gratuita disponibles para tu cuenta y región; los límites y modelos pueden cambiar. No actives facturación de Google si no quieres cargos.
2. Crea un Worker en el [panel de Cloudflare](https://dash.cloudflare.com/). Copia el contenido de `workers/food-info.js` en el editor del Worker y despliega la versión.
3. En los ajustes del Worker, agrega estas variables:
   - `GEMINI_API_KEY`: **secreto** con la clave creada en AI Studio.
   - `WORKER_ACCESS_TOKEN`: **secreto** largo y aleatorio, creado por ti. No lo publiques ni lo envíes a nadie.
   - `GEMINI_MODEL`: variable de texto con el identificador de un modelo Gemini Flash que esté disponible para tu clave y tenga cuota gratuita. Consulta [modelos](https://ai.google.dev/gemini-api/docs/models) y [precios/cuotas](https://ai.google.dev/gemini-api/docs/pricing).
4. Copia la URL base que Cloudflare asignó al Worker (por ejemplo, `https://mi-worker.usuario.workers.dev`).
5. Abre FonnyApp → **Alimentación** → **Configurar Food info (IA)**. Introduce esa URL base y el mismo `WORKER_ACCESS_TOKEN`, y guarda.

El análisis requiere dos fotos por comida. La aplicación reduce su tamaño antes de guardarlas localmente en IndexedDB; las comidas, bebidas y resultados se guardan en el almacenamiento local del navegador. El calendario permite consultar por fecha las calorías, el objetivo diario y el detalle de Food info de cada comida. **Estos datos no se sincronizan con otros dispositivos.** Al usar Food info, las dos imágenes se envían a Google Gemini a través de tu Worker. La estimación visual de cantidades y calorías puede ser inexacta; revísala antes de usarla.

## About me y objetivo diario

En **About me** puedes guardar peso, altura, edad y nivel de actividad. El perfil se conserva de un día para otro y cada fecha mantiene su propia copia en el calendario; los cambios realizados hoy se aplican desde hoy en adelante. Alimentación calcula el metabolismo basal con `(10 × peso en kg) + (6,25 × altura en cm) − (5 × edad en años) + 5` y multiplica el resultado por el factor de actividad: sedentario `1,2`, ligera `1,375`, moderada `1,55`, alta `1,725` y muy alta `1,9`. El resultado se redondea a kcal enteras. El perfil y sus fechas se guardan localmente en este navegador.