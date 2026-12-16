# ADR-0034 — Lectura de documentos con IA: la opción más barata que pase una prueba con fotos reales

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-CO-02, RF-CO-03, RF-CO-04, RF-VE-05, RF-RE-03; RNF-11, RNF-22, RNF-23
- **Reemplaza:** ADR-0004 (preliminar)

## Contexto
ADR-0004 decidió leer remitos con un modelo con visión. Hoy son **cuatro documentos**: remito, factura
de proveedor, hoja del cuaderno (manuscrita) y comprobante de costo fijo. Las fotos se pueden mandar a
un proveedor (RNF-22). Tope de USD 10 por mes (RNF-23). Ningún proveedor es preferido: se elige el que
resuelva el problema al **menor costo**. Supuestos (RNF-20): `photos.perDay` = 10 (unas 250 por mes),
`time.photoRead` < 15 s, `ai.spendMonth` ≤ USD 10, `ai.correctedShare` < 30 %.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Modelo chico con visión por API** (las versiones más baratas de cada proveedor: Google, OpenAI, Anthropic, Mistral; y modelos abiertos con visión servidos por terceros, p. ej. Qwen-VL) | Un solo pedido devuelve el esquema; lee fotos torcidas y letra a mano; a 250 fotos por mes cuesta centavos o pocos dólares | Depende de internet y de un tercero; la precisión varía mucho entre modelos |
| **OCR por API + modelo de texto barato** (Mistral OCR, Google Vision, Azure Read; después un modelo chico solo de texto arma el esquema) | El OCR suele ser más barato por página y bueno en impresos | Dos pedidos y dos proveedores: más código y más tiempo; el manuscrito depende del OCR |
| Servicios de documentos (Document AI, Textract, Azure Document Intelligence) | Buenos en facturas impresas | Más caros por página; malos con el cuaderno; integración más larga |
| API por lotes (batch, alrededor de la mitad de precio) | Más barato por foto | Responde en minutos u horas: el empleado espera la lectura en pantalla; a este volumen el ahorro es de centavos |
| Modelo abierto en la propia VPS | Sin costo por foto; nada sale del servidor | En CPU tarda minutos por foto (no cumple `time.photoRead`); compite con la base por memoria |
| OCR local (Tesseract) + reglas | Sin costo por foto | Poca precisión con fotos de celular y manuscritos; reglas por proveedor |
| Sin IA (carga a mano) | Sin costo | Es justo el trabajo que se quiere ahorrar; queda como respaldo (RNF-23) |

## Decisión
1. **Prueba antes de elegir** (`tools/ai-benchmark/`, se corre una vez y cuando salga una opción más
   barata):
   - 20 fotos reales: 6 remitos, 6 facturas, 4 hojas del cuaderno, 4 comprobantes, sacadas con el
     celular del local y achicadas como en producción (ADR-0026). **No se suben al repositorio** (tienen
     datos comerciales): quedan en la máquina de quien corre la prueba;
   - lo correcto de cada foto lo carga el responsable una vez (planilla de respuestas);
   - candidatos: el modelo más barato con visión de cada proveedor, uno o dos modelos abiertos servidos
     por terceros y una combinación OCR + modelo de texto; todos con el mismo pedido y el mismo esquema;
   - se mide: aciertos por campo (proveedor, número, fecha, total, vencimiento) y por renglón (código,
     cantidad, precio), por separado en impresos y manuscritos; costo real por foto; p95 de tiempo.
   - **Gana la más barata** que logre ≥ 95 % de campos y ≥ 90 % de renglones en impresos, ≥ 85 % de
     renglones en el cuaderno y p95 < 15 s. Con empate de costo, la de **un solo pedido** (menos
     piezas) y después la de menor p95.
   - Si ninguna pasa en el cuaderno, se puede elegir una para los impresos y dejar el cuaderno a mano;
     lo decide el responsable con los números.
2. **Integración:** un módulo `src/backend/reading/` con una función `readDocument(kind, image)` que
   llama a la opción elegida por su API REST con `fetch` (sin SDK). Cambiar de opción es cambiar ese
   archivo; los adaptadores de las demás viven solo en la herramienta de prueba.
3. **Esquema:** uno por tipo de documento, en Valibot (ADR-0028), en `src/shared/<feature>/`. De ahí
   sale el JSON Schema que se le pasa al modelo y la validación de la respuesta: un solo lugar.
4. **Vinculación con el catálogo** (en el servidor, sin IA): por código del proveedor, después por código
   de barras, después por parecido del texto normalizado entre los productos de ese proveedor. Cada
   renglón vuelve con su confianza; la pantalla marca lo dudoso. **Nunca entra stock sin la
   confirmación del usuario.**
5. **Pedido síncrono** con hasta 30 s de espera y clave de idempotencia: si la red se corta, el
   reintento recibe la misma lectura sin pagarla dos veces.
6. **Tope de gasto** (RNF-23): cada lectura guarda su costo (ADR-0024); antes de leer se compara el
   gasto del mes con el tope de Administración; al 80 % la pantalla de lectura lo avisa; al 100 % la pantalla ofrece
   la carga a mano.
7. **Privacidad:** solo planes en los que el proveedor **no use los datos para entrenar** (en varios
   planes gratuitos sí los usa); se verifica en las condiciones de la opción elegida.

## Justificación
- **Costo y calidad:** la elección sale de números con fotos del local; entre las que leen bien, la
  más barata.
- **Agentes y KISS:** un módulo, un esquema por documento, sin SDK; dos pedidos solo si ahorran.
- **Batería y datos:** la foto ya viaja achicada; una sola subida por lectura.

## Lo que se pierde
- La prueba requiere que el responsable cargue lo correcto de 20 fotos (una vez).
- Depende de internet y del proveedor; sin conexión, la carga es a mano.
- El precio por lotes no se usa: la lectura tiene que volver mientras el empleado espera.
- **Se revisa si** `ai.spendMonth` > 80 %, `ai.correctedShare` > 30 % o `time.photoRead` pasa su umbral.
