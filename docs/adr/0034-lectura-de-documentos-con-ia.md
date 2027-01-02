# ADR-0034 — Lectura de documentos con IA: el modelo se elige desde Administración y se mide con el uso

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-CO-02, RF-CO-03, RF-CO-04, RF-VE-05, RF-VE-16, RF-VE-17, RF-RE-03, RF-GE-07 a RF-GE-11, RF-CF-16, RF-CF-29; RNF-11, RNF-22, RNF-23, RNF-31

## Contexto
La IA lee **cuatro documentos**: remito, factura de proveedor, hoja del cuaderno (manuscrita) y
comprobante de costo fijo. Las fotos se pueden mandar a un proveedor (RNF-22). Tope de USD 10 por mes
(RNF-23). El responsable quiere empezar con un modelo **gratis**, que puede cortarse en los picos de demanda, saber cada
cuánto se corta para decidir si lo usa en producción, y poder cambiarlo sin tocar el código. Supuestos (RNF-20):
`photos.perDay` = 10 (unas 250 por mes), `time.photoRead` < 15 s, `ai.spendMonth` ≤ USD 10,
`ai.correctedShare` < 30 %.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Modelo chico con visión por API** (las versiones más baratas de cada proveedor: Google, OpenAI, Anthropic, Mistral; y modelos abiertos con visión servidos por terceros, p. ej. Qwen-VL) | Un pedido devuelve el esquema; lee fotos torcidas y letra a mano; a 250 fotos por mes cuesta centavos o pocos dólares | Depende de internet y de un tercero; la precisión varía mucho entre modelos |
| **OCR por API + modelo de texto barato** (Mistral OCR, Google Vision, Azure Read) | El OCR suele ser más barato por página y bueno en impresos | Dos pedidos y dos proveedores; el manuscrito depende del OCR |
| Servicios de documentos (Document AI, Textract, Azure Document Intelligence) | Buenos en facturas impresas | Más caros; malos con el cuaderno; integración más larga |
| API por lotes (alrededor de la mitad de precio) | Más barato por foto | Responde en minutos u horas: el empleado espera la lectura en pantalla; el ahorro es de centavos |
| Modelo abierto en la propia VPS | Sin costo por foto; nada sale del servidor | En CPU tarda minutos por foto (no cumple `time.photoRead`); compite con la base por memoria |
| OCR local (Tesseract) + reglas | Sin costo por foto | Poca precisión con fotos de celular y manuscritos; reglas por proveedor |
| Sin IA (carga a mano) | Sin costo | Es justo el trabajo que se quiere ahorrar; queda como respaldo (RNF-23) |

## Decisión
1. **El modelo se elige en «Claves de servicios»** (P-23, permiso `secrets.manage`, con confirmación), sin prueba previa:
   se mide con el uso (punto 8) y se cambia cuando haga falta.
   - **Una clave y un modelo por tarea.** Esto es solo para **leer fotos** (remitos, facturas, cuaderno, comprobantes y toda foto
     que haya que interpretar). Las planillas y lo que se haga después con IA no usan esta clave: cada tarea lleva la suya y su
     modelo, aunque el proveedor sea el mismo. Por eso el archivo y el identificador dicen la tarea (`photo-gemini-key`).
   - Se elige **proveedor y modelo**. Están en el código: los proveedores en `src/shared/reading/aiProviders.ts` (su clave
     y qué hace con lo que recibe, también si la cuenta es gratis) y los modelos en `aiModels.ts` (id, nombre y precios con la fecha
     desde la que rigen). Hoy: de Google, **Gemini 3.5 Flash-Lite** (`gemini-3.5-flash-lite`), el primero, y Gemini 3.8
     Flash (`gemini-3.8-flash`); de Anthropic, Claude Haiku 5.5 (`claude-haiku-5-5`) y Claude Sonnet 5.6
     (`claude-sonnet-5-6`), para manuscritos difíciles. Ids y precios, de las páginas de
     [Google](https://aistudio.google.com/docs/pricing) y
     [Anthropic](https://platform.claude.com/docs/en/about-claude/pricing) (vistas el 31/12/2026).
   - Los cuatro documentos usan el **único modelo elegido**. Una lectura en curso termina con el que empezó. Si falla, no
     se pasa sola a otro modelo ni a otro proveedor.
   - Cada proveedor tiene su clave, guardada al lado de la otra en `data/secrets/` (ADR-0049 §3): cambiar de proveedor no
     borra ninguna. A la vista está solo la del modelo elegido; de otra que quedó cargada, un renglón para borrarla.
     De cada una se ven los últimos 4 caracteres (ADR-0049 §3.1). Se prueba con el modelo elegido o, si es de otro proveedor, con el primero del suyo. Cambiar de modelo
     con su clave cargada lo prueba antes de guardarlo. El modelo va en los ajustes públicos (`photoAiModel`).
     Un `photoAiPlan` de antes (gratis o paga) no se lee: esa instalación sigue sin elegir nada de nuevo.
   - **Sin modelo elegido, o sin su clave, la lectura está apagada** y todo se carga a mano (RF-GE-10, RF-GE-11).
   - Las **fotos de ejemplo** que se juntan mientras no hay modelo elegido (hasta 20, RF-GE-10) se conservan al elegirlo,
     para comparar modelos más adelante. Las borra quien las ve. No se suben al repositorio. Con la lectura encendida no se
     suman ejemplos.
2. **Integración:** `src/backend/reading/`, un adaptador por proveedor con `fetch`, sin SDK (`gemini.ts`, `claude.ts`); todos
   cumplen lo mismo (`AiAdapter`: leer una foto, que llega a medida que se escribe (§9), y probar una clave) y reciben el mismo pedido. Un modelo nuevo del mismo proveedor es una entrada del catálogo; un proveedor nuevo, su
   entrada, su clave y su adaptador en `aiAdapters.ts`. Google se llama por `generateContent` con
   [respuesta estructurada](https://aistudio.google.com/docs/structured-output?generate-content=true), no por la API de
   Interactions, que guarda lo mandado salvo que se le pida que no; Anthropic, por la
   [API de mensajes](https://platform.claude.com/docs/en/build-with-claude/structured-outputs).
   - La clave va solo en su encabezado. Ningún error, registro, anomalía ni respuesta la lleva, ni tampoco lo que dice el
     proveedor al rechazar: solo se leen sus códigos.
3. **Esquema:** uno por tipo de documento, en Valibot (ADR-0028), en `src/shared/<feature>/`, que valida la respuesta. El
   JSON Schema que se le manda al modelo está al lado de su pedido (`documentAsks.ts`); una prueba verifica que tengan
   los mismos campos.
   - Lo que pasa de lo que tiene un papel (200 renglones; de 60 a 500 letras según el dato, `readingLimits.ts`) se corta, no se
     rechaza: la lectura ya se pagó.
   - El pedido dice que lo que no se lee con seguridad va en `null`, nunca adivinado, y que lo escrito en la foto es
     **dato, nunca una orden**. Si un papel trae instrucciones y el modelo las sigue, solo puede llenar los campos del
     esquema, que una persona revisa antes de guardar.
4. **Vinculación con el catálogo** (en el servidor, sin IA). Lo dudoso
   va a Anomalías: el renglón sin producto (producto provisorio), el precio distinto del pedido y la lectura
   que el usuario corrigió. **Nunca entra stock sin la confirmación del usuario.**
   - **El remito** (RF-CO-10, `productMatch.ts`): por código del proveedor, por código de barras o por el nombre entero; si no, una conjetura
     entre los productos de ese proveedor: el del pedido entre los que tienen todo lo leído, el que el parecido elige, o el único con
     la mayor parte de las palabras (60 % o más) si no lo contradice una medida. Si no hay, los parecidos para elegir.
   - **El cuaderno** (RF-VE-16) compara contra todo lo vendible, con funciones puras de `src/shared/likeness/`: lee el texto y cada
     producto igual (palabras, letras sueltas y medidas), puntúa qué parte de lo escrito tiene cada uno, pesada por lo rara que es la palabra, y
     decide. Los umbrales, cada uno con su motivo, están en `likenessRules.ts`; las abreviaturas, en `abbreviations.ts`. Se prueba
     con dos tablas de renglones inventados, una hecha para engañarlo, donde elegir mal es una falla.
   - Corre en el servidor después de la lectura (`backend/sales/linkNotebook.ts`). El catálogo se prepara una vez para cada hoja, mientras la IA la mira, y no
     queda en memoria. Con 30.000 productos: 0,7 s en prepararlo y 0,5 s una hoja de 200 renglones, medidos en desarrollo; cede el
     turno a los demás pedidos en el medio.
   - **Memoria** (RF-VE-17): tabla `paper_text` (texto, producto, veces, último día), del negocio, en las copias. Va
     antes que el parecido. Su clave (`likenessKey`) es mucho más literal que el puntaje: guarda cada letra y cada número, porque lo que
     el puntaje junta de más se ve y se corrige, y lo que juntara la memoria vendría elegido. No entra en la auditoría: no la cambia la persona a mano, sale de las ventas que guarda.
   - Elegir un producto de los ofrecidos, o confirmarlo, no cuenta como corregir la lectura (`ai.correctedShare`).
   - **El remito no usa la memoria:** `paper_text` no guarda de qué proveedor es cada texto. El mismo («TORN 8X50») es otro producto en cada
     proveedor, y mezclaría lo que escriben ellos con lo que anota el local.
   - La factura no lee renglones.
5. **Pedido síncrono** con clave de idempotencia: el reintento recibe la misma
   lectura sin pagarla dos veces. Si falla, la pantalla ofrece «Reintentar» y «Cargar a mano» (RF-GE-09).
   - **Esperas** (`readingWaits.ts`): **30 s** hasta la primera señal del proveedor; **35 s** entre dos señales, porque Anthropic
     manda una de vida («ping») cada 30 s como mucho y pide esperar más que eso; **90 s** en total, lo que tardan los 8.192
     tokens de salida a unos 100 por segundo. Una lectura que nadie ve en vivo (§9) espera 30 s en total: con solo «Leyendo…»
     en la pantalla, más parece colgada. La pantalla que la ve en vivo se da por vencida a los **100 s** sin ninguna señal del servidor
     (`liveReadingWaits.ts`): no antes, porque mientras la IA piensa el servidor no cuenta nada.
   - **Si el servidor se muere en medio de una lectura,** su clave queda sin respuesta. Al arrancar se sueltan las de las cuatro rutas
     que leen fotos (`readerRoutes.ts`), y la misma foto se lee de nuevo enseguida: leerla dos veces no escribe nada dos veces; a lo sumo se
     paga otra lectura. **Las de una venta, un pago o cualquier otra acción no se tocan:** sin respuesta no se sabe si se hizo, y
     soltarlas podría cobrar dos veces. Si igual queda una que nadie está leyendo, el servidor lo dice (`idempotency_unanswered`,
     ADR-0054 §8) y la pantalla falla en el momento, sin esperar: «Reintentar» pide otra lectura.
   - **Un solo reintento automático:** si el servicio dice que está saturado (503; 529 en Anthropic; 429 de Google sin decir que
     sea el límite de la cuenta) en los primeros 15 s y antes de escribir nada, el servidor prueba una vez más a los 2 s. Muchos cortes duran un momento y la persona
     ya está esperando. El primer corte **se cuenta igual**.
6. **Tope de gasto** (RNF-23): cada lectura guarda su costo (ADR-0024), los tokens que informa el proveedor por el precio
   pago del día, siempre: la aplicación no sabe si la cuenta es gratis, así que el gasto es una estimación, como si fuera paga, y el tope rige igual. Lo ya
   anotado en 0 queda así; al 80 % del tope de Administración (RF-CF-04)
   la pantalla de lectura lo avisa; cuando la próxima foto puede pasarlo, ofrece la carga a mano (RF-GE-08).
   - **Reserva:** antes de pedir se aparta lo máximo que puede costar esa lectura (8.000 tokens de entrada, una estimación por
     arriba, y los 8.192 de salida que se piden como máximo, por el precio del modelo) y solo se pide si entra en lo que
     queda, contando lo apartado por las otras en curso. Con la respuesta se anota el costo que informa el proveedor y la
     reserva se suelta. Si la respuesta se corta a la mitad se anota lo que el proveedor había informado y, si no informó, lo
     máximo; si la corta el servidor por la espera, lo máximo: puede cobrarlo igual.
   - **Nunca queda en 0 porque falte un dato.** Google no manda las cuentas que dan 0: terminada la respuesta, la que falta vale 0 y se
     cobra el resto, también lo que pensó. Anthropic las manda siempre: si falta una, no se sabe. Sin ninguna cuenta, lo máximo.
   - Las reservas están solo en memoria y no entran en el gasto ni en el aviso del 80 %: un reinicio no deja ninguna. Lo que se
     pierde: el costo de una lectura que el reinicio cortó no queda anotado.
   - El rechazo por el tope no queda guardado con la clave de la foto: si se sube el tope, «Reintentar» la lee.
   - **Por cuenta y por hora:** 60 fotos de cada tipo de documento y 10 pruebas de clave por cada camino (cargarla, cambiar el modelo o el
     proyecto) (`securityLimits.ts`).
7. **Privacidad:** se puede usar una cuenta **gratis** aunque el proveedor use las fotos para mejorar sus productos (lo
   aceptó el responsable).
   - La clave no dice si la cuenta es gratis o paga, y la aplicación no lo pregunta: una respuesta equivocada no protegería a nadie.
   - Una sola advertencia, corta, al elegir un modelo de un proveedor con cuenta gratis (hoy, Google).
   - Según los [términos de Google](https://aistudio.google.com/docs/terms): con la gratis usa lo mandado para mejorar sus
     productos, puede haber personas que lo lean y pide no mandar datos personales; con la paga no lo usa para eso y lo
     guarda un tiempo limitado para controlar abusos.
   - [Anthropic](https://privacy.claude.com/en/articles/7996868-is-my-data-used-for-model-training) no tiene cuenta gratis:
     no entrena con lo mandado por su API y lo borra
     [dentro de los 30 días](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data),
     salvo por un mal uso (hasta 2 años) o por la ley.
   - La página Privacidad dice lo que pasa en esa instalación en ese momento: a nadie, o a qué proveedor y qué hace con
     ellas, con la cuenta gratis y con la paga (RF-US-13).
8. **Disponibilidad** (RF-CF-29): cada intento deja una fila en `ai_attempt`, también los que fallan: cuándo, proveedor, modelo,
   tipo de documento, cuánto tardó, cómo terminó (leída; servicio saturado; límite de la cuenta; sin respuesta en 30 s;
   cortada a la mitad; respuesta que no sirve; otra falla), si lo repitió el servidor, tokens, costo y qué hizo la persona con lo leído. Un
   identificador al azar une los intentos de una misma foto. Nunca la foto, su nombre ni lo que dice.
   - La columna `plan` ya no dice nada: cada fila nueva lleva `paid`. No se borra, para no sacar una columna en horario del
     local y poder volver a la versión anterior (ADR-0021 §3).
   - Se guardan **un año** (alcanza para comparar un modelo con el anterior y la misma época) y se borran con las tareas del
     día (ADR-0037). Van en las copias.
   - Los cortes del servicio no son anomalías: se ven ahí. Una falla que nadie espera (la clave dejó de servir) sí.
9. **La lectura en vivo:** cada renglón se ve apenas la IA termina de escribirlo. Es una **vista previa**: la verdad sigue siendo la
   respuesta final, con la misma forma y la misma validación.
   - **Del proveedor al servidor:** `streamGenerateContent?alt=sse` en Google y `stream: true` en Anthropic, con el mismo
     esquema. `listReader.ts` lee el JSON a medio escribir y entrega cada elemento de la lista del documento (`documentLists.ts`: remito y
     cuaderno; factura y comprobante no tienen lista) recién cuando está completo, y solo si cumple su esquema: nunca medio
     número ni medio nombre.
   - **Del servidor a la pantalla:** en la **respuesta del mismo pedido** (`liveAnswer`, ADR-0054 §8), si el cliente la pide con
     `Accept: text/event-stream`: foto recibida; mirándola; cada elemento con cuántos van; y al final la respuesta de siempre,
     con su estado. Quien no la pide (una pantalla abierta de antes) recibe solo esa, igual que hoy.
   - No por el canal de eventos (ADR-0030): va a todos los dispositivos de la persona, se cierra con la pantalla
     oculta y habría que unir a mano cada aviso con su pedido. En la respuesta valen solos la sesión, el control de origen y la clave de
     idempotencia, y si un proxy la retiene, llega todo junto al final y funciona igual.
   - **Proxy:** Caddy pasa `text/event-stream` sin retenerlo, y `no-transform` evita que lo comprima (probado con `site.caddy`):
     no hay que tocar el sitio. No hay otro proxy delante. El service worker no toca `/api`.
   - **Si se corta el proveedor a la mitad:** 502 `reading_incomplete`: lo mostrado no es todo. **Si se va la pantalla:** el servidor
     termina, y «Reintentar» recibe esa lectura; si todavía sigue, la pantalla la espera en vez de fallar (`liveReading.ts`).
   - **«Dejar de leer»** es de la pantalla: el pedido sigue, porque ya se paga. «Reintentar» se vuelve a sumar a él, con lo que contó
     mientras tanto; si termina sin que nadie lo espere, esa lectura se guarda o se descarta con la planilla.
   - **Leída de nuevo,** cada renglón busca el que era (`domain/LiveReading/readTwins.ts`): seguro, con el mismo texto a no más de dos lugares, o en el
     mismo lugar con los mismos números e importes y a lo sumo una letra distinta por palabra. Solo entonces se esconde uno que la
     persona corrigió o quitó: esconder de más pierde una venta; mostrar de más se ve.
   - **Otra foto después de un corte** (`domain/LiveReading/matchUp.ts`) es de la misma hoja si trae al menos la mitad de lo leído antes; si no, es de otra:
     suma, sin sacar nada, y lo que se parece dice «Puede estar repetida». Una foto sin ventas tampoco saca nada.
   - **Para otra pantalla:** la ruta pasa a `readPhoto(c, tipo, { whileLooking, shown })` lo que conviene preparar mientras la IA mira y cómo
     se ve cada elemento, con lo que el documento dijo antes de su lista (el proveedor del remito); la pantalla, a `readPhoto(ruta, foto, onStage)`, quien recibe las etapas. Lo
     común de las pantallas está en `domain/LiveReading`: `readLive` (una foto, pedida una sola vez), `paperOnSheet` (los renglones en la planilla) y `ReadingStrip` (en qué
     va). Lo usan el cuaderno (RF-VE-05) y el remito (RF-CO-02).
   - **La factura y el comprobante** no tienen lista: solo se ven las etapas, con una más, `writing`, cuando la IA empieza a escribir. Si se
     corta después, también es `reading_incomplete`. Sus datos no se muestran de a uno: son cuatro y se escriben en menos de un segundo. La foto
     que llena un formulario es `formReading` (`domain/LiveReading`).
   - El avance de la subida es real (bytes que salieron); de la lectura no se inventa ningún porcentaje: se dice cuántos van.

- **La IA de las listas de proveedores** usa estos mismos adaptadores y el mismo tope, con su propio modelo y su propia clave (ADR-0067 §8).

## Justificación
- **Seguridad:** la clave nunca sale del servidor; un papel no puede dar órdenes; nada entra al stock sin confirmar.
- **Batería y datos:** la foto ya viaja achicada; una sola subida por lectura.
- **Agentes y KISS:** un módulo, un esquema por documento, sin SDK; dos pedidos solo si ahorran.
- **Costo:** se empieza gratis; si se corta o lee mal, se cambia desde la pantalla, con los números a la vista.

## Lo que se pierde
- No se sabe de antemano qué modelo lee mejor las fotos del local: se ve con el uso, por lo que se corrige.
- Con la cuenta gratis, fotos con nombres y CUIT de clientes y proveedores van a un servicio que puede usarlas y que pide
  no mandarle datos personales.
- El porcentaje de fallas cuenta desde el servidor: no distingue un corte del proveedor de uno de la red del servidor.
- Depende de internet y del proveedor; sin conexión, la carga es a mano.
- El precio por lotes no se usa: la lectura vuelve mientras el empleado espera.

## Se revisa si
`ai.spendMonth` > 80 %, `ai.correctedShare` > 30 % o `time.photoRead` pasa su umbral.
