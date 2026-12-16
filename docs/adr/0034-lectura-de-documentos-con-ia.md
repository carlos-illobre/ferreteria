# ADR-0034 — Lectura de documentos con IA: proveedor elegido por una prueba con fotos reales

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-CO-02, RF-CO-03, RF-CO-04, RF-VE-05, RF-RE-03; RNF-11, RNF-22, RNF-23
- **Reemplaza:** ADR-0004 (preliminar)

## Contexto
ADR-0004 decidió leer remitos con un modelo con visión. Hoy son **cuatro documentos**: remito, factura
de proveedor, hoja del cuaderno (manuscrita) y comprobante de costo fijo. El responsable se inclina por
**Gemini** y acepta mandar esas fotos al proveedor (RNF-22). Tope de USD 10 por mes (RNF-23).
Supuestos (RNF-20): `photos.perDay` = 10, `time.photoRead` < 15 s, `ai.spendMonth` ≤ USD 10,
`ai.correctedShare` < 30 %.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Modelo con visión vía API, elegido por prueba** (candidatos: Gemini Flash y Flash-Lite, Claude Haiku, GPT mini, en sus versiones vigentes) | Lee fotos torcidas y letra a mano; respuesta con esquema fijo | Costo por foto; depende de internet y de un tercero |
| Servicios de documentos (Document AI, Textract) | Buenos en facturas impresas | Malos con el cuaderno manuscrito; más integración |
| OCR local (Tesseract) + reglas | Sin costo por foto | Poca precisión con fotos de celular y manuscritos; reglas por proveedor |
| Elegir Gemini sin probar | Rápido | No se sabe si lee bien el cuaderno ni cuánto cuesta de verdad |

## Decisión
1. **Prueba antes de elegir** (`tools/ai-benchmark/`, se corre una vez y cuando salga un modelo nuevo):
   - 20 fotos reales: 6 remitos, 6 facturas, 4 hojas del cuaderno, 4 comprobantes, sacadas con el
     celular del local y achicadas como en producción (ADR-0026). No se suben al repositorio (tienen
     datos comerciales): quedan en la máquina de quien corre la prueba;
   - lo correcto de cada foto lo carga el responsable una vez (planilla de respuestas);
   - cada candidato recibe el mismo pedido y el mismo esquema;
   - se mide: aciertos por campo (proveedor, número, fecha, total, vencimiento) y por renglón (código,
     cantidad, precio), por separado en impresos y manuscritos; costo por foto; p95 de tiempo.
   - **Gana** el más barato que logre ≥ 95 % de campos y ≥ 90 % de renglones en impresos, ≥ 85 % de
     renglones en el cuaderno y p95 < 15 s. Con empate, **Gemini** (preferencia del responsable).
2. **Integración:** un módulo `src/backend/reading/` con una función `readDocument(kind, image)` que
   llama al proveedor elegido por su API REST con `fetch` (sin SDK). Cambiar de proveedor es cambiar ese
   archivo; los adaptadores de varios proveedores viven solo en la herramienta de prueba.
3. **Esquema:** uno por tipo de documento, en Valibot (ADR-0028), en `src/shared/<feature>/`. De ahí
   sale el JSON Schema que se le pasa al modelo y la validación de la respuesta: un solo lugar.
4. **Vinculación con el catálogo** (en el servidor, sin IA): por código del proveedor, después por código
   de barras, después por parecido del texto normalizado entre los productos de ese proveedor. Cada
   renglón vuelve con su confianza; la pantalla marca lo dudoso. **Nunca entra stock sin la
   confirmación del usuario.**
5. **Pedido síncrono** con hasta 30 s de espera y clave de idempotencia: si la red se corta, el
   reintento recibe la misma lectura sin pagarla dos veces.
6. **Tope de gasto** (RNF-23): cada lectura guarda su costo (ADR-0024); antes de leer se compara el
   gasto del mes con el tope de Administración; al 80 % se avisa por correo; al 100 % la pantalla ofrece
   la carga a mano.
7. **Privacidad:** solo el **nivel pago** de la API del proveedor (en el gratuito de Gemini, Google puede
   usar los datos para mejorar sus productos).

## Justificación
- **Calidad y costo:** la elección sale de números con fotos del local, no de preferencias.
- **Agentes y KISS:** un módulo, un esquema por documento, sin SDK.
- **Batería y datos:** la foto ya viaja achicada; una sola subida por lectura.

## Lo que se pierde
- La prueba requiere que el responsable cargue lo correcto de 20 fotos (una vez).
- Depende de internet y del proveedor; sin conexión, la carga es a mano.
- **Se revisa si** `ai.spendMonth` > 80 %, `ai.correctedShare` > 30 % o `time.photoRead` pasa su umbral.
