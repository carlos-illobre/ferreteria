# Inventario de los números fijos del código

Primer paso de la ampliación «Todo número se configura en Administración»
([ampliaciones.md](../plan/ampliaciones.md) §2; RF-CF-03, RF-CF-17;
[ADR-0049](../adr/0049-secretos-y-numeros-desde-administracion.md) §6). Lista los números de `src/` y `deploy/` que
cambian cómo se comporta la aplicación, leídos en el código. El responsable lo aprueba antes de construir.

- **Qué queda afuera:** tamaños de pantalla y CSS; duraciones de animaciones y avisos que solo se ven; códigos HTTP,
  formatos de UUID, QR, CUIT, gzip o zip y parámetros criptográficos de un estándar; unidades de guardado (centavos,
  milésimas, diez milésimas, ADR-0023); textos de fechas («Hace N días»); los números de un formato de proveedor
  dentro de su receta o su parser; sumar «uno más» a un pedido; datos de prueba, semillas y pruebas.
- **Valor inicial:** en los del negocio, el de hoy. Es una recomendación que el administrador cambia; no es una
  decisión del responsable.
- **Clases:**
  - **negocio:** en Administración, con su permiso («Parámetros del negocio» o «Parámetros del sistema»), su mínimo y su máximo;
  - **seguridad:** debilitarlo pone en riesgo el acceso o los datos. **No se edita desde Administración:** vive en el
    archivo de configuración de seguridad del repositorio, `src/shared/security/securityLimits.ts`, y cambia por PR
    (RF-CF-17, ADR-0049 §6). Sin mínimo ni máximo: cada cambio pasa por la revisión. Pasarlos ahí es la tarjeta F1
    del [plan](../plan/construccion.md);
  - **técnico (no se expone):** queda en el código, porque no le dice nada a quien administra el local o es parte del
    diseño.
- **«dudoso»:** número cuya inclusión o clase no es evidente; se lista igual.
- **Hoy:** los parámetros de Administración ([`paramCatalog.ts`](../../src/shared/admin/paramCatalog.ts)) tienen
  inicial y, casi todos, mínimo; **ninguno tiene máximo** (el pedido los acota a ±1e9,
  `src/shared/admin/schemas.ts:18`). Cada fila de negocio ya existente propone su máximo.

## 1. Parámetros del negocio (permisos «Parámetros del negocio» y «Parámetros del sistema»)

En el orden de los grupos de hoy ([`paramGroups.ts`](../../src/shared/admin/paramGroups.ts)); lo nuevo entra en su
grupo. «Ya está» = campo en Administración hoy.

### Precios

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Cinco % de ganancia que ofrece Vender (RF-PR-02) | `src/shared/admin/paramCatalog.ts:6-10` | 300, 200, 100, 50, 25 % | negocio: precio de venta | 0 – 1000 %: más que diez veces el costo es un error de tipeo | Ya está (sin máximo) |
| IVA de los productos cuya lista no lo dice (RF-PR-16): precio, costo y pedidos | `paramCatalog.ts:13` | 21 % | negocio: la tasa la cambia la ley | 0 – 100 %, con dos decimales | Ya está |
| Múltiplo de redondeo del total (RF-PR-07) | `paramCatalog.ts:12` | $ 1000 | negocio: cómo se cobra | 0 – 10 000 $: 0 no redondea; más arriba el recargo deja de ser chico | Ya está (sin máximo) |
| Diferencia del precio a mano que abre anomalía (RF-PR-10) | `paramCatalog.ts:14` | 30 % | negocio: umbral de aviso | 0 – 100 % | Ya está (sin máximo) |

### Ventas

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Recargo o descuento de cada medio de pago (RF-PR-11) | `paramCatalog.ts:16-21` | 0, 0, 0, 0, 10 (crédito), 0 % | negocio | −50 – 50 %: hoy no tiene mínimo ni máximo | Ya está (sin límites) |
| Paso de venta del metro, kilo y litro (RF-VE-07) | `paramCatalog.ts:23-25` | 0,5 m · 0,1 kg · 0,5 l | negocio | 0,01 – 10: un paso 0 (hoy permitido) no avanza | Ya está (sin máximo) |
| Lo más que puede traer lo que dice la lista (RF-VE-18) | `src/shared/sell/saleContentMost.ts:2` | 100.000 m, kg o l | técnico: tope de lo escrito | — | Queda en el código |
| Días atrás para cargar ventas en papel (RF-VE-05) | `paramCatalog.ts:27` | 7 días | negocio | 0 – 60 días: más atrás ya no es un cuaderno pendiente | Ya está (sin máximo) |
| Ventana de «Deshacer»: lo que tarda en salir una venta, cobro o baja (RNF-08, RF-GE-05) | `src/modules/ui-kit/client/ui/Toast/sendWithUndo.ts:8` y el aviso que lo ofrece, `src/modules/ui-kit/client/ui/Toast/showToast.ts:13` | 5 s | negocio: cuánto tiempo hay para arrepentirse | 3 – 15 s: menos no da a tocar; más demora lo guardado; la aprobación del precio (10 min, §4) siempre lo cubre | Nuevo |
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
| Días antes del vencimiento en que una factura se marca «por vencer» (RF-CO-04) | `src/frontend/features/invoices/components/DuePill.tsx:32` | 3 días | negocio | 0 – 30 días | Nuevo |
| Parecido mínimo para vincular una línea del remito con un producto (ADR-0034 §4, RF-CO-08) | `src/backend/receive/productMatch.ts:22` | 60 % de las palabras | negocio (dudoso): con menos vincula mal; con más crea más productos provisorios | 30 – 90 % | Nuevo |

### Lectura de fotos (IA)

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Tope de gasto mensual en IA (RNF-23) | `paramCatalog.ts:40` | US$ 10 | negocio: plata del local; el máximo frena una sesión robada | 0 – 100 US$ | Ya está, en «Compras» (sin máximo) |
| Parte del tope en que el recuadro de la foto avisa (RF-GE-08) | `src/backend/reading/monthSpend.ts:23` (y el texto de `paramGroups.ts:85`) | 80 % | negocio | 50 – 95 % | Nuevo |
| Segundos que espera la lectura de una foto (RF-GE-09, ADR-0034 §5): la primera señal, o todo si no se ve en vivo; entre dos señales; todo, en vivo | `src/backend/reading/readingWaits.ts` | 30 s; 35 s; 90 s | negocio: espera del empleado contra un proveedor lento; los 35 s, técnico (el proveedor avisa cada 30 s) | 10 – 120 s | Nuevo |
| Segundos sin ninguna señal del servidor hasta que la pantalla deja de esperar una lectura en vivo (RF-GE-09, ADR-0034 §5) | `src/shared/reading/liveReadingWaits.ts` | 100 s | técnico: más que la lectura más larga que deja el servidor (90 s) | 95 – 130 s | Nuevo |
| Esperas para pedir otra vez una lectura que todavía sigue (ADR-0034 §9) | `src/frontend/domain/ReceiptUpload/liveReading.ts` | 5, 10, 25 y 55 s | técnico: cada una sube la foto de nuevo | — | No |
| Lo máximo que se lee de la respuesta en vivo del proveedor (RNF-30) | `src/backend/reading/sseData.ts` y `documentPreview.ts` | 8 MiB; 20.000 letras por elemento | técnico: formato | — | No |
| Espera antes del único reintento automático de una lectura saturada, y hasta cuándo se hace (ADR-0034 §5) | `src/backend/reading/readDocument.ts` | 2 s; en los primeros 15 s | técnico: dentro de la espera de la primera señal | — | No |
| Lo máximo que se aparta del tope por una lectura en curso (ADR-0034 §6) | `src/backend/reading/readerInUse.ts` (`mostTokens`) y `aiAdapter.ts` (`maxOutputTokens`) | 8000 tokens de entrada y 8192 de salida | técnico: con menos, el tope se puede pasar | — | No |
| Lo máximo que se conserva de lo leído (ADR-0034 §3, RNF-30) | `src/shared/reading/readingLimits.ts` | 200 renglones; 60 a 500 letras | técnico: formato | — | No |
| Desde cuándo una lista leída deja dudas (RF-LP-20, RF-LP-21): productos mínimos, los que siguen, los que bajan, cambio normal, filas juntas, faltantes seguidos | `src/backend/lists/importRules.ts` | 10; 80 %; 50 %; 50 %; 3; 5 | técnico: van juntos y equivocarse solo pregunta de más | — | No |
| Causas distintas hasta las que se pregunta (RF-LP-21) | `src/backend/lists/importRules.ts` | 10 | negocio: un cuestionario largo se contesta sin leer | 5 – 20 | Nuevo |
| Qué parte de una columna tiene que ser igual para notar una fila corrida, y cuántos textos prueban cómo escribe los decimales (ADR-0067 §5) | `src/backend/lists/recipe/oddRows.ts`, `provedDecimal.ts` | 95 % de 15 filas; 3 | técnico | — | No |
| Respuestas de la IA por receta y por planilla, y preguntas que puede hacer (ADR-0067 §8) | `src/backend/lists/writer/writeRecipe.ts`, `writerAnswer.ts` | 3; 14; 3 | técnico: frena el gasto de una planilla que no se entiende | — | No |
| Lo máximo que se aparta del tope por cada respuesta, letras de la planilla que recibe y espera (ADR-0067 §8) | `src/shared/reading/aiPrice.ts`, `src/backend/lists/apart/writerSample.ts`, `src/shared/secrets/secretSettings.ts` | 90.000 y 32.000 tokens; 150.000; 10 min | técnico; la espera, negocio | 1 – 30 min | Nuevo |
| Cuándo se vuelve a pedir una receta si la IA no contesta (ADR-0067 §7) | `src/backend/lists/path/writerQueue.ts` | 10 min | técnico | — | No |
| Tiempo máximo de leer una planilla con su receta y letras de una celda en las que busca un patrón (RNF-30) | `src/backend/lists/recipe/reading.ts`, `matchPattern.ts` | 10 s, 500 letras | técnico: que una planilla hostil no frene el servidor | — | No |
| Puntajes y umbrales del parecido de lo anotado en el cuaderno (RF-VE-16) | `src/shared/likeness/likenessRules.ts` | cada uno con su motivo | técnico: van juntos y los cuida una tabla de pruebas | — | No |
| Días sin usarse que se recuerda un texto del cuaderno (RF-VE-17) | `src/backend/daily/prunePaperTexts.ts` | 730 días | técnico: solo ahorra un toque | — | No |
| Días que se guarda cada intento de lectura (RF-CF-29) | `src/backend/daily/pruneAiAttempts.ts` | 365 días | negocio | 90 – 730 días | Nuevo |
| Intentos en 30 días para que el porcentaje de fallas diga algo (RF-CF-29) | `src/shared/reading/aiFigures.ts` | 100 | negocio | 30 – 1000 | Nuevo |
| Días que se guarda la foto de una lectura sin confirmar (RF-GE-07, ADR-0026 §2) | `src/backend/reading/deleteAbandoned.ts:9` | 7 días | negocio: cuánto se guarda una foto de un documento | 1 – 30 días | Nuevo |
| Fotos de ejemplo que se guardan para probar un proveedor de IA: remitos, facturas, hojas del cuaderno, comprobantes (RF-GE-10) | `src/backend/reading/keepExample.ts:12-17` | 6, 6, 4, 4 (20 en total abren la anomalía) | negocio | 1 – 20 cada uno | Nuevo |

### Avisos (anomalías de listas y ventas)

| Número | Dónde | Hoy | Clase | Mín – máx propuestos | Estado |
|---|---|---|---|---|---|
| Aumento promedio de costo de un proveedor que abre anomalía (RF-AN-03) | `paramCatalog.ts:35` | 15 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Venta por debajo del costo que abre anomalía (RF-AN-03) | `paramCatalog.ts:36` | 0 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Filas sin leer de una lista que abren anomalía (RF-AN-03) | `paramCatalog.ts:37` | 5 % | negocio | 0 – 100 % | Ya está (sin máximo) |
| Años que se guardan los errores de la aplicación ya revisados (RF-AN-10) | `paramCatalog.ts` (`errorYears`), que lee `src/backend/daily/pruneReviewedErrors.ts` | 1 año | negocio: cuánto se guarda un detalle técnico que ya se atendió | 1 – 10 años | Ya está, en «Avisos» |
| Precio simbólico: menos que esto se importa como no vendible (RF-LP-14) | `paramCatalog.ts:38` | $ 1 | negocio | 0 – 1000 $ | Ya está (sin máximo) |

## 2. Números de seguridad (no se editan: viven en `securityLimits.ts`)

«Hoy» es el valor del archivo. Todos viven en `src/shared/security/securityLimits.ts`; «Dónde» nombra su clave y el
código que la lee.

### Ingreso y sesiones

| Número | Dónde | Hoy | Por qué es de seguridad | Estado |
|---|---|---|---|---|
| Entradas por hora que una cuenta puede dejar en Actividad por acciones que no cambiaron nada (S4 SRV-10) | `src/shared/security/securityLimits.ts` (`auditEmptyPerHour`), que lee `src/backend/app/auditTrouble.ts` | 60 | Sin tope, una cuenta llena el disco y tapa lo que hizo; lo que cambia algo se registra siempre | En el archivo |
| Segundos que dura el QR de la computadora, y otros tantos después de leído (RF-US-02, RF-US-09) | `src/shared/security/securityLimits.ts` (`computerCodeSeconds`), que lee `src/backend/app/signin.ts` (se lo pasa al módulo de ingreso) y `src/frontend/features/login/components/useComputerCode.ts` | 60 s | Un código vivo más tiempo es más fácil de usar por otro | En el archivo: el servidor y la pantalla leen el mismo número; ya no está en «Parámetros» |
| Códigos vivos por red (ADR-0043 §5) | `securityLimits.ts` (`computerCodesPerNetwork`), que lee `computerCodes.ts` | 10 | Más dejaría a alguien sin sesión gastar los códigos de todos | En el archivo |
| Códigos vivos en total (ADR-0043 §5) | `securityLimits.ts` (`computerCodesInAll`), que lee `computerCodes.ts` | 1000 | Más deja crecer la memoria sin sesión | En el archivo |
| Intentos fallidos de ingreso por IP antes de cortar (ADR-0031 §8) | `securityLimits.ts` (`signInFailures`), que usa `src/modules/signin/server/attempts.ts` | 10 | Más intentos ayudan a adivinar | En el archivo; el módulo los recibe en `limits` desde `src/backend/app/signin.ts`; su valor por defecto, `src/modules/signin/server/defaultSigninLimits.ts` |
| Minutos de la ventana de esos intentos | `securityLimits.ts` (`signInFailureMinutes`), que usa `attempts.ts` del módulo | 15 min | Una ventana corta deja probar más seguido | Ídem |
| Días que dura la sesión del celular (cookie incluida) (RF-US-05) | `src/shared/security/securityLimits.ts` (`phoneSessionDays`), que usa `src/modules/signin/server/startSession.ts` | 30 días | Una cookie copiada sirve ese tiempo | En el archivo; el módulo los recibe en `limits` desde `src/backend/app/signin.ts`; su valor por defecto, `src/modules/signin/server/defaultSigninLimits.ts` |
| Minutos que se puede corregir hacia atrás el reloj del servidor sin cortar las sesiones recién abiertas (RF-US-05, RF-US-09, RNF-33) | `securityLimits.ts` (`clockToleranceMinutes`), que usa `endedFromAhead.ts` del módulo de ingreso | 5 min | Una sesión abierta con el reloj adelantado duraría de más | En el archivo; el módulo lo recibe en `limits` |
| Días sin saltos que tiene que llevar el reloj antes de borrar algo por su edad (RNF-33) | `securityLimits.ts` (`clockKnownDays`), que lee `src/backend/app/sureNow.ts` | 30 días, o lo que se guarda si es menos | Con el reloj adelantado se borraría para siempre la actividad o una copia anual | En el archivo |
| Minutos que pasan de verdad, como mínimo, entre dos copias o dos pruebas del reloj de las copias (RF-CF-09, RNF-33) | `securityLimits.ts` (`backupFloorMinutes`), que lee `src/backend/backup/backupTurns.ts` | 30 min; si vuelve a pedir la misma, el doble cada vez seguida, hasta un día | Un reloj que se vuelve loco llena Drive y saca las copias buenas | En el archivo |
| Google Drive donde se guardan las copias, como mucho (RF-CF-31) | `securityLimits.ts` (`backupDrives`), que lee `src/shared/backup/driveSlots.ts` | 3 | Cada uno es otra cuenta con todos los datos del negocio | En el archivo |
| Minutos que cada copia puede usar para subir los archivos elegidos (RF-CF-32) | `securityLimits.ts` (`backupFilesMinutes`), que lee `src/backend/backup/sendFiles.ts` | 30 min; lo que falta sigue con la próxima | Sin tope ocuparía la red del servidor sin fin | En el archivo |
| Cuánto de la completa puede ocupar una incremental, y cuánto se supone antes de la primera (RF-CF-34) | `src/backend/backup/packIncremental.ts`, `src/shared/backup/estimateSpace.ts` | la mitad; 15 % | Medido con datos inventados (ADR-0048 §18) | Se queda en el código |
| Minutos que una copia preparada espera la confirmación para recuperarla (RF-CF-33) | `securityLimits.ts` (`recoverReadyMinutes`), que lee `src/backend/backup/recovery.ts` | 30 min; después hay que prepararla otra vez | Lo que dice que se pierde queda viejo | En el archivo |
| Segundos que se espera a lo que se estaba guardando y a la copia a Google Drive al recuperar (RF-CF-33) | `securityLimits.ts` (`recoverRestSeconds`, `recoverCopySeconds`), que lee `src/backend/backup/confirmRecover.ts` | 15 s y 60 s; después sigue sin la copia | Nadie puede guardar nada mientras tanto | En el archivo |
| Minutos que puede tardar en arrancar con una copia recuperada antes de volver a la de antes (RF-CF-33) | `src/backend/app/startRecovering.ts` | 2 min | Un arranque colgado dejaría el sistema sin andar | En el archivo |
| Días máximos de la sesión de la computadora (RF-US-09) | `securityLimits.ts` (`computerSessionDays`), que usa `startSession.ts` del módulo | 7 días | Ídem | Ídem |
| Hora hasta la que queda desbloqueado el celular (RF-US-09) | `src/backend/app/signin.ts` (`dayEndOf`) | 23:59 del día comercial | Un celular perdido abierto más tiempo (dudoso: hoy es «la huella del día», no un número) | — |
| Minutos de la confirmación de quién actúa (RF-US-29, ADR-0047 §8) | `securityLimits.ts` (`confirmationMinutes`), que lee `src/backend/login/confirmSession.ts` | 5 min | Una confirmación larga deja a una sesión robada cambiar el poder | En el archivo |
| Minutos de la prueba reciente para registrar una huella (RF-US-33) | `securityLimits.ts` (`freshProofMinutes`), que usa `src/modules/signin/server/freshProof.ts` | 10 min | Ídem, para sumar una huella propia | En el archivo; el módulo los recibe en `limits` desde `src/backend/app/signin.ts`; su valor por defecto, `src/modules/signin/server/defaultSigninLimits.ts` |
| Minutos que vive un desafío de la huella (ADR-0031 §3) | `securityLimits.ts` (`passkeyChallengeMinutes`), que usa `src/modules/signin/server/challenges.ts` | 5 min | Acota la repetición de una respuesta | Ídem |
| Minutos para volver de Google al entrar (cookie del estado) | `securityLimits.ts` (`googleReturnMinutes`), que usa `src/modules/signin/server/googleSignIn.ts` | 10 min | Un estado vivo más tiempo es más fácil de reusar | En el archivo |
| Códigos vivos para confirmar que puede tener una cuenta (RF-US-29) | `securityLimits.ts` (`confirmCodesPerAccount`), que usa `src/modules/signin/server/codeRoom.ts` | 5 | Una sesión robada no los acumula | En el archivo; el módulo los recibe en `limits` |
| Desafíos de la huella que un código QR puede tener esperando (RF-US-02) | `securityLimits.ts` (`challengesPerCode`), que usa `src/modules/signin/server/computerCodes.ts` | 5 | Uno más saca el más viejo: nadie llena la memoria pidiéndolos | En el archivo; el módulo los recibe en `limits` |

### Tamaños de lo que se recibe

| Número | Dónde | Hoy | Por qué es de seguridad | Estado |
|---|---|---|---|---|
| Tamaño máximo de un pedido común (ADR-0043 §5) | `src/shared/security/securityLimits.ts` (`requestBytes`), que `src/backend/app/requestGuard.ts` pasa como `standardBytes` a `src/modules/request-guard/server/bodyLimit.ts` | 100 KB | Frena pedidos que llenan memoria o disco | En el archivo |
| Clave de idempotencia: largo y respuestas guardadas por cuenta (ADR-0028 §6, S5 SRV-5) | `src/shared/security/securityLimits.ts` (`idempotencyKeyLength`, `idempotencyKeysPerUser`), que `src/backend/app/requestGuard.ts` pasa a `src/modules/request-guard/server/idempotency.ts` | 64 letras; 2000 por cuenta durante 24 h | Frena una cuenta que llena el disco con claves; pasando el tope se va la más vieja, nunca un «Reintentar» reciente | En el archivo |
| Tamaño máximo de una foto (ya achicada a WebP) | `securityLimits.ts` (`photoBytes`), que lee `src/backend/app/fileKinds.ts` | 5 MB | Ídem | En el archivo |
| Tamaño máximo de una planilla (.xlsx, .xls, .csv) | `securityLimits.ts` (`sheetBytes`), que lee `fileKinds.ts` | 20 MB | Ídem | En el archivo |
| Lo máximo que puede desarmarse una planilla .xlsx (RNF-30) | `securityLimits.ts` (`sheetUnzippedBytes`), que lee `src/backend/app/sheetLimits.ts` | 50 MB | Frena una bomba zip | En el archivo |
| Veces el tamaño del archivo que puede desarmarse | `securityLimits.ts` (`sheetUnzippedRatio`), que lee `sheetLimits.ts` | 100 | Ídem | En el archivo |
| Memoria del lector de planillas | `securityLimits.ts` (`sheetReaderMb`), que lee `sheetLimits.ts` | 256 MB | No deja sin memoria al contenedor (768 MB, §5) | En el archivo |
| Segundos del lector de planillas | `securityLimits.ts` (`sheetReaderSeconds`), que lee `sheetLimits.ts` | 30 s | Frena una planilla que no termina de leerse | En el archivo |
| Memoria del segundo programa que abre una planilla | `securityLimits.ts` (`otherReaderMb`), que lee `src/backend/lists/otherReader/otherReading.ts` | 500 MB | Nunca corre junto al primero; con una lista de 50 000 productos usa menos | En el archivo |
| Lo máximo que contesta el segundo programa | `securityLimits.ts` (`otherReaderBytes`), que lee el mismo archivo | 32 MB | Ídem: esa lista son 9 MB | En el archivo |
| Filas máximas de una planilla, sumadas todas sus hojas | `securityLimits.ts` (`sheetRows`), que lee `sheetLimits.ts` | 100 000 | Ídem (RNF-20: hasta 50 000 productos) | En el archivo |
| Hojas de una planilla | `securityLimits.ts` (`sheetTabs`), que lee `sheetLimits.ts` | 100 | Ídem | En el archivo |
| Celdas de una planilla, sumadas todas sus hojas | `securityLimits.ts` (`sheetCells`), que lee `sheetLimits.ts` | 2 000 000 | No deja sin memoria al servidor (50 000 productos en 15 columnas son 750 000) | En el archivo |
| Letras de todas las celdas de una planilla | `securityLimits.ts` (`sheetLetters`), que lee `sheetLimits.ts` | 20 000 000 | Ídem | En el archivo |
| Columnas de una hoja que se abre para verla (ADR-0059 §6) | `securityLimits.ts` (`sheetColumns`), que lee `sheetLimits.ts` | 200 | Una planilla que se abre muchas veces no llena la memoria del servidor ni la del dispositivo | En el archivo |
| Letras que se muestran de una celda | `securityLimits.ts` (`sheetCellLetters`), que lee `sheetLimits.ts` | 1000 | Ídem | En el archivo |
| Productos de una fila que se abre para verla | `securityLimits.ts` (`sheetRowProducts`), que lee `src/backend/lists/sheetCodeColumns.ts` | 10 | La respuesta no crece con un código repetido; las listas traen uno o dos por fila | En el archivo |
| Filas que puede haber arriba del encabezado de una planilla que se abre para verla | `securityLimits.ts` (`sheetRowsOverHead`), que lee `src/backend/lists/knownSheet.ts` | 50 | Se dibujan todas a la vez, y un celular lento tardaría; con más, se ven las letras de las columnas | En el archivo |
| Planillas que una cuenta puede tener esperando su lectura | `securityLimits.ts` (`sheetsPerAccount`), que lee `src/backend/app/sheetOfAccount.ts` | 3 | Se leen de a una: nadie deja a los demás esperando detrás de las suyas | En el archivo |
| Filas por hoja de la muestra anonimizada que va al *issue* público (RF-LP-02, RF-LP-17) | `securityLimits.ts` (`publicSampleRows`), que lee `src/backend/anomalies/anonymizeSheet.ts` | 50 | Cuánto de una planilla de terceros se publica (dudoso) | En el archivo |

### Roles y avisos

| Número | Dónde | Hoy | Por qué es de seguridad | Estado |
|---|---|---|---|---|
| Textos del cuaderno que se recuerdan (RF-VE-17, RNF-30) | `src/shared/security/securityLimits.ts` (`paperTextsKept`), que lee `src/backend/daily/prunePaperTexts.ts` | 5000 | Sin tope crecen la base y las copias |
| Veces por hora que una cuenta guarda sus preferencias, y otras tantas sus atajos (RNF-30) | `src/shared/security/securityLimits.ts` (`savesPerAccountHour`), que lee `src/backend/settings/routes.ts` (`accountCap`) | 120 | Lo puede hacer cualquiera que entró: sin tope llena el disco y las copias | En el archivo |
| Sugerencias que una cuenta manda por hora (RNF-30) | `securityLimits.ts` (`reportsPerAccountHour`), que lee `src/backend/feedback/routes.ts` | 20 | Ídem | En el archivo |
| Comentarios que una cuenta escribe por hora (RF-EM-05, RNF-30) | `securityLimits.ts` (`commentsPerAccountHour`), ídem | 60 | Ídem | En el archivo |
| Comentarios por reporte (RF-EM-05) | `securityLimits.ts` (`commentsPerReport`), que lee `src/backend/feedback/comments.ts` | 200 | La lista los trae todos: sin tope la haría pesada para cualquiera | En el archivo |
| Capturas por reporte (RNF-30) | `securityLimits.ts` (`capturesPerReport`), que leen `src/shared/feedback/schemas.ts` y el formulario | 20 | Ídem | En el archivo |
| Ediciones de reportes, y correcciones y borrados de comentarios, por cuenta y hora, cada cosa por su lado (RNF-30) | `securityLimits.ts` (`savesPerAccountHour`), que lee `src/backend/feedback/routes.ts` | 120 | Ídem | En el archivo |
| Capturas que una cuenta sube por hora (RNF-30) | `securityLimits.ts` (`capturesPerAccountHour`), ídem | 40 | Ídem; cada una pesa hasta `photoBytes` | En el archivo |
| Capturas que una cuenta sube por día (RNF-30) | `securityLimits.ts` (`capturesPerAccountDay`), ídem | 100 | Con el tope por hora solo, serían casi 5 GB por día | En el archivo |
| Fotos que una cuenta pasa por hora del celular a la compu (RF-GE-19, RNF-30) | `securityLimits.ts` (`phonePhotosPerAccountHour`), que lee `src/backend/receive/routes.ts` (`accountCap`) | 300 | Una cada 12 s; no se guardan, pero cada una ocupa memoria del servidor | En el archivo |
| Fotos que una cuenta manda a leer por hora, de cada tipo de documento (RNF-30, ADR-0034 §6) | `securityLimits.ts` (`photoReadingsPerAccountHour`), que lee `src/backend/reading/photoReadings.ts` (`accountCap`) | 60 | Cada una puede costar plata; alcanza para cargar juntos los papeles de un día | En el archivo |
| Pruebas de claves de una cuenta por hora, por cada camino: cargarla, cambiar el modelo o el proyecto (RNF-30) | `securityLimits.ts` (`keyTestsPerAccountHour`), que lee `src/backend/secrets/routes.ts` | 10 | Cada una le pregunta al servicio: no sirve para adivinar claves | En el archivo |
| Huellas buenas que una cuenta pone o registra en esos minutos (RNF-30) | `securityLimits.ts` (`fingerprintsPerAccount`), que `src/backend/app/signin.ts` pasa al módulo en `limits`; por defecto, `defaultSigninLimits.ts` | 20 | Cada una deja algo guardado | En el archivo |
| Minutos en que se cuentan esas huellas (RNF-30) | `securityLimits.ts` (`fingerprintMinutes`), ídem | 10 min | La pantalla dice «Esperá unos minutos»: más sería mentira | En el archivo |
| Correos por día (RF-CR-11) | `securityLimits.ts` (`mailsPerDay`), que lee `src/backend/app/sendAppMail.ts` | 100 | Frena un error o una sesión robada, por debajo del tope de Gmail (500) | En el archivo |
| Segundos que Google puede tardar con un correo (ADR-0062 §3) | `securityLimits.ts` (`mailSeconds`), ídem | 20 s | Pasados, no se sabe si salió: la pantalla no queda esperando | En el archivo |
| Tamaño del adjunto de un correo (RF-CR-07) | `securityLimits.ts` (`mailAttachmentBytes`), ídem | 10 MB | Crece un tercio al viajar, y Gmail acepta 25 MB | En el archivo |
| Minutos para volver de Google al conectar el Gmail del negocio (ADR-0062 §2) | `securityLimits.ts` (`mailConnectStateMinutes`), que lee `src/backend/mail/mailConnect.ts` | 10 min | Uno vivo más tiempo es más fácil de usar por otro | En el archivo |
| Días que sirve el enlace de un recibo (RF-RS-68) | `securityLimits.ts` (`receiptLinkDays`), que lee `src/backend/payslips/receiptMailParams.ts` | 30 | Uno viejo en una casilla no abre nada | En el archivo |
| Bytes al azar de ese enlace (RF-RS-68) | `securityLimits.ts` (`receiptTokenBytes`), que lee `src/backend/payslips/receiptTokens.ts` | 20 | Nadie lo adivina | En el archivo |
| Segundos que espera el QR que vincula un celular, y minutos para poner la huella (RF-RS-67) | `securityLimits.ts` (`phoneCodeSeconds`, `phoneAnswerMinutes`), que lee `src/backend/payslips/phoneLinkings.ts` | 120 s y 5 min | Una foto del QR no sirve después | En el archivo |
| Celulares vinculados por empleado (RF-RS-67) | `securityLimits.ts` (`phonesPerEmployee`), que lee `src/backend/payslips/linkPhone.ts` | 2 | Uno de más pasa inadvertido | En el archivo |
| Pedidos de una red a la página del recibo, y en cuántos minutos (RF-RS-70) | `securityLimits.ts` (`receiptPagePerNetwork`, `receiptPageMinutes`), que lee `src/backend/payslips/receiptPageGuard.ts` | 60 cada 15 min | Es una página abierta a internet | En el archivo |
| Códigos para vincular un celular, y celulares que leyeron uno, en espera (ADR-0063 §4) | `securityLimits.ts` (`receiptPageWaiting`), que lee `src/backend/payslips/phoneLinkings.ts` | 1000 | La memoria no crece sin fin | En el archivo |
| Roles en total (RF-US-26) | `src/shared/security/securityLimits.ts` (`roles`), que leen `src/shared/roles/roleLimits.ts` y `src/backend/app/access.ts` (al módulo, en `limits`); el valor por defecto del módulo, `src/modules/access/server/defaultAccessLimits.ts` | 100 | Acota lo que crea una sesión | En el archivo; el módulo lo recibe del anfitrión (ADR-0047 §2) |
| Roles por persona (RF-US-26) | `securityLimits.ts` (`rolesPerPerson`), que leen `roleLimits.ts` y `access.ts`; por defecto, `defaultAccessLimits.ts` | 50 | Ídem | Ídem |
| Reportes de errores de pantalla por cuenta y por hora (RF-AN-07) | `securityLimits.ts` (`screenErrorsPerAccountHour`), que `src/backend/app/anomalies.ts` pasa al módulo en `limits` | 20 | La ruta la puede usar cualquiera que entró: sin tope sirve para inundar | En el archivo |
| Errores de pantalla distintos nuevos por día (RF-AN-07) | `securityLimits.ts` (`newScreenErrorsPerDay`), ídem | 50 | Sin tope, la tabla crece sin fin | En el archivo |
| De esos, los de una misma cuenta (RF-AN-07, S5 SRV-4) | `securityLimits.ts` (`newScreenErrorsPerAccountDay`), ídem | 10 | Una sola cuenta gastaría el cupo de todos y taparía los errores de los demás | En el archivo |
| Segundos después de perder un permiso en que lo que lo necesitaba se rechaza sin abrir una anomalía (RF-AU-11, S5 UI-1) | `securityLimits.ts` (`lostPermissionSeconds`), que lee `src/backend/app/lostPermissions.ts` | 60 | Más largo escondería a quien sigue probando | En el archivo |
| Pedidos sospechosos de una cuenta que se escriben por hora, entre todos (RF-AU-11, S5 SRV-2) | `securityLimits.ts` (`accountRecordsPerHour`), ídem | 600 | Sin tope, una catarata frena al servidor; la primera vez de cada ruta y motivo se escribe siempre | En el archivo |
| Tamaño máximo de un reporte de error de pantalla (RF-AN-07) | `securityLimits.ts` (`screenErrorBytes`), que además usa `src/backend/anomalies/takeScreenError.ts` | 4 KB | Ídem | En el archivo |
| Veces por hora que se escribe en Anomalías un mismo error del servidor, o un mismo pedido sospechoso de una cuenta (RF-AN-05, RF-AU-11, ADR-0052 §4 y §6) | `securityLimits.ts` (`anomalyRecordsPerHour`), que `src/backend/app/anomalies.ts` pasa al módulo en `limits`; por defecto, `defaultErrorLimits.ts` | 60 | Sin tope, una catarata de errores o de rechazos ocupa la base y frena al servidor | En el archivo |
| Días que se ve un aviso de «Avisos por permiso» (ADR-0047 §9) | `src/shared/security/securityLimits.ts` (`noticeDays`), que lee `src/backend/app/noticesOf.ts` | 7 días | Acortarlo esconde lo que hizo una sesión robada | En el archivo; ya no está en la tabla de ajustes (la migración `202612221300_admin_dropSecurityParams.ts` lo borró) |
| Días antes de que venza una clave en que se avisa, la primera vez y la última (RF-CF-27) | `securityLimits.ts` (`secretExpiryNoticeDays`), que lee `src/backend/app/secretExpiry.ts` | 30 y 7 días | Muy pocos, vence sin que nadie se entere | En el archivo |
| Últimos caracteres que se ven de una clave de leer fotos, y el largo desde el que se ven (RF-CF-29) | `securityLimits.ts` (`photoKeyEnding`), que lee `src/backend/secrets/secretsScreenOf.ts` | 4, desde 20 | Más a la vista ayudan a adivinarla | En el archivo |
| Días que la llave de un ingreso abre lo guardado sin internet (ADR-0060 §3) | `securityLimits.ts` (`offlineKeyDays`), que `src/backend/offline/offlineSetup.ts` pasa al módulo en `limits`; por defecto, `defaultOfflineLimits` | 30 días | Más largo, una llave copiada planta ventas por más tiempo; después decide una persona | En el archivo |
| Operaciones sin decidir que puede tener una cuenta (ADR-0060 §5) | `securityLimits.ts` (`offlineOpenReviews`), ídem | 200 | Sin tope, una cuenta llena la base | En el archivo |
| Envíos de lo guardado, por cuenta y por hora (ADR-0060 §5) | `securityLimits.ts` (`offlineEntriesPerHour`), ídem | 1000 | Ídem | En el archivo |
| Días que se guardan las llaves, lo que llegó con ellas y lo ya decidido (ADR-0060 §5) | `securityLimits.ts` (`offlineKeptDays`), que lee `src/backend/daily/pruneOffline.ts` | 180 días | Menos que los de la llave, se podría registrar dos veces lo mismo | En el archivo |

## 3. Los que crean otras tarjetas o ampliaciones

No se duplican: cada una los declara. Los de seguridad, en `securityLimits.ts`.

| Números | Quién los crea |
|---|---|
| Los 22 ajustes de las copias de seguridad (ADR-0048 §8) y los demás números de las copias (reintentos, esperas, partes de la subida) | Lo crea C5 (`src/shared/backup/`, `backups.settings`); se cambian en Copias de seguridad, con su permiso y su confirmación; su mínimo y su máximo van al archivo (F1) |
| Vigencia del estado de conectar Drive, hora de la copia de cierre sin horario | De seguridad: los suma C5 al archivo |
| Horario del local | Lo crea C6 |
| Tiempo máximo de la prueba de un secreto | Lo crea T1: `src/shared/secrets/secretSettings.ts` (`secretTestSeconds`), 10 s, entre 2 y 30; su campo es de «Todo número se configura en Administración» |
| Diagramas: versiones anteriores que se guardan (RF-PN-13) | Negocio: `paramCatalog.ts` (`diagramVersions`, 20, mínimo 0; el módulo lo recorta a 50 al leerlo); su campo en «Parámetros», grupo «Procesos», lo pone D10 |
| Diagramas: tamaño, elementos, lugar total y cantidad (RF-PN-13) | De seguridad: `securityLimits.ts` (`diagramBytes` 512 KiB; `diagramElements` 1000; `diagramsTotalBytes` 25 MiB, S6 DEP-5; `diagramsMax` 500, S6 SRV-2), que lee `src/shared/processes/processLimits.ts` y pasa al módulo |
| Diagramas: lo que el lector y el dibujo acotan (S6 SRV-1, SRV-3, SRV-4, UI-1, UI-6) | Del módulo, fijos: 50 carriles (`checkModel.ts`, `laneMax`); etiquetas de 16 KB y 50 espacios de nombres (`sourceText.ts`); coordenadas y medidas de ±1.000.000 (`hasValidParts.ts`); 40 renglones y 10 letras por renglón como mínimo en una anotación (`annotationParts.ts`); PNG de 4096 px de lado y 16 millones de píxeles (`diagramImage.ts`) |
| Años que se guarda la actividad y cada cuántos días se revisa la cadena (RF-AU-15, RF-AU-16) | Los prevé la auditoría (ADR-0050), todavía sin código; siguen en Administración con `audit.manage` y confirmación; su mínimo y su máximo van al archivo (F1) |
| Topes de los reportes de errores de pantalla (RF-AN-07, ADR-0052 §5) | De seguridad: al archivo, con X7 |

## 4. Técnicos (no se exponen)

| Número | Dónde | Hoy | Por qué no se expone |
|---|---|---|---|
| Horas que se guarda la respuesta de un pedido repetido (Idempotency-Key, ADR-0028 §6) | `src/modules/request-guard/server/idempotency.ts:15` (`defaultKeptMs`) | 24 h | Corrección de los reintentos; menos repetiría una venta |
| Espera máxima de cada paso al «Salir»: lo propio y lo de las otras pestañas (ADR-0027 §3) | `src/frontend/app/turns.ts` (`WAIT_MS`) | 5 s | Más es una sesión abierta de más; menos corta un guardado lento |
| Espera a que el servidor conteste antes de cargar la página de nuevo, sin *service worker* (ADR-0043 §9) | `src/frontend/features/login/openFresh.ts` (`ANSWER_MS`) | 10 s | Un servidor lento igual carga; pasado eso, el ingreso se abre sin cargar |
| Minutos que vale la aprobación del precio al cobrar (RF-PR-13) | `src/backend/sell/priceApproval.ts:10` | 10 min | Se deriva de «Deshacer» más «Reintentar»; dudoso: si «Deshacer» sube, tiene que seguir cubriéndolo |
| Segundos entre latidos del tiempo real (ADR-0030 §1) | `src/backend/app/events.ts:35` | 50 s | Lo pide la red móvil, no el negocio |
| Horas que se guarda una foto subida y nunca usada (RNF-27) | `src/backend/daily/unusedImages.ts:9` | 24 h | Tiene que superar el tiempo entre subir y guardar |
| Partes de 500 en las consultas | `src/backend/app/imagesInUse.ts:8`, `src/backend/lists/applyList.ts:45`, `src/backend/lists/saveImport.ts:23` | 500 | Límite de valores de SQLite |
| Espera de la base ocupada | `src/backend/db/dialect.ts:53` | 5000 ms | Corrección de SQLite con dos escrituras |
| Direcciones recordadas antes de limpiar los intentos | `src/modules/signin/server/attempts.ts` (`pruneAt`) | 1000 | Limpieza de memoria |
| Ventana de dispositivos a la vez y hora de las métricas (ADR-0024) | `src/backend/app/metrics.ts:30`, `src/backend/app/hourlyMetrics.ts:8` | 5 min, 1 h | Definición de los indicadores de RNF-20 |
| Bytes de muestras en `X-Metrics` | `src/frontend/lib/http/httpMetrics.ts:5` | 200 | Tamaño de una cabecera |
| Segundos que espera a GitHub | `src/backend/app/githubIssues.ts` (`githubAnswerSeconds`) | 30 s | Nadie espera en pantalla: lo pide una anomalía, o el arranque después de escuchar |
| Caracteres del cuerpo del *issue* y del nombre de la muestra | `src/backend/anomalies/parserIssue.ts:15`, `src/backend/anomalies/sampleName.ts:9` | 65 000, 100 | Límite de GitHub y del título |
| Menos de medio peso queda pagado | `src/shared/customers/isPurchasePaid.ts:5` | $ 0,50 | Los montos se escriben al peso |
| Tamaño y calidad de las fotos al achicarlas (ADR-0026 §1) | `src/frontend/lib/image/imageSizes.ts:9-15` | 800, 160, 320, 1600, 1366 px | Dudoso: van atados a los 5 MB y a la lectura de IA; nadie los puede juzgar desde una pantalla |
| Cada cuánto mira la cámara un código | `src/frontend/domain/BarcodeScanner/useBarcodeReader.ts:7` | 100 ms | Batería contra rapidez (ADR-0035) |
| Lo más que escucha el micrófono, lo que espera las últimas palabras, y lo que no toma un Enter después de buscar (RF-VE-21) | `src/frontend/domain/Voice/listen.ts`, `boxWhileVoice.ts` | 20 s; 3 s; 0,6 s | Que no quede abierto con ruido; el último, igual que RF-TE-13 |
| Formas de escribir lo dicho que se buscan, y por cuánto tiempo (RF-VE-21) | `src/frontend/domain/Voice/firstFound.ts` | 20; 0,8 s | Cada una recorre todo el catálogo; la página dibuja entre una y otra |
| Formas de entender lo dicho que se le piden al dictado (RF-VE-21) | `src/frontend/domain/Voice/listen.ts` | 5 | Cada una se busca: más, tarda |
| Segundos para volver a pedir un QR sin conexión | `useComputerCode.ts:12` | 5 s | Reintento de red |
| Cifras del teclado de Inventario | `src/frontend/features/count/typeKey.ts:4` | 6 | Sigue al máximo del esquema (999 999) |
| Huso horario del local | `src/backend/app/signin.ts` (`dayEndOf`), `src/backend/sales/openCash.ts:13` | UTC−3 | Dudoso: Argentina sin horario de verano (ADR-0023 §5) |
| Cuántos muestra una pantalla: sugeridos para contar 3, subas del resumen 4, más vendidos 6, líneas de una tarjeta de pedido 2, sugerencias por proveedor 3, filas de la pregunta del IVA 3, cambios del historial 100, meses de la ficha 6 y 12, meses de lo cobrado 6, filtro de anomalías «7 días» | `src/backend/count/countScreen.ts:19`, `src/backend/lists/listsData.ts:15`, `src/backend/reports/db/topSoldOf.ts:7`, `src/frontend/features/orders/components/OrderBoardCard.tsx:17`, `src/frontend/features/orders/components/SuggestionGroup.tsx:17`, `src/backend/lists/vatQuestion.ts:12`, `src/frontend/features/price-history/createHistory.ts:26`, `src/frontend/features/product/createProductRecord.ts:7`, `src/backend/product/monthPrices.ts:24`, `src/backend/customers/lastSixMonths.ts:5`, `src/frontend/features/anomalies/createAnomalies.ts:9` | — | Dudoso: son parte del diseño aprobado (Constitución 2.1.2) |
| Descuentos uno sobre otro de un pedido (RF-CO-05) | `src/shared/orders/discountChain.ts` (`chainMaxSteps`), `textLimits.discounts` | 10, en 80 caracteres | Formato: la cuenta exacta tiene un tamaño fijo |
| Topes de formato de cada pedido (RNF-30): largo de cada texto, elementos de cada lista y montos y cantidades máximos | `src/shared/*/schemas.ts`, `src/shared/bounds/` (`textLimits.ts`: lo que se escribe, el mismo tope en el campo y en el esquema), `src/modules/access/shared/roleSchemas.ts:5-15` (nombre de rol 40, descripción 200) | 20 a 20 000 caracteres; 20 a 500 elementos; hasta 1e9 | Formato, como en RF-PN-13; incluye los largos de roles de ADR-0047 §2 |

## 5. Despliegue (no se exponen)

Viven en `deploy/`, fuera del contenedor, que nunca los puede escribir (ADR-0049 §5, RF-CF-03): no van a
Administración ni a `securityLimits.ts`. Cambian volviendo a correr el instalador.

| Número | Dónde | Hoy |
|---|---|---|
| Memoria y CPU del contenedor (ADR-0032 §3) | `deploy/app.conf:32-33` | 768 MB, 1 CPU |
| Tamaño máximo de la imagen | `app.conf:36` | 250 MB |
| Registros del contenedor | `deploy/app.container:28` | 30 MB |
| Espera del arranque del servicio y del despliegue | `app.container:34`, `deploy/deploy.service:15` | 120 s, 15 min |
| Espera de la versión nueva al cambiar, entre despliegues y copias de la base que se guardan | `deploy/switch.sh:53-56`, :33, :34 | 60 × 2 s, 60 s, 5 |
| Espera de otro despliegue en curso, de la salud y de la base | `switch.sh:181`, :45, :71 (`deploy/data-copy.sh:34`) | 900 s, 5 s, 30 s |
| Escucha del aviso de despliegue: línea máxima, corte sin datos, reinicio, memoria y tareas | `deploy/ntfy-listen.sh:18`, :68; `deploy/listen.service:12-17` | 4096 bytes, 120 s, 10 s, 32 MB, 16 |
| HSTS | `src/backend/app/siteAnswer.ts` | 1 año |
| Conexión sin uso con el servidor web (ADR-0068 §6) | `src/backend/app/startServer.ts` | 130 s |
| Salud de la imagen fuera de Podman | `deploy/Dockerfile:59` | 30 s, 3 s, 20 s, 3 intentos |

## Cómo los muestra Administración

La pantalla Parámetros tiene una sección por grupo (Precios, Ventas, Stock, Compras, Avisos, Costos fijos) y suma
cada número nuevo en el suyo, con un grupo propio «Lectura de fotos» que se lleva el tope de IA; los números que también
usa una pantalla (la ventana de «Deshacer», los días del pedido, «por vencer») le llegan con sus datos, como
hoy `paperDays`. El grupo «Ingreso» desaparece con el QR. Los números de seguridad no aparecen en ninguna pantalla. Las
copias, los secretos y los procesos muestran los suyos del negocio en su pantalla. El diseño de la pantalla es una
tarjeta propia del plan.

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

Números de negocio: 39 (26 ya están en Administración, 13 nuevos). De seguridad: 25, todos al archivo (el QR sale de
«Parámetros» y `noticeDays` de la tabla de ajustes).
Los ajustes de las copias y de la actividad siguen en Administración; sus pisos y techos de seguridad van al archivo.
