# ADR-0028 — API: Hono, un pedido por pantalla y uno por acción, validada con Valibot

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-GE-01 a RF-GE-05, RF-US-10; RNF-11, RNF-13, RNF-14, RNF-17, RNF-27, RNF-29; ADR-0008, ADR-0019, ADR-0020,
  ADR-0027

## Contexto
Los 18 `api.ts` del frontend ya tienen la forma del contrato: una función que trae lo que la pantalla
necesita (`getSellData`) y una por acción (`saveCharge`). Falta el servidor HTTP, el formato, la
validación, la compresión, cómo no repetir un cobro con una red inestable y cómo se ven los errores.
Supuestos (RNF-20): `time.screenOpen` < 1 s (wifi) / < 2 s (4G), `time.save` < 1 s,
`data.cellularPerMonth` < 100 MB, `sales.linesPerSale` = 7.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Servidor HTTP | **Hono** | Chico, tipado, estándar web (`Request`/`Response`); una ruta se entiende en un archivo | Ecosistema menor que Express |
| | Fastify | Rápido, validación por esquema | Plugins y decoradores: más convenciones implícitas |
| | Express | El más conocido | Sin tipos propios; API vieja |
| | `node:http` | Cero dependencias | Ruteo, cookies y errores a mano |
| Forma | **Un pedido por pantalla + uno por acción** | Igual que los `api.ts` aprobados; un viaje por pantalla | Los pedidos quedan atados a las pantallas |
| | REST por recurso | Genérico | Varias idas y vueltas por pantalla en 4G |
| | GraphQL / tRPC | Flexible / tipado de punta a punta | Librerías en los dos lados, más magia, más peso en el cliente |
| Formato | **JSON comprimido** | Sin herramientas; legible en las pruebas | Algo más grande que binario |
| | MessagePack / Protobuf | Más chico | Librería y esquemas extra; la compresión ya acerca el tamaño |
| Validación | **Valibot** | El esquema da el tipo y la validación en un lugar; muy liviano; genera JSON Schema (ADR-0034) | Menos conocido que Zod |
| | Zod | El más conocido | Más pesado si se usa en el cliente |

## Decisión
1. **Hono** en Node. Rutas en `src/backend/<feature>/routes.ts`.
2. **Pedidos:**
   - lectura de pantalla: `GET /api/<feature>/<pantalla>` → el tipo `XData` de
     `src/shared/<feature>/types.ts`;
   - acción: `POST /api/<feature>/<acción>` con la **intención** del usuario («cobrar esta venta con este
     medio»), no el estado calculado. El servidor recalcula con las reglas de `src/shared` y devuelve el
     resultado.
3. **Validación:** cada cuerpo y parámetro se valida con un esquema **Valibot** en
   `src/shared/<feature>/schemas.ts`; el tipo de TypeScript se deduce del esquema. El cliente no valida
   contra el esquema salvo en formularios donde ya hace falta.
4. **Compresión:** la aplicación comprime el JSON con gzip, salvo lo que puede llevar un secreto (ADR-0068 §3); los archivos
   estáticos van ya comprimidos con brotli desde el build.
5. **Caché:** ninguna respuesta de la API se guarda en el navegador (`Cache-Control: private, no-store`,
   RNF-29): tienen costos, clientes y deudas, y quedarían en el disco después de «Salir». El catálogo, lo único
   grande, ya vive en el dispositivo y baja solo lo que cambió (ADR-0029); las demás lecturas son JSON chico y
   comprimido.
6. **Idempotencia:** toda acción lleva `Idempotency-Key` (la genera `api.ts`). El servidor guarda la
   respuesta 24 h; un reintento con la misma clave recibe la misma respuesta sin repetir la operación.
   La clave queda atada a su usuario, su método y su ruta: la misma clave en otra acción se rechaza con
   `422` (`idempotency_key_reused`) y esa acción no corre.
   **«Reintentar» no repite nada:** todos los intentos de una acción llevan la misma clave mientras no se sepa si alguno llegó
   (`src/modules/ui-kit/client/ui/Toast/sameKey.ts`). Si el servidor contestó que no la hizo, el siguiente es otro intento, con
   otra clave: también guarda las negativas, y con la misma contestaría siempre que no. Un
   error del servidor (500), o un rechazo de antes de mirar la clave (la sesión, otra cuenta, la versión), dice solo que ese intento no hizo nada: si de uno anterior no se supo, la clave sigue siendo la misma,
   o podría hacerse dos veces. Las acciones que mandan un valor entero
   no la necesitan; Una respuesta que llega cortada es «no se sabe», aunque diga 200. `src/frontend/app/everyActionKeyed.test.ts` las nombra y falla con una acción nueva sin clave.
7. **Errores:** un solo formato `{ code, message }` con el estado HTTP. Cuatro estados en el cliente, con
   diseño propio que se muestra antes al responsable (RNF-02): no se pudo cargar (con «Reintentar»), no
   se pudo guardar (aviso que no pierde lo cargado), sesión vencida (ingreso encima de la pantalla) y sin
   conexión (RF-GE-01 a RF-GE-03, RF-US-10).
   `useLoaded` suma el error.
8. **Cliente HTTP:** una función en `src/frontend/lib/http/` que agrega la clave de idempotencia, la
   versión de la aplicación y las métricas de ADR-0024; los `api.ts` cambian solo su cuerpo.

## Justificación
- **Datos y velocidad:** un viaje por pantalla; JSON comprimido; ninguna librería nueva en el
  cliente. Comprimir gasta CPU del servidor a cambio de datos móviles: datos (criterio 2) va antes que
  CPU (7).
- **Agentes:** un caso de uso = su `routes.ts`, sus esquemas y sus tipos, con los mismos nombres que la
  pantalla; nada generado.
- **KISS:** los `api.ts` aprobados ya son el contrato.

## Lo que se pierde
- Una pantalla nueva necesita su pedido nuevo (no hay consultas genéricas).

## Se revisa si
`time.screenOpen` o `time.save` pasan su umbral por el tamaño de las respuestas, o
`data.cellularPerMonth` > 100 MB.
