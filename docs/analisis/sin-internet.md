# Sin internet: análisis

Sostiene los requisitos de [sin-internet.md](../requerimientos/sin-internet.md) y
[CU-25](../casos-de-uso/CU-25-sin-internet.md). Cuando exista su ADR, las decisiones técnicas quedan allá.

**Sobre la independencia:** está hecho a partir de lo que pidió el responsable y de este proyecto. Quien lo escribe ya
había leído parte de las dos aplicaciones anteriores antes de que se le pidiera trabajar aparte. La idea de la llave
que da el servidor y dura lo que la pestaña (§4) coincide con una de ellas y no se puede presentar como independiente.
La comparación con las dos, y lo que se tomó de ellas, está en §14.

## 1. Cómo está hoy

Probado en la aplicación de producción, en Chromium, con datos inventados y la red cortada:

| Qué | Resultado |
|---|---|
| Buscar en Vender, ya abierta | **Anda:** el catálogo está en el dispositivo |
| Armar la venta y elegir la ganancia | Anda |
| Cobrar | La venta queda en memoria con «Reintentar» (RF-GE-03). Cerrar o recargar la pierde |
| Recargar | **El marco abre, la pantalla no:** «No se pudo cargar». La persona, sus permisos, los clientes y los parámetros se piden siempre al servidor |
| Leer un código con la cámara de la compu | El lector ya está entre los archivos guardados: no usa la red. Falta probarlo en la laptop real |
| Almacenamiento protegido (`navigator.storage.persisted()`) | **No:** nadie lo pide |

Otros números medidos: una fila del catálogo ocupa unos 630 bytes; 50.000 productos inventados, 31 MB en el disco y 2,1
MB comprimidos. Escribir una operación cifrada y asegurada en disco tarda 2 ms (9 ms en el peor 5 %) en la máquina de
pruebas. Primera carga: 86,5 KB de 100.

**Lo que ya sirve:** el catálogo en el dispositivo (ADR-0029), el *service worker*, que abre sin red (ADR-0036: **no hace
falta reemplazarlo**), la clave que evita repetir una acción (ADR-0028 §6), las anomalías, la hora del dispositivo en
Actividad y el ingreso encima de la pantalla.

**Lo que no alcanza:** la clave contra repetidos se recuerda **24 horas y 2.000 por cuenta**; el permiso para cobrar a un
precio dura **10 minutos y muere al reiniciar el servidor**; un rechazo también queda recordado para esa clave; la venta
lleva siempre la hora de llegada.

## 2. Antes que nada: ¿hace falta?

| Salida | Costo | Qué cubre | Qué no |
|---|---|---|---|
| **Compartir los datos del celular con la laptop** (sirve desde hoy) | Cero desarrollo; unos MB por corte | Un corte del proveedor de internet, con todo funcionando | El servidor caído, zona sin señal, o un corte de luz que se lleva la antena. El plan es del empleado (RNF-13) |
| Un segundo internet (módem 4G con chip) | Un aparato y un abono | Lo mismo, sin depender del celular | Igual |
| **Esta ampliación** | Unas 7 tarjetas la primera etapa | También el servidor caído y la falta de señal; y el internet lento de todos los días | Entrar (hace falta un minuto de internet); laptop sin batería |
| Papel | Cero | Todo | Hay que cargarlo después |

No compiten: compartir datos es la primera salida y además la forma de entrar si el corte agarra la apertura (RF-SC-32);
la primera etapa hace que ninguna venta cobrada se pierda.

## 3. Opciones para el ADR

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué se guarda | **Operaciones del negocio, de una lista cerrada** | El servidor las entiende, las revisa y las vuelve a decidir; aguantan un cambio de versión | Hay que declarar cada una |
| | Pedidos HTTP tal cual | Nada que declarar | Fue el agujero de #396: cualquier ruta y cualquier cuerpo |
| | La base entera copiada y sincronizada (CRDT, PouchDB) | Todo anda sin red | Enorme para un corte mensual; reglas del negocio en dos lados |
| Cuándo pasa por ahí | **Siempre: cada cobro se escribe primero en el dispositivo y enseguida se manda** | Un solo camino, usado todos los días; un corte no es un modo especial; resuelve la respuesta perdida | Con conexión, unos ms más |
| | Solo cuando se detecta el corte | Lo de hoy no se toca | Un camino que se usa una vez por mes y se rompe sin que nadie lo note; dos caminos para la misma venta pueden duplicarla |
| Dónde | **IndexedDB, escritura `strict`** | Transacciones; varias pestañas; ya se usa | Se borra con los datos del navegador |
| | `localStorage` | Simple | Sin transacciones; bloquea; lo edita cualquiera |
| Quién manda | **La página abierta, una pestaña por vez (`navigator.locks`)** | La persona lo ve; sirve la sesión; probado en #396 | Con la aplicación cerrada no sale |
| | *Background Sync* | Sale con la pestaña cerrada | El navegador decide cuándo y corta los reintentos; saldría sin nadie mirando; en la laptop, sin Chrome no hay sesión |
| Contra repetidos | **Una tabla propia: qué operación de qué dispositivo ya se registró, sin vencer** | Sirve a los días | Una fila por operación |
| | Alargar las 24 h | Nada nuevo | Guarda respuestas enteras y sigue teniendo tope |
| Precio cambiado | **Se registra lo cobrado, con anomalía** | La plata ya está en la caja | Una venta puede quedar con el precio viejo |
| | Preguntar al volver | El vendedor decide | El cliente ya se fue; frena a las que siguen |
| Llave | **La da el servidor al entrar; queda en la pestaña** | Con Chrome cerrado no se lee ni se falsifica | Una pestaña nueva sin red no lee lo guardado |
| | Llave del navegador (no exportable) | Abre siempre | Está en el mismo disco: no protege de quien usa esa compu |
| | Sin cifrar | Más simple | Repite NEW-12 y NEW-16 |

## 4. Seguridad

**Contra quién:** alguien que se sienta en esa computadora con otra cuenta o sin ninguna; quien se la roba; una cuenta
quitada; un error que mezcla personas.

| Falla vista (auditoría de #396) | Cómo se evita acá |
|---|---|
| NEW-12: una entrada plantada corrió a nombre del dueño | Lista cerrada sin nada de poder; cifrado autenticado con una llave que solo recibe esa persona: lo que otro escriba no abre |
| NEW-13: la venta de uno, a nombre de otro | Cada operación lleva la cuenta y la sesión, **dentro de lo cifrado**. El servidor compara la cuenta con la de la sesión que manda, en cada envío |
| NEW-14: una venta que no salía nunca | El servidor siempre contesta una de dos: registrada o para revisar. En las dos sale del dispositivo |
| NEW-15: una entrada rota frenó la limpieza | Cada entrada se lee aparte; la rota se aparta y se cuenta. Limpiar no depende de leer |
| NEW-16: Privacidad no lo decía | RF-SC-26 |
| Una venta cobrada dos veces a mano | La lista de lo guardado está a la vista (RF-SC-12) |
| Trabajo hecho antes de saber quién es | No se guarda nada hasta conocer la cuenta |

**Qué lleva cada operación:** tipo y versión, un número único que pone el dispositivo y **es el de la venta** (así se la
puede anular antes de que salga), orden en ese dispositivo, cuenta, referencia de la sesión
(no sirve para entrar), hora calculada y hora del reloj, y los datos con que se decidió: precios, recargo, total,
versión del catálogo.

**Qué hace el servidor con cada una, en orden:** 1) ¿ya la registró? Contesta lo mismo. 2) ¿El tipo está en la lista y
los datos tienen la forma y los límites de siempre? 3) ¿La cuenta es la de la sesión? Si no, la rechaza y **queda en el
dispositivo** para su dueño. 4) ¿Tiene hoy el permiso? Si no, a revisar. 5) ¿La hora es posible? Si no, la acota y la
marca. 6) Vuelve a calcular precios y total; las diferencias van a Anomalías. 7) Registra la operación y su número en la
misma transacción.

**Permisos de entonces y de ahora:** manda el de ahora. Si lo perdió durante el corte, no se sabe si fue antes o después
de vender: lo decide una persona.

**La llave:** 256 bits al azar, **una nueva en cada ingreso**, guardada en el servidor. En el dispositivo va partida: una
mitad en `sessionStorage`, así aguanta recargar, y otra en IndexedDB, que «Salir» borra. Cifra con AES-GCM de Web Crypto, sin librerías.

**Revisado por la auditoría, en papel.** Lo que cambió: una llave por ingreso y no una para siempre; el servidor, y no el
dispositivo, pone los límites de la hora; «no conozco esa llave» nunca descarta una venta; un número repetido con otro
contenido va a revisar; un hueco en el orden abre una anomalía. El detalle va en el ADR. **Antes de la etapa 1** hay que
corregir una falla de hoy que anularía el cifrado: los archivos de la aplicación guardados en el navegador se pueden
cambiar desde ese mismo navegador, y el *service worker* los sirve sin comprobarlos.

**Límites honestos del cifrado:**
- Chrome escribe `sessionStorage` en el disco, y puede devolverlo al restaurar pestañas: por eso la llave va partida.
- Durante un corte, otra persona no puede entrar: vendería con la sesión de la primera. En este local los dos
  dispositivos son del mismo empleado.
- Con Chrome abierto y la sesión puesta, quien se siente ahí hace lo que podría hacer sin esta ampliación (RF-US-05: la
  laptop no se bloquea).
- Un programa malicioso en la laptop lo ve todo.
- **La copia del catálogo sigue sin cifrar,** con costos y stock, como hoy (ADR-0029).
- Quien usa esa compu puede **borrar** lo guardado aunque no lo lea.
- Una venta guardada de noche está **solo en ese disco.**

**Dispositivo robado:** con la sesión cerrada, lo guardado no se lee, pero se pierde. Se quita el correo o se cierran las sesiones, y las ventas
de ese rato se cargan como ventas en papel.

**De un día para el otro** (la computadora se apaga cada noche). Probado en Chromium con un perfil real, 24 operaciones
cifradas, la red cortada, y el navegador cerrado bien y matado de golpe:

| Paso | Qué pasa |
|---|---|
| Se apaga | Se va la sesión, y con ella la llave de la pestaña. Quedan las 24 operaciones y el catálogo |
| Al otro día, sin entrar | Abre el ingreso. Lo guardado no se puede leer |
| Entra la misma persona | Las 24 se abren con la llave de ayer, en orden (en la prueba, en el navegador; en el diseño las abre el servidor, que la conserva). El catálogo pide **solo los cambios**, no se baja entero: entrar con los datos del celular gasta poco |

Lo que eso pide: el servidor **conserva la llave de cada ingreso mientras pueda haber algo esperando** (30 días), y la
memoria contra repetidos no vence en 24 horas. Las tablas de
sesiones van vacías en las copias de seguridad (RF-CF-06): si la de llaves también fuera vacía, restaurar una copia
dejaría lo guardado sin poder leerse. Va en la copia: sin el disco de esa computadora no abre nada.

## 5. La hora

El servidor manda su hora en cada respuesta. El dispositivo guarda esa hora y cuánto pasó desde ahí con el cronómetro del
navegador, que no se mueve al cambiar el reloj. La hora de una venta es la suma.

- El cronómetro empieza de cero al recargar. En cada operación y al abrir se deja una marca, y el tramo entre las dos
  páginas se completa con el reloj.
- **Dormir la laptop:** en Windows el cronómetro sigue; en otros sistemas, no
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Performance/now)). En el celular puede atrasar la hora: si el
  reloj y el cronómetro no coinciden, la hora queda marcada.
- El servidor acota: nunca antes del último contacto de esa sesión, nunca después de la llegada y nunca antes que la
  operación anterior del mismo dispositivo.
- La hora de llegada es la del servidor, que también puede saltar: usa el reloj seguro de #399.

## 6. Guardar en el navegador

- **Escritura:** desde Chrome 121 lo normal es avisar «listo» antes de llegar al disco
  ([Chrome](https://developer.chrome.com/blog/indexeddb-durability-mode-now-defaults-to-relaxed)). Se pide `strict`: un
  corte de luz no se lleva la última venta.
- **Que Chrome no lo borre:** por falta de espacio, borra los sitios menos usados, enteros, salvo los protegidos
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria)). Chrome
  concede la protección sin preguntar, según el uso y si la aplicación está instalada
  ([web.dev](https://web.dev/articles/persistent-storage)). Se pide al activar la función; Configuración dice si está.
- **Lugar:** hasta el 60 % del disco. Una venta ocupa unos 2 KB.
- **No protege de** «Borrar datos de navegación», de un limpiador de Windows, de Chrome configurado para borrar al
  cerrar, ni del modo incógnito.

## 7. Detectar el corte y volver

- **`navigator.onLine` es solo una pista:** una red sin internet cuenta como conectada
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/onLine)). Vale lo que pasa con los pedidos: sin
  respuesta, 502 a 504, o más de 5 segundos. No se distingue «sin internet» de «servidor caído»: se hace lo mismo.
- **Comprobar el precio** (RF-PR-13) espera 3 segundos; si no llega, se cobra con el del dispositivo.
- **Volver, por eventos** (RNF-28): el aviso `online`, volver a la pantalla, el canal de eventos que se reconecta y cada
  operación nueva. **Un caso no tiene evento:** si el servidor contesta un error (502), el navegador abandona el canal
  y no reconecta ([norma](https://html.spec.whatwg.org/multipage/server-sent-events.html)). Solo ahí, con la pantalla a
  la vista **y algo guardado**, se prueba a los 30 segundos y después cada vez más espaciado, hasta 5 minutos.

## 8. Orden, dos dispositivos y versiones

- **Orden:** de a una, por número, dentro de cada dispositivo. Entre los dos no hace falta: las ventas suman. Los dos
  casos que no suman tienen su regla: el conteo (vale para su hora) y la caja (solo en la compu).
- **Lo que depende de otra** (anular una venta que quedó para revisar) queda para revisar junto con ella.
- **Producto vinculado a otro** durante el corte: se registra en el nuevo.
- **Versión nueva:** lo guardado lleva su versión y el servidor entiende las de los últimos 30 días; lo más viejo va a
  revisar. Ese envío no se rechaza por versión vieja (426). En el medio de un corte no puede llegar una versión.
- **Migraciones de la base:** no tocan lo guardado: son datos con forma propia, no filas.
- **Copia restaurada en el servidor:** lo que ya se había mandado después de esa copia se pierde, como todo lo demás
  (RNF-01).
- **Factura:** A o B es un dato. Si algún día se emiten facturas (ARCA), hay que volver a mirar todo esto.

## 9. El módulo

`src/modules/offline-queue/{shared,client,server,migrations}`, sin dependencias nuevas.

| Es del módulo | Lo pone la aplicación |
|---|---|
| Guardar, cifrar, numerar, apartar lo roto | Qué operaciones hay, con su forma y su versión |
| Calcular la hora | De dónde sale la llave y quién está adentro |
| Mandar de a una, una pestaña por vez, y cuándo reintentar | Qué hace cada operación al registrarse, con qué permiso |
| Reconocer repetidas; contestar «registrada» o «para revisar» | Qué se hace con lo que queda para revisar (Anomalías) |
| Contar lo guardado | Textos y pantallas |

**Fuera del módulo:** la copia del catálogo (`domain/DeviceCatalog`), abrir la aplicación sin red (sesión y permisos) y
la caja. No se hace genérico lo que tiene un solo uso (Constitución 12.4).

**Peso:** lo que decide si hay corte y muestra el aviso entra en la primera carga (estimado, 3 KB: 89,5 de 100). El resto
se carga aparte y ya queda entre los archivos guardados.

**Batería y datos:** nada en segundo plano; se manda solo lo hecho, unos 2 KB por venta.

## 10. Leer códigos en un corte

La cámara del celular lee para la laptop **a través del servidor** (ADR-0030): en un corte, no.

| Opción | A favor | En contra |
|---|---|---|
| **La cámara de la laptop** | Ya está, no usa la red, cero costo | Hay que acercar el producto |
| **Un lector de mano USB** | El más rápido, todos los días; escribe como un teclado y RF-TE-14 ya lo cuida | Se compra; hay que probar que el buscador agregue solo |
| Buscar por nombre | Siempre anda | Más lento |
| Conexión directa entre los dos (WebRTC) por el wifi | El celular lee como siempre | Ver abajo. Tamaño L para un corte por mes |
| Activar la función en el celular y vender desde ahí | Sin nada nuevo entre los dos | Hay que cobrar en el celular |

**Por qué no la conexión directa:**
- Tiene que estar armada **antes** del corte: se presentan a través del servidor. Si se corta (celular bloqueado,
  aplicación tapada, wifi que parpadea), no se rearma sin internet.
- Obliga a tener una conexión abierta todo el día (RNF-14).
- Los navegadores esconden la dirección con mDNS (en el local anduvo), y hay redes que no lo dejan pasar
  ([IETF](https://datatracker.ietf.org/doc/html/draft-ietf-mmusic-mdns-ice-candidates-03)); un router que aísla los
  aparatos lo impide del todo.
- Chrome empezó a pedir permiso para hablar con la red local; Microsoft dice que alcanza a WebRTC desde la versión 146
  ([Microsoft](https://learn.microsoft.com/en-us/ecdn/how-to/configure-local-network-access-policy)). No se encontró la
  confirmación de Chrome.

**A favor, con pruebas:** en ferrebress se midió **en el wifi del local**, con esta clase de equipos (Chrome 156, Windows
y Android): abre en décimas de segundo y un mensaje va y vuelve en 8 ms. El wifi no lo impide. Lo que no dice esa prueba
es qué pasa con internet cortado un rato largo.

**Si igual se quiere,** el punto de partida es el paquete `conexion` de ferre: sin dependencias, unas 1.500 líneas sin
contar pruebas. El de ferrebress (unas 4.500 con pantallas y servidor) está hecho alrededor del espejo.

**Decidido:** la cámara de la laptop (RF-SC-35). Las cámaras de notebook enfocan mal de cerca: qué códigos lee y a qué
distancia se prueba en el local, y buscar por nombre queda a un toque.

## 11. Etapas

Tamaños: XS S M L XL. Cada etapa se usa sola y termina con su auditoría de seguridad.

| Etapa | Qué da | Tarjetas |
|---|---|---|
| **1. Buscar y vender en la laptop** | Un corte no frena las ventas ni pierde lo cobrado | Módulo en el navegador (M) · módulo en el servidor (M) · abrir y recargar sin red (M) · cobrar por el camino nuevo, con hora y precio (M) · interruptor, aviso, lista y tope (S) · para revisar, en Anomalías (S) · auditoría (S) |
| **2. Clientes y correcciones** | A cuenta, cobrar deudas, agregar un cliente, anular y devolver | Copia de clientes, cifrada (M) · a cuenta, deudas y alta (M) · ventas del día, anular y devolver (M) · auditoría (XS) |
| **3. Mercadería** | Recibir, contar, dar de baja, sumar al pedido | Recibir (M) · contar y dar de baja (S) · sumar al pedido (S) · auditoría (XS) |
| **4. Caja** | Abrir y cerrar | Caja y ventas que llegan después (M) |
| **5. El celular** | El interruptor del celular | Prueba en el equipo real, hora al dormir, dos dispositivos (M) · opcional: abrirlo con la huella sin internet (M), que cubre el corte a la apertura |

Después de la 1 conviene usarla un tiempo antes de seguir: puede que un corte de 4 horas no pida más.

## 12. Qué probar en el local antes de construir

1. **Compartir los datos del celular** con la laptop, entrar y vender: ¿hay señal adentro?
2. **La cámara de la laptop:** diez productos de todos los días (una lata, una bolsa, un blíster brillante, un código
   chico). Cuáles lee, a qué distancia y en cuánto tiempo.
3. **Cortar el internet del router** (no el wifi) con Vender abierta: buscar un producto y leer un código.
4. **¿Hay un limpiador** (CCleaner, el del antivirus), o Chrome está puesto para borrar datos al cerrar?
5. **La batería** de la laptop: cuánto dura desenchufada. ¿El corte suele ser de luz?

## 13. Cómo se prueba

- **El módulo:** pruebas unitarias con reloj, red y disco inventados; un corte en cada paso del envío (antes de llegar,
  después de registrar y antes de contestar, después de contestar) y siempre queda una sola vez.
- **De punta a punta,** con el *service worker* puesto y la red cortada: vender, recargar, vender, volver; matar el
  navegador después de «Cobrado» y encontrar la venta; dos pestañas; el servidor que contesta 502 o tarda.
- **La hora:** reloj adelantado, atrasado y cambiado a mitad del corte.
- **Nada se descarta en silencio:** con cada respuesta posible del servidor, la operación termina registrada, para
  revisar o todavía guardada.
- **Versiones:** lo guardado por la versión anterior lo manda la nueva.
- **Seguridad:** una prueba por cada fila de §4; y una que recorre la lista cerrada y falla si aparece una operación
  sin permiso, sin límites o que toca roles, personas, parámetros o claves.
- **En el local:** un corte de verdad, cortando el router una hora con el dueño presente, antes de darla por terminada.

## 14. Comparación con las dos aplicaciones anteriores

Se leyeron sus reglas, sus diseños y su código, solo como referencia.

**Qué hay construido de verdad:**

| | Entrar sin internet | Vender sin internet | Celular y laptop directo |
|---|---|---|---|
| **ferrebress** | **Hecho** y probado por el responsable: la huella del celular (unas 900 líneas) | **Solo escrito:** reglas, pantallas aprobadas y diseño técnico. No hay módulo de ventas en el código | Hecho, con el espejo |
| **ferre** | No | **Hecho:** cola de ventas, conteos y ajustes, con sus pruebas | Hecho, con el espejo |

**Punto por punto:**

| Tema | ferrebress | ferre | Acá | Mejor |
|---|---|---|---|---|
| Qué se guarda | Comandos declarados, firmados y cifrados | El pedido entero: método, ruta y cuerpo | Operaciones de una lista cerrada | ferrebress y acá. Lo de ferre es el agujero de #396 |
| Lo que el servidor rechaza | A «Hecho sin conexión» | **Se borra** y queda en la consola del navegador | A «para revisar» | ferrebress y acá: en ferre se puede perder una venta cobrada sin que nadie lo vea |
| Cuándo pasa por la cola | Solo sin conexión | **Siempre** | Siempre | ferre y acá |
| Número de la operación | Propio | **El de la venta**, lo pone el dispositivo | El de la venta | ferre: más simple. Se tomó |
| Hora | Hora del servidor más cronómetro; «hora no confirmada» | El reloj del dispositivo, sin revisar | Como ferrebress | ferrebress y acá |
| Buscar en un corte | Sí, con una copia sin costos | Solo si se bajó a mano | Sí, el catálogo de siempre | Acá no hay que bajar nada. La copia sin costos no se puede: el precio se calcula en el dispositivo a partir del costo ([permisos](../requerimientos/permisos.md)) |
| Cifrado | Con la huella en el celular, llave del servidor en la compu | No | Llave del servidor | ferrebress protege más el celular, con más piezas |
| Quién lo puede usar | Un permiso propio | Cualquiera | Cualquiera, con los permisos de siempre | Acá: un permiso menos |
| Tope | 24 h desde el último contacto | No tiene | 12 h | Acá: la compu se apaga cada noche, así que alcanza con un día de trabajo |
| Apagar la función con ventas guardadas | Se mandan | **Se pierden,** con aviso | Se mandan | ferrebress y acá |
| Cuenta quitada | Todo a revisión | Se entrega con la sesión cerrada, hasta 30 días, y solo para eso | No sale: se carga como papel | ferrebress y ferre. Acá se deja afuera: pide que el mismo día haya un corte y se quite la cuenta |
| Choques entre dispositivos | Se ven los dos lados y se elige | En los cambios de un producto, gana el último | Vale el primero; la caja, solo en la compu | Acá: más simple para una sola persona |
| Rechazar algo ya hecho | Dice cómo quedan el stock y la caja | Lo descarta | Avisa qué queda sin coincidir | ferrebress. Se tomó la idea, sin corregir el stock y la caja solos |
| Corte a la apertura | El celular entra con la huella | No | Un minuto con los datos del celular; la huella, opcional en la etapa 5 | Acá, si hay señal: no hay nada que construir |
| Tamaño | 14 secciones y 99 escenarios | Chico | 35 requisitos, por etapas | Acá, para un corte de 4 horas por mes |

**Qué se tomó y por qué:** el número que es el de la venta (se puede anular antes de mandarla); el límite de 30 días
(una venta olvidada no obliga a entender versiones viejas para siempre); decir qué queda sin coincidir y decidir todas juntas; la huella del celular como opción; y la medición en el
wifi del local, que corrige lo que este análisis daba por incierto.

**Qué no hace falta:** el espejo; un permiso propio; que nadie decida lo que hizo uno mismo (Actividad ya lo muestra);
la luz en rojo a las 4 horas, que es justo un corte típico; la firma de cada operación con una llave del dispositivo,
además del cifrado; facturar al volver; y una base copiada para buscar.
