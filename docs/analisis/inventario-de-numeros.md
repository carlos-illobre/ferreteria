# Inventario de los números fijos del código

Primer paso de la ampliación «Todo número se configura en Administración»
([ampliaciones.md](../plan/ampliaciones.md) §3; RF-CF-03, RF-CF-17;
[ADR-0049](../adr/0049-secretos-y-numeros-desde-administracion.md) §6). Lista los números de `src/` y `deploy/` que
cambian cómo se comporta la aplicación, leídos en el código. El responsable lo aprueba antes de construir.

- **Qué queda afuera:** tamaños de pantalla y CSS; duraciones de animaciones y avisos que solo se ven; códigos HTTP,
  formatos de UUID, QR, CUIT, gzip o zip y parámetros criptográficos de un estándar; unidades de guardado (centavos,
  milésimas, diez milésimas, ADR-0023); textos de fechas («Hace N días»); los números de un formato de proveedor
  dentro de su parser; sumar «uno más» a un pedido; datos de prueba, semillas y pruebas.
- **Valor inicial:** el de hoy en todos los casos. Es una recomendación que el administrador cambia; no es una
  decisión del responsable.
- **Clases:** **negocio** (permiso «Parámetros», `params.edit`, con su rango); **seguridad** (mínimo y máximo fijos en
  el código, permiso exclusivo, confirmación y aviso de «Avisos por permiso» a todos los que tienen ese permiso);
  **técnico (no se expone)** (mostrarlo abre un hueco o no le dice nada a quien administra el local).
- **«dudoso»:** número cuya inclusión o clase no es evidente; se lista igual.
- **Permiso nuevo propuesto** (formato de [permisos.md](../requerimientos/permisos.md)): pantalla Administración (P-16),
  después de `fixed.removeAccount`; id `security.limits`; nombre «Números de seguridad»; qué deja hacer: «Cambiar,
  dentro de sus límites, los números que protegen el ingreso y los datos: cuánto duran las sesiones, la confirmación y
  los códigos del QR, los intentos de ingreso, los tamaños máximos y cuántos días se ven los avisos.»; necesita: —;
  **exclusivo** (pide confirmar, RF-US-29). Lo usan los números de seguridad que no tienen pantalla ni permiso propio
  ([Q-121](preguntas-pendientes.md)).
- **Hoy:** los parámetros de Administración ([`paramCatalog.ts`](../../src/shared/admin/paramCatalog.ts)) tienen
  inicial y, casi todos, mínimo; **ninguno tiene máximo** (el pedido los acota a ±1e9,
  `src/shared/admin/schemas.ts:18`). Cada fila de negocio ya existente propone su máximo.

## 1. Parámetros del negocio (permiso «Parámetros»)

En el orden de los grupos de hoy ([`paramGroups.ts`](../../src/shared/admin/paramGroups.ts)); lo nuevo entra en su
grupo. «Ya está» = campo en Administración hoy.

### Precios

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Cinco % de ganancia que ofrece Vender (RF-PR-02) | `src/shared/admin/paramCatalog.ts:6-10` | 300, 200, 100, 50, 25 % | negocio: precio de venta | 0 – 1000 %: más que diez veces el costo es un error de tipeo | Ya está (sin máximo) |
| Múltiplo de redondeo del total (RF-PR-07) | `paramCatalog.ts:12` | $ 1000 | negocio: cómo se cobra | 0 – 10 000 $: 0 no redondea; más arriba el recargo deja de ser chico | Ya está (sin máximo) |
| Diferencia del precio a mano que abre anomalía (RF-PR-10) | `paramCatalog.ts:14` | 30 % | negocio: umbral de aviso | 0 – 100 % | Ya está (sin máximo) |

### Ventas

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Recargo o descuento de cada medio de pago (RF-PR-11) | `paramCatalog.ts:16-21` | 0, 0, 0, 0, 10 (crédito), 0 % | negocio | −50 – 50 %: hoy no tiene mínimo ni máximo | Ya está (sin límites) |
| Paso de venta del metro, kilo y litro (RF-VE-07) | `paramCatalog.ts:23-25` | 0,5 m · 0,1 kg · 0,5 l | negocio | 0,01 – 10: un paso 0 (hoy permitido) no avanza | Ya está (sin máximo) |
| Días atrás para cargar ventas en papel (RF-VE-05) | `paramCatalog.ts:27` | 7 días | negocio | 0 – 60 días: más atrás ya no es un cuaderno pendiente | Ya está (sin máximo) |
| Ventana de «Deshacer»: lo que tarda en salir una venta, cobro o baja (RNF-08, RF-GE-05) | `src/frontend/lib/ui/Toast/sendWithUndo.ts:8` y el aviso que lo ofrece, `src/frontend/lib/ui/Toast/showToast.ts:13` | 5 s | negocio: cuánto tiempo hay para arrepentirse | 3 – 15 s: menos no da a tocar; más demora lo guardado; la aprobación del precio (10 min, §4) siempre lo cubre | Nuevo |
| Horas del tramo «más vendido» de Ventas del día (RF-VE-12) | `src/backend/sales/hourSales.ts:7` | 3 h | negocio (dudoso: es lo que dice la pantalla) | 1 – 6 h | Nuevo |

### Stock

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Días de ventas que mira el avance del inventario (RF-IN-10) | `paramCatalog.ts:29` | 30 días | negocio | 1 – 365 días: con 0 (hoy permitido) no hay ventas que mirar | Ya está (sin máximo) |
| Diferencia de conteo que abre anomalía (RF-AN-03) | `paramCatalog.ts:32` | 1 un. | negocio | 0 – 1000 un. | Ya está (sin máximo) |

### Compras

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Diferencia de precio en factura que abre anomalía (RF-AN-03) | `paramCatalog.ts:33` | 2 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Días pasada la fecha esperada para que un pedido esté atrasado (RF-AN-03) | `paramCatalog.ts:34` | 2 días | negocio | 0 – 60 días | Ya está (sin máximo) |
| Días en que se espera un pedido nuevo: el borrador, la fecha que propone el calendario y su atajo «En 3 días» (CU-12) | `src/backend/orders/supplierDraft.ts:42`, `src/frontend/features/orders/components/BoardLayers.tsx:32`, `src/frontend/features/orders/arrivalQuick.ts:8` | 3 días | negocio: lo que tarda un proveedor | 1 – 60 días; el atajo dice el número | Nuevo |
| IVA de los pedidos: «Total con IVA» (CU-12) | `src/shared/orders/orderTotals.ts:14` | 21 % | negocio: la tasa la cambia la ley | 0 – 50 % | Nuevo |
| Días antes del vencimiento en que una factura se marca «por vencer» (RF-CO-04) | `src/frontend/features/invoices/components/DuePill.tsx:32` | 3 días | negocio | 0 – 30 días | Nuevo |
| Parecido mínimo para vincular una línea del remito con un producto (ADR-0034 §4, RF-CO-08) | `src/backend/receive/productMatch.ts:22` | 60 % de las palabras | negocio (dudoso): con menos vincula mal; con más crea más productos provisorios | 30 – 90 % | Nuevo |

### Lectura de fotos (IA)

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Tope de gasto mensual en IA (RNF-23) | `paramCatalog.ts:40` | US$ 10 | negocio: plata del local; el máximo frena una sesión robada | 0 – 100 US$ | Ya está, en «Compras» (sin máximo) |
| Parte del tope en que el recuadro de la foto avisa (RF-GE-08) | `src/backend/reading/monthSpend.ts:23` (y el texto de `paramGroups.ts:85`) | 80 % | negocio | 50 – 95 % | Nuevo |
| Segundos que espera la lectura de una foto (RF-GE-09) | `src/backend/reading/readDocument.ts:11` (y el texto del error, :30) | 30 s | negocio: espera del empleado contra un proveedor lento | 10 – 120 s | Nuevo |
| Días que se guarda la foto de una lectura sin confirmar (RF-GE-07, ADR-0026 §2) | `src/backend/reading/deleteAbandoned.ts:9` | 7 días | negocio: cuánto se guarda una foto de un documento | 1 – 30 días | Nuevo |
| Fotos de ejemplo que se guardan para probar un proveedor de IA: remitos, facturas, hojas del cuaderno, comprobantes (RF-GE-10) | `src/backend/reading/keepExample.ts:12-17` | 6, 6, 4, 4 (20 en total abren la anomalía) | negocio | 1 – 20 cada uno | Nuevo |

### Avisos (anomalías de listas y ventas)

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Aumento promedio de costo de un proveedor que abre anomalía (RF-AN-03) | `paramCatalog.ts:35` | 15 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Venta por debajo del costo que abre anomalía (RF-AN-03) | `paramCatalog.ts:36` | 0 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Filas sin leer de una lista que abren anomalía (RF-AN-03) | `paramCatalog.ts:37` | 5 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Precio simbólico: menos que esto se importa como no vendible (RF-LP-14) | `paramCatalog.ts:38` | $ 1 | negocio | 0 – 1000 $ | Ya está (sin máximo) |

## 2. Números de seguridad (permiso exclusivo, confirmación y aviso)

Con `security.limits` salvo donde se dice otro. Un número guardado en la memoria del proceso (códigos, desafíos,
intentos) rige para lo que se crea después del cambio.

### Ingreso y sesiones

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Segundos que dura el QR de la computadora, y otros tantos después de leído (RF-US-02, RF-US-09) | `src/backend/login/computerCodes.ts:14`, `src/frontend/features/login/components/useComputerCode.ts:9` | 60 s | seguridad: un código vivo más tiempo es más fácil de usar por otro | 30 – 300 s | **Ya está en «Parámetros» («Vencimiento del QR», `paramCatalog.ts:42`) pero no hace nada:** el servidor y la pantalla usan su 60 fijo ([Q-120](preguntas-pendientes.md)) |
| Códigos vivos por red (ADR-0043 §5) | `computerCodes.ts:18` | 10 | seguridad: impide gastar los códigos de todos sin sesión | 3 – 50 | Nuevo |
| Códigos vivos en total (ADR-0043 §5) | `computerCodes.ts:19` | 1000 | seguridad: acota la memoria | 100 – 10 000 | Nuevo |
| Intentos fallidos de ingreso por IP antes de cortar (ADR-0031 §8) | `src/backend/login/attempts.ts:8` | 10 | seguridad | 3 – 50 | Nuevo |
| Minutos de la ventana de esos intentos | `attempts.ts:9` | 15 min | seguridad | 5 – 60 min | Nuevo |
| Días que dura la sesión del celular (cookie incluida) (RF-US-05) | `src/backend/login/startSession.ts:16`, :50 | 30 días | seguridad: una cookie copiada sirve ese tiempo | 1 – 90 días | Nuevo ([Q-125](preguntas-pendientes.md)) |
| Días máximos de la sesión de la computadora (RF-US-09) | `startSession.ts:16` | 7 días | seguridad | 1 – 30 días | Nuevo ([Q-125](preguntas-pendientes.md)) |
| Hora hasta la que queda desbloqueado el celular (RF-US-09) | `src/backend/login/endOfDay.ts:5` | 23:59 del día comercial | seguridad (dudoso: hoy es «la huella del día», no un número) | 12:00 – 23:59: nunca pasa al día siguiente | Nuevo |
| Minutos de la confirmación de quién actúa (RF-US-29, ADR-0047 §8) | `src/backend/login/confirmSession.ts:11` | 5 min | seguridad | 1 – 15 min: una confirmación larga es lo que ADR-0049 quiere impedir | Nuevo |
| Minutos de la prueba reciente para registrar una huella (RF-US-33) | `src/backend/login/freshProof.ts:9` | 10 min | seguridad | 2 – 30 min | Nuevo |
| Minutos que vive un desafío de la huella (ADR-0031 §3) | `src/backend/login/challenges.ts:3` | 5 min | seguridad: acota la repetición de una respuesta | 1 – 10 min | Nuevo |
| Minutos para volver de Google al entrar o confirmar (cookie del estado) | `src/backend/login/googleSignIn.ts:29`, `src/backend/login/googleConfirm.ts:35` | 10 min | seguridad | 2 – 15 min | Nuevo |
| Segundos en que Google tiene que haber pedido la cuenta para confirmar («de este minuto») | `src/backend/login/google.ts:39` | 60 s | seguridad | 30 – 300 s | Nuevo |

### Tamaños de lo que se recibe

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Tamaño máximo de un pedido común (ADR-0043 §5) | `src/backend/app/requestBodyLimit.ts:13` (Caddy, `deploy/site.caddy:47`) | 100 KB | seguridad | 32 – 100 KB: Caddy corta antes ([Q-123](preguntas-pendientes.md)) | Nuevo |
| Tamaño máximo de una foto (ya achicada a WebP) | `src/backend/app/fileKinds.ts:13` (`site.caddy:41`) | 5 MB | seguridad | 1 – 5 MB, ídem | Nuevo |
| Tamaño máximo de una planilla (.xlsx, .xls, .csv) | `fileKinds.ts:19`, :24, :30 (`site.caddy:44`) | 20 MB | seguridad | 2 – 20 MB, ídem | Nuevo |
| Lo máximo que puede desarmarse una planilla .xlsx (RNF-30) | `src/backend/app/sheetLimits.ts:14` | 50 MB | seguridad: frena una bomba zip | 10 – 100 MB | Nuevo |
| Veces el tamaño del archivo que puede desarmarse | `sheetLimits.ts:15` | 100 | seguridad | 20 – 200 | Nuevo |
| Memoria del lector de planillas | `sheetLimits.ts:16` | 256 MB | seguridad: no deja sin memoria al contenedor (768 MB, §5) | 128 – 384 MB | Nuevo |
| Segundos del lector de planillas | `sheetLimits.ts:17` | 30 s | seguridad | 10 – 120 s | Nuevo |
| Filas máximas de una planilla | `sheetLimits.ts:18` | 100 000 | seguridad (RNF-20: hasta 50 000 productos) | 10 000 – 200 000 | Nuevo |
| Filas por hoja de la muestra anonimizada que va al *issue* público (RF-LP-02, RF-LP-17) | `src/backend/anomalies/anonymizeSheet.ts:11` | 50 | seguridad (dudoso): cuánto de una planilla de terceros se publica | 10 – 50: solo puede bajar | Nuevo |

### Roles y avisos

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Roles en total (RF-US-26) | `src/modules/access/server/defaultAccessLimits.ts:4`, `src/shared/roles/roleLimits.ts:6` | 100 | seguridad: acota lo que crea una sesión | 10 – 500 | Nuevo; ADR-0047 §2 hoy dice que no se exponen |
| Roles por persona (RF-US-26) | `defaultAccessLimits.ts:4`, `roleLimits.ts:7` | 50 | seguridad | 5 – 100 | Nuevo; ídem |
| Días que se ve un aviso de «Avisos por permiso» (ADR-0047 §9) | `src/shared/notices/noticeDays.ts:3` | 7 días | seguridad: acortarlo esconde lo que hizo una sesión robada | 1 – 60 días (los fija ampliaciones.md) | Se guarda en la tabla de ajustes; **sin campo** |

## 3. Los que crean otras tarjetas o ampliaciones

No se duplican: cada una los declara con su inicial, sus límites y su permiso.

| Números | Quién los crea |
|---|---|
| Los 17 ajustes de las copias de seguridad (ADR-0048 §8) y los demás números de las copias (reintentos, esperas, partes de la subida, vigencia del estado de conectar) | Lo crea C5 (`src/shared/backup/`, `backups.manage`) |
| Horario del local | Lo crea C6 |
| Tiempo máximo de la prueba de un secreto | Lo crea T1 (`src/shared/secrets/`) |
| Diagramas: tamaño, elementos, lugar total y versiones (RF-PN-13) | Los prevé la ampliación 4, todavía sin código |
| Años que se guarda la actividad (RF-AU-15) | Los prevé la auditoría (ADR-0050), todavía sin código |
| Topes de los reportes de errores de pantalla (ADR-0052 §5) | Los prevé «Anomalías por permiso» (`anomalies.security`), todavía sin código |

## 4. Técnicos (no se exponen)

| Número | Dónde | Hoy | Por qué no se expone |
|---|---|---|---|
| Horas que se guarda la respuesta de un pedido repetido (Idempotency-Key, ADR-0028 §6) | `src/backend/app/idempotency.ts:14` | 24 h | Corrección de los reintentos; menos repetiría una venta |
| Minutos que vale la aprobación del precio al cobrar (RF-PR-13) | `src/backend/sell/priceApproval.ts:10` | 10 min | Se deriva de «Deshacer» más «Reintentar»; dudoso: si «Deshacer» sube, tiene que seguir cubriéndolo |
| Segundos entre latidos del tiempo real (ADR-0030 §1) | `src/backend/app/events.ts:35` | 50 s | Lo pide la red móvil, no el negocio |
| Horas que se guarda una foto subida y nunca usada (RNF-27) | `src/backend/daily/unusedImages.ts:9` | 24 h | Tiene que superar el tiempo entre subir y guardar |
| Partes de 500 en las consultas | `src/backend/app/imagesInUse.ts:8`, `src/backend/lists/applyList.ts:45`, `src/backend/lists/saveImport.ts:23` | 500 | Límite de valores de SQLite |
| Espera de la base ocupada | `src/backend/db/dialect.ts:53` | 5000 ms | Corrección de SQLite con dos escrituras |
| Direcciones recordadas antes de limpiar los intentos | `src/backend/login/attempts.ts:11` | 1000 | Limpieza de memoria |
| Ventana de dispositivos a la vez y hora de las métricas (ADR-0024) | `src/backend/app/metrics.ts:30`, `src/backend/app/hourlyMetrics.ts:8` | 5 min, 1 h | Definición de los indicadores de RNF-20 |
| Bytes de muestras en `X-Metrics` | `src/frontend/lib/http/httpMetrics.ts:5` | 200 | Tamaño de una cabecera |
| Segundos que espera a GitHub | `src/backend/app/githubIssues.ts:38` | 30 s | Nadie espera en pantalla: lo pide una anomalía |
| Caracteres del cuerpo del *issue* y del nombre de la muestra | `src/backend/anomalies/parserIssue.ts:15`, `src/backend/anomalies/sampleName.ts:9` | 65 000, 100 | Límite de GitHub y del título |
| Menos de medio peso queda pagado | `src/shared/customers/isPurchasePaid.ts:5` | $ 0,50 | Los montos se escriben al peso |
| Tamaño y calidad de las fotos al achicarlas (ADR-0026 §1) | `src/frontend/lib/image/imageSizes.ts:9-15` | 800, 160, 320, 1600, 1366 px | Dudoso: van atados a los 5 MB y a la lectura de IA; nadie del local los puede juzgar |
| Cada cuánto mira la cámara un código | `src/frontend/domain/BarcodeScanner/useBarcodeReader.ts:7` | 100 ms | Batería contra rapidez (ADR-0035) |
| Segundos para volver a pedir un QR sin conexión | `useComputerCode.ts:12` | 5 s | Reintento de red |
| Cifras del teclado de Inventario | `src/frontend/features/count/typeKey.ts:4` | 6 | Sigue al máximo del esquema (999 999) |
| Huso horario del local | `endOfDay.ts:5`, `src/backend/sales/openCash.ts:13` | UTC−3 | Dudoso: Argentina sin horario de verano (ADR-0023 §5) |
| Cuántos muestra una pantalla: sugeridos para contar 3, subas del resumen 4, más vendidos 6, líneas de una tarjeta de pedido 2, sugerencias por proveedor 3, filas de la pregunta del IVA 3, cambios del historial 100, meses de la ficha 6 y 12, meses de lo cobrado 6, filtro de anomalías «7 días» | `src/backend/count/countScreen.ts:19`, `src/backend/lists/listsData.ts:15`, `src/backend/reports/db/topSoldOf.ts:7`, `src/frontend/features/orders/components/OrderBoardCard.tsx:17`, `src/frontend/features/orders/components/SuggestionGroup.tsx:17`, `src/backend/lists/vatQuestion.ts:12`, `src/frontend/features/price-history/createHistory.ts:26`, `src/frontend/features/product/createProductRecord.ts:7`, `src/backend/product/monthPrices.ts:24`, `src/backend/customers/lastSixMonths.ts:5`, `src/frontend/features/anomalies/createAnomalies.ts:9` | — | Dudoso: son parte del diseño aprobado (Constitución 2.1.2) |
| Topes de formato de cada pedido (RNF-30): largo de cada texto, elementos de cada lista y montos y cantidades máximos | `src/shared/*/schemas.ts`, `src/shared/bounds/`, `src/modules/access/shared/roleSchemas.ts:5-15` (nombre de rol 40, descripción 200) | 20 a 20 000 caracteres; 20 a 500 elementos; hasta 1e9 | Formato, como en RF-PN-13; incluye los largos de roles de ADR-0047 §2 ([Q-122](preguntas-pendientes.md)) |

## 5. Despliegue (no se exponen)

Viven en `deploy/`, fuera del contenedor, que nunca los puede escribir (ADR-0049 §5). Cambian volviendo a correr el
instalador ([Q-124](preguntas-pendientes.md)).

| Número | Dónde | Hoy |
|---|---|---|
| Memoria y CPU del contenedor (ADR-0032 §3) | `deploy/app.conf:32-33` | 768 MB, 1 CPU |
| Tamaño máximo de la imagen | `app.conf:36` | 250 MB |
| Registros del contenedor | `deploy/app.container:28` | 30 MB |
| Espera del arranque del servicio y del despliegue | `app.container:34`, `deploy/deploy.service:15` | 120 s, 15 min |
| Espera de la versión nueva al cambiar, entre despliegues y copias de la base que se guardan | `deploy/switch.sh:53-56`, :33, :34 | 60 × 2 s, 60 s, 5 |
| Espera de otro despliegue en curso, de la salud y de la base | `switch.sh:181`, :45, :71 (`deploy/data-copy.sh:34`) | 900 s, 5 s, 30 s |
| Escucha del aviso de despliegue: línea máxima, corte sin datos, reinicio, memoria y tareas | `deploy/ntfy-listen.sh:18`, :68; `deploy/listen.service:12-17` | 4096 bytes, 120 s, 10 s, 32 MB, 16 |
| Tamaños máximos en Caddy (los mismos del servidor, §2) | `deploy/site.caddy:41-47` | 5 MiB, 20 MiB, 100 KiB |
| HSTS | `site.caddy:7` | 1 año |
| Salud de la imagen fuera de Podman | `deploy/Dockerfile:59` | 30 s, 3 s, 20 s, 3 intentos |

## Cómo los muestra Administración

La tarjeta «Parámetros» sigue con sus grupos de hoy (Precios, Ventas, Stock, Compras, Avisos, Costos fijos) y suma
cada número nuevo en el suyo, con un grupo propio «Lectura de fotos» que se lleva el tope de IA; los números que también
usa una pantalla (la ventana de «Deshacer», los días del pedido, el IVA, «por vencer») le llegan con sus datos, como
hoy `paperDays`. Debajo, una tarjeta «Números de seguridad», solo para quien tiene `security.limits`, con tres grupos:
Ingreso y sesiones, Tamaños de lo que se recibe, Roles y avisos; arriba de ella, sus avisos. Las copias, los secretos,
los procesos, la actividad y los topes de errores quedan en la pantalla de cada uno. Hoy el SuperAdministrador ve en
Administración solo la lista de correos (permisos.md): pasa a ver también esta tarjeta. El diseño de la pantalla es
una tarjeta propia del plan.

## Cuántos son

| Área | Negocio | Seguridad | Técnico |
|---|---|---|---|
| Precios | 7 (3 filas) | — | — |
| Ventas | 12 (5 filas) | — | — |
| Stock | 2 | — | — |
| Compras | 6 | — | — |
| Lectura de fotos | 8 (5 filas) | — | — |
| Avisos | 4 | — | — |
| Ingreso y sesiones | — | 13 | — |
| Tamaños | — | 9 | — |
| Roles y avisos | — | 3 | — |
| Técnicos (§4) | — | — | 19 filas |
| Despliegue (§5) | — | — | 10 filas |

Números de negocio: 39 (26 ya están en Administración, 13 nuevos). De seguridad: 25 (uno, el QR, ya está como
parámetro; `noticeDays` se guarda sin campo; 23 nuevos). Puntos abiertos: Q-120 a Q-125.
