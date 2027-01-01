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
5. Abre FonnyApp → **Ajustes** → **Conexión de IA**. Introduce la URL base y el mismo `WORKER_ACCESS_TOKEN`, y guarda. Esta conexión sirve tanto para Food info como para Info Sport.

Food info acepta una o dos fotos, una descripción escrita con cantidades, o ambas. Toca uno de los espacios de foto (o una foto guardada) para abrir el selector del dispositivo y elegir entre hacer una foto con la cámara o seleccionar una de la galería; si ya hay una foto, también puedes borrarla. En los espacios vacíos aparece «Foto» debajo del signo +. Cada comida tiene un botón **Reiniciar comida** que, tras confirmar, borra sus fotos, descripción, análisis y calorías de bebidas adicionales sin afectar las demás comidas del día. El botón Food info solo se habilita cuando la comida tiene al menos una foto o una descripción. La aplicación reduce el tamaño de las imágenes antes de guardarlas en IndexedDB. Fotos, descripciones, comidas, bebidas y resultados se guardan en el almacenamiento local del navegador. El calendario permite consultar por fecha las calorías, el objetivo diario y el detalle de cada comida. **Estos datos no se sincronizan con otros dispositivos.** Al usar Food info, las fotos y/o la descripción se envían a Google Gemini a través de tu Worker. La estimación puede ser inexacta; revísala antes de usarla.

La vista mensual del calendario muestra cuatro puntos por día: verde si se completaron los tres objetivos, amarillo si el balance calórico es cero o positivo y se registraron calorías de comidas o actividad, azul claro si se alcanzó el objetivo de ayuno y morado si se registró actividad física. Los criterios no alcanzados o sin datos aparecen en gris.

Al cambiar o quitar una foto, o editar la descripción, se borra la estimación anterior de esa comida; vuelve a pulsar Food info para generar una nueva. Si ya desplegaste el Worker en Cloudflare, copia y vuelve a desplegar la versión actualizada de `workers/food-info.js` para aceptar solicitudes con descripción y una o dos fotos.

## Actividad física

En Inicio, abre **Actividad Física** para consultar el objetivo de calorías del día, las calorías de comidas y cafés, las calorías quemadas por ejercicio y el balance (`objetivo - comidas + ejercicio`). Añade hasta cinco fotos, una descripción o ambas; **Info Sport** estima cada actividad por separado y suma las calorías. Los datos se guardan por fecha en el almacenamiento local, y el calendario muestra el detalle histórico. Las estimaciones de calorías son aproximadas.

Info Sport usa la misma URL y token que Food info y envía la solicitud a `/api/sport-info`. Configura esa conexión en **Ajustes → Conexión de IA**. Para habilitarlo, despliega en Cloudflare la versión actual de `workers/food-info.js`; la versión previa del Worker solo reconoce `/api/food-info`. Las fotos, descripciones y registros permanecen en este navegador y no se sincronizan con otros dispositivos.

## Ayuno intermitente

En Inicio, abre **Ayuno intermitente** para fijar el fin de la última comida y el comienzo de la siguiente con los selectores de fecha y hora del dispositivo. Los cambios se guardan automáticamente como borrador y se recuperan al volver a la sección; también se conserva la fecha seleccionada. Los intervalos completos se consultan en el calendario del día en que comienza la siguiente comida, con su objetivo guardado. El objetivo inicial es 16 h de ayuno, 8 h de comida y 0,50 h de margen; se conserva en este navegador hasta cambiarlo manualmente. El resultado compara las horas transcurridas con `horas_ayuno - margen`; **Resetear horas** borra el intervalo seleccionado sin cambiar el objetivo. La gráfica usa un eje horario de 00:00 a 24:00 y coloca el ayuno desde su hora real de inicio, dividiendo las barras que cruzan medianoche; también muestra fases fisiológicas orientativas. En **Colores de la gráfica** se puede personalizar el color de las cinco barras; la paleta elegida se aplica a todas las fechas, se guarda en cada registro y se muestra en el detalle del calendario.

## Café y estimación de cafeína

En **Alimentación**, la tarjeta **Cafeína** permite registrar cafés por día, tipo, talla, leche, bolsitas de azúcar y hora. Las calorías M usan el punto medio de los rangos aproximados indicados; los factores de leche con rango también usan su punto medio. Cada bolsita añade 32 kcal. El registro y las últimas opciones elegidas se guardan solo en el almacenamiento local de este navegador.

La gráfica suma el nivel residual de todos los cafés: cada nueva dosis se añade a la cafeína que aún queda de las tomas anteriores. Estima la absorción como una subida lineal durante 45 minutos y la eliminación con vida media de 5 horas. En **Ajustes de la gráfica** se puede elegir el umbral de sensibilidad (50 mg o 25 mg) y el color y estilo de las líneas por encima, por debajo y del umbral; las preferencias quedan guardadas en este navegador. La gráfica de 24 horas se puede desplazar horizontalmente y abre centrada en la hora actual.

La dosis de cafeína M usa valores medios aproximados por tipo (por ejemplo, 5 mg para descafeinado, 75 mg para soluble, 90 mg para espresso doble, 130 mg para americano/filtro, 72,5 mg para capuchino o latte y 137,5 mg para flat white); se escala por talla. Para tipos sin calorías indicadas (descafeinado, soluble y Cold Brew) se estiman 5 kcal para la bebida negra, antes de azúcar. En bebidas heladas con sirope y nata se usa 175 mg como aproximación. Son estimaciones orientativas y pueden variar según receta, marca y preparación.

Debajo del calendario se puede mostrar una gráfica dinámica de barras para peso, objetivos definidos, objetivos completados, calorías de alimentación, calorías de actividad física, diferencia calórica y horas de ayuno. El periodo puede corresponder al mes o al año del día seleccionado. En Ajustes de la gráfica se puede elegir el color de la serie y limitar los datos mediante fecha inicial y fecha final.

## About me y objetivo diario

En **About me** puedes guardar peso, altura, edad y nivel de actividad. El perfil se conserva de un día para otro y cada fecha mantiene su propia copia en el calendario; los cambios realizados hoy se aplican desde hoy en adelante. Alimentación calcula el metabolismo basal con `(10 × peso en kg) + (6,25 × altura en cm) − (5 × edad en años) + 5` y multiplica el resultado por el factor de actividad: sedentario `1,2`, ligera `1,375`, moderada `1,55`, alta `1,725` y muy alta `1,9`. El resultado se redondea a kcal enteras. El perfil y sus fechas se guardan localmente en este navegador.