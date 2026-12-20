# ADR-0034 — Lectura de documentos con IA: la opción más barata que pase una prueba con fotos reales

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-CO-02, RF-CO-03, RF-CO-04, RF-VE-05, RF-RE-03, RF-GE-07 a RF-GE-09; RNF-11, RNF-22, RNF-23

## Contexto
La IA lee **cuatro documentos**: remito, factura de proveedor, hoja del cuaderno (manuscrita) y
comprobante de costo fijo. Las fotos se pueden mandar a un proveedor (RNF-22). Tope de USD 10 por mes
(RNF-23). Ningún proveedor es preferido: gana el que resuelva al **menor costo**. Supuestos (RNF-20):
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
1. **Prueba antes de elegir** (`tools/ai-benchmark/`, se corre una vez y cuando salga una opción más
   barata):
   - 20 fotos reales: 6 remitos, 6 facturas, 4 hojas del cuaderno, 4 comprobantes, **juntadas con el uso**
     (RF-GE-10): mientras no hay lector elegido, cada foto se carga a mano y, al confirmar, el servidor la
     guarda achicada como en producción (ADR-0026) junto con lo confirmado, que es su respuesta correcta.
     Los ejemplos van en su propia carpeta de datos, fuera de las fotos que borra la tarea diaria, y **nunca
     se suben al repositorio** (datos comerciales);
   - antes de correr la prueba, el responsable revisa las 20 respuestas en Administración (aviso por permiso, RF-GE-10);
   - la prueba corre **en el servidor**: un comando que el responsable lanza por SSH, con las claves de los
     candidatos solo para esa corrida (nunca en `env`). Las fotos salen únicamente hacia los proveedores que
     se prueban (RNF-22). Al elegir, se borran los ejemplos y queda solo la clave del elegido;
   - candidatos: el modelo más barato con visión de cada proveedor, uno o dos modelos abiertos servidos
     por terceros y una combinación OCR + modelo de texto; todos con el mismo pedido y esquema;
   - se mide: aciertos por campo (proveedor, número, fecha, total, vencimiento) y por renglón (código,
     cantidad, precio), por separado en impresos y manuscritos; costo real por foto; p95 de tiempo;
   - **gana la más barata** con ≥ 95 % de campos y ≥ 90 % de renglones en impresos, ≥ 85 % de renglones
     en el cuaderno y p95 < 15 s. Con empate de costo, la de **un solo pedido** y después la de menor p95;
   - si ninguna pasa en el cuaderno, se puede elegir una para los impresos y dejar el cuaderno a mano; lo
     decide el responsable con los números.
2. **Integración:** `src/backend/reading/` con `readDocument(kind, image)`, que llama a la opción elegida
   por su API REST con `fetch` (sin SDK). Cambiar de opción es cambiar ese archivo; los adaptadores de las
   demás viven solo en la herramienta de prueba.
3. **Esquema:** uno por tipo de documento, en Valibot (ADR-0028), en `src/shared/<feature>/`; de ahí
   salen el JSON Schema para el modelo y la validación de la respuesta.
4. **Vinculación con el catálogo** (en el servidor, sin IA): por código del proveedor, después por código
   de barras, después por parecido del texto normalizado entre los productos de ese proveedor. Lo dudoso
   va a Anomalías: el renglón sin producto (producto provisorio), el precio distinto del pedido y la lectura
   que el usuario corrigió. **Nunca entra stock sin la confirmación del usuario.**
5. **Pedido síncrono** con hasta 30 s de espera y clave de idempotencia: el reintento recibe la misma
   lectura sin pagarla dos veces. Si falla, la pantalla ofrece «Reintentar» y «Cargar a mano» (RF-GE-09).
6. **Tope de gasto** (RNF-23): cada lectura guarda su costo (ADR-0024); antes de leer se compara el gasto
   del mes con el tope de Administración; al 80 % la pantalla de lectura lo avisa; al 100 % ofrece la
   carga a mano (RF-GE-08). El tope está en RF-CF-04.
7. **Privacidad:** solo planes en los que el proveedor **no use los datos para entrenar**; se verifica en
   las condiciones de la opción elegida.

## Justificación
- **Seguridad:** sin entrenamiento con los datos; nada entra al stock sin confirmar.
- **Batería y datos:** la foto ya viaja achicada; una sola subida por lectura.
- **Agentes y KISS:** un módulo, un esquema por documento, sin SDK; dos pedidos solo si ahorran.
- **Costo:** entre las que leen bien, la más barata, elegida con fotos del local.

## Lo que se pierde
- Hasta juntar las 20 fotos y elegir, ninguna foto se lee: todo se carga a mano.
- Lo cargado a mano puede tener errores: el responsable revisa las 20 respuestas antes de la prueba.
- Depende de internet y del proveedor; sin conexión, la carga es a mano.
- El precio por lotes no se usa: la lectura vuelve mientras el empleado espera.

## Se revisa si
`ai.spendMonth` > 80 %, `ai.correctedShare` > 30 % o `time.photoRead` pasa su umbral.
