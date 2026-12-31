# ADR-0060 — Sin internet: lo cobrado se guarda cifrado en el dispositivo y el servidor lo registra al volver

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-28
- **Requerimientos relacionados:** RF-SC-01 a RF-SC-35, CU-25; RF-GE-03, RF-GE-05, RF-PR-13, RF-US-05, RF-US-10, RF-AU-06,
  RF-AN-03; RNF-12, RNF-14, RNF-15, RNF-28, RNF-29; ADR-0027, ADR-0028, ADR-0029, ADR-0031, ADR-0036, ADR-0050, ADR-0052

## Contexto
El mostrador tiene que seguir vendiendo en un corte. Este ADR decide la base común y la **etapa 1: buscar y vender en la
computadora**, sin cuenta corriente. Hechos que obligan:
- El catálogo ya está en el dispositivo y el *service worker* ya abre la aplicación sin red. Lo que falta es saber quién
  está adentro, los parámetros del precio y un lugar donde guardar lo cobrado: hoy vive en memoria.
- Al apagar la computadora la sesión termina (RF-US-05); lo guardado tiene que llegar al día siguiente.
- La clave contra repetidos dura 24 horas y el permiso para cobrar a un precio, 10 minutos (ADR-0028 §6, ADR-0027 §3).
- Guardar pedidos en el navegador ya se probó y se sacó: cualquiera en esa compu podía dejar uno que corriera a nombre
  de otro.

Lo medido, las fuentes y la comparación con las aplicaciones anteriores: [análisis](../analisis/sin-internet.md).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Qué se guarda | **Operaciones declaradas, de una lista cerrada** | El servidor las entiende y las vuelve a decidir | Hay que declarar cada una |
| | Pedidos HTTP | Nada que declarar | Cualquier ruta, a nombre de cualquiera |
| | La base entera sincronizada | Todo anda sin red | Las reglas del negocio en dos lados |
| Cuándo pasa por ahí | **Siempre, también con internet** | Un solo camino, probado todos los días; resuelve la respuesta perdida | Unos ms más por venta |
| | Solo en un corte | No toca lo de hoy | Se usa poco y se rompe sin que nadie lo note; dos caminos para la misma venta |
| Quién abre lo cifrado | **El servidor** | El dispositivo no necesita llaves viejas; lo plantado no abre | El servidor guarda una llave por ingreso |
| | El dispositivo, y manda en claro | Más simple | Hay que devolverle la llave de ayer, y una llave robada sirve para siempre |
| Quién manda | **La página abierta** | La persona lo ve; usa su sesión | Con la aplicación cerrada no sale |
| | *Background Sync* | Sale con la pestaña cerrada | Lo decide el navegador; apagada la compu no hay sesión |

## Decisión

### 1. El camino de una venta
1. «Cobrar» comprueba los precios como hoy (RF-PR-13), con **3 segundos** de espera. Sin respuesta, sigue con los del
   dispositivo.
2. La venta se escribe en IndexedDB, cifrada, con `durability: "strict"`. Recién ahí dice «Cobrado». Si no se pudo
   escribir, la venta queda en pantalla y lo dice.
3. Pasados los segundos de «Deshacer», sale. **«Deshacer»** la reemplaza por una entrada vacía, que también sale: así el
   orden no queda con huecos. Cada entrada se vuelve a leer justo antes de salir y queda marcada: desde ahí «Deshacer»
   dice que no.
4. El servidor contesta y la entrada se borra.

Con la función desactivada (RF-SC-03), cobrar es lo de hoy.

### 2. Lo que se guarda
- **Una entrada:** número de llave, orden, vector al azar y contenido cifrado. El número de llave y el orden van
  autenticados. El orden se toma dentro de la transacción de IndexedDB, para que dos pestañas no lo repitan.
- **Adentro:** tipo y versión (`sale`, 1), número de la operación (es el de la venta), hora calculada, hora del
  reloj, si había conexión, y la venta: renglones, precios, ganancia, medio, recargo, factura y total.
- **Copia para abrir sin red,** cifrada con la misma llave: quién está adentro, sus permisos, los medios de pago y los
  parámetros del precio. **Sin clientes** en la etapa 1. Si no abre, no hay nadie adentro: no se vende. Se rehace al entrar,
  cuando cambian los permisos y al abrir Vender; quien ya no puede vender la pierde. Cualquier respuesta del servidor,
  también un rechazo, vale más que la copia: si dice que la sesión terminó, la llave y la copia se borran, y queda solo lo
  que falta mandar. Pasadas las 12 horas del último contacto, o si no se sabe cuándo fue, tampoco abre.
- **Lo que hay en el disco pudo cambiarlo cualquiera en ese navegador:** se comprueba al leer. Lo que no es una entrada, o
  no abre, se aparta, se cuenta y no frena a las demás; las fallas se cuentan en memoria. Lo que pasa del tamaño que
  acepta el servidor no se guarda, y lo dice.
- Al activar la función se pide almacenamiento protegido (`navigator.storage.persist()`).

### 3. La llave
- AES-GCM de 256 bits, **una nueva por cada ingreso**. `GET /api/offline/key` da la de esa sesión, con `no-store`: nunca
  en la respuesta de un `POST`, que quedaría guardada con la clave contra repetidos.
- En el dispositivo, partida en dos: una mitad en `sessionStorage` y otra en IndexedDB. «Salir» borra la segunda, y con
  eso muere cualquier copia que Chrome conserve de la pestaña. Cada pestaña tiene su par, y antes de cifrar se comprueba
  que las dos mitades son de la misma llave.
- Con la llave viene el último lugar que el servidor recibió: si se borraron los datos del navegador con el ingreso
  abierto, lo nuevo sigue después de ese lugar y no se confunde con lo ya registrado.
- El servidor la guarda con su cuenta y cuándo se dio. **Se cierra** cuando un ingreso posterior termina de mandar lo
  suyo, o a los 30 días. Lo que llegue con una llave cerrada va a revisar.
- **Los huecos los cuenta el servidor,** cuando el dispositivo dice que ya no tiene nada de una llave, y no importa quién esté
  adentro: la anomalía queda a nombre de quien la usó. Cerrarla, solo la puede su dueño.
- La tabla de llaves y la de operaciones registradas **van en las copias de seguridad** (excepción a las tablas técnicas
  vacías, RF-CF-06): sin ellas, restaurar dejaría lo guardado sin abrir o lo repetiría. La llave sola no abre nada: hace
  falta el disco de esa compu.

### 4. Mandar
- `POST /api/offline/send`, **una entrada por pedido, en orden**, una pestaña por vez (`navigator.locks`); la que llega
  mientras otra manda espera su turno, así lo agregado en el medio también sale. Todo envío tiene un límite de tiempo. Cada intento lleva su
  propia `Idempotency-Key`: lo que evita repetir es el número de la operación, no la memoria de 24 horas. Primero lo de
  ingresos anteriores, después lo de hoy.
- **Cuándo:** al terminar «Deshacer», al entrar, al volver a la pantalla, con el aviso `online` y al reconectarse el canal
  de eventos, que se vuelve a abrir solo también después de un error del servidor (ADR-0030 §1). **Sin temporizador
  propio:** cualquier respuesta del servidor, a cualquier pedido, hace salir lo que espera. Al abrir una página sale todo:
  nada de antes se puede deshacer ya.
- Una entrada que falla 3 veces mientras otras pasan se saltea, queda guardada y se muestra. La que el servidor no pudo
  leer vuelve a probarse al abrir la aplicación.
- Este pedido acepta cualquier versión de la aplicación (no contesta 426): lo guardado sale antes de «Actualizar».

### 5. Lo que hace el servidor
En orden, y con todo lo que escribe en una transacción:

| Paso | Si no |
|---|---|
| Tamaño: hasta 100 KB, como todo pedido. Por cuenta, hasta 1000 envíos por hora y 200 para revisar | «Ahora no» |
| ¿Conoce la llave? | «Ahora no». **Nunca se descarta:** puede ser una copia restaurada |
| ¿La llave es de la cuenta de la sesión? | «Ahora no»: espera a su dueño. Nunca se registra. A quien tiene «Resolver anomalías del negocio» le dice además si no se puede leer o si es de una cuenta quitada, para que la saque |
| ¿Abre? | «No se pudo leer»: el dispositivo la aparta, la muestra y no la borra |
| ¿Ese lugar está libre? Si ya llegó lo mismo, contesta lo mismo | Otro contenido en ese lugar: «No se pudo leer» |
| ¿El número de la operación es nuevo? | A revisar: ya es de otra |
| ¿Tiene la forma, los límites y el permiso de hoy? ¿La llave está abierta? | A revisar |
| ¿Es posible la hora? No antes de que se dio la llave ni de la última registrada con ella; no después de ahora | Se acota y se marca |
| Vuelve a calcular precios y total, y **registra lo cobrado** | La diferencia abre su anomalía |

- La venta queda en el día y la hora en que se hizo; en Actividad, además, cuándo llegó y «Hecho sin internet».
- **Anomalías:** precio distinto del vigente o a mano (los tipos de hoy); ventas que entran en otro día o en una caja ya
  cerrada (**una sola** por envío); un hueco en el orden; hora acotada; y «Venta sin internet para revisar».
- **Una para revisar guarda todos los motivos que la frenan,** no solo el primero, y se muestran todos. **«Registrar igual»**
  los acepta juntos y vuelve a comprobar todo lo demás: si aparece uno nuevo, sigue para revisar con ese también. Lo que no
  se puede escribir (un producto que no existe, un número ya usado) no lo acepta nadie.
- **Un reloj del servidor adelantado no fija nada:** lo que quedó con fecha futura no cuenta como «no antes de», y una
  llave dada así cuenta como dada en el momento. Su fecha guardada no cambia: un reloj atrasado tampoco la envejece.
- El contenido que no tiene la forma esperada se muestra solo como texto.
- **Lo viejo se borra a los 180 días,** en la tarea del día (ADR-0037) y con su cuidado con el reloj: las llaves con lo que
  llegó con ellas, siempre juntas, y las revisiones decididas. Una sin decidir queda.
- **«Sacarla»** (`POST /api/offline/discard`) solo anota en Actividad quién sacó cuántas y por qué (no se pueden leer, o son de una cuenta quitada), con el permiso «Resolver anomalías del negocio»; después
  las borra el dispositivo. Que faltan se sabe aparte, por el hueco en el orden.
- **Quitar una cuenta cierra sus llaves,** también en una copia que se restaura.
- **En preproducción no queda nada de esto** al restaurar una copia de producción: ni llaves, ni lo que llegó, ni lo que
  espera una revisión. Nadie tiene que poder registrar allá una venta real, y revisar es trabajo de producción.

### 6. La hora
La del servidor en el último contacto más lo que midió `performance.now()`. Al recargar, el tramo entre las dos páginas
lo completa el reloj. Si reloj y cronómetro no coinciden, la hora queda marcada «según el dispositivo» y vale
el que diga que pasó más: con la máquina dormida el cronómetro puede pararse. Un reloj anterior al último contacto no
dice cuánto pasó, y la copia no abre.

### 7. Detectar el corte
Por lo que pasa con los pedidos (sin respuesta, 502 a 504, o la espera agotada), no por `navigator.onLine`. No distingue
internet caído de servidor caído: se hace lo mismo. **Tope:** 12 horas desde el último contacto. Con Vender abierto lo mira
**un temporizador de un minuto** (RNF-28), que solo compara dos horas: ningún evento avisa que pasó el tiempo, que la
computadora durmió ni que el servidor falta mientras nadie le pide nada.

### 8. Al otro día
El ingreso avisa que hay ventas de ayer (el orden y la llave no van cifrados: alcanza para saber que hay algo, no qué).
Al entrar la misma persona salen solas y después dice cuántas y por cuánto, con la lista. No se pide confirmar antes: una
venta que no reconoce se anula como cualquier otra.

### 9. El módulo
`src/modules/offline-queue/{shared,client,server,migrations}`, sin librerías nuevas ni nada de Ferrebress. Solo para
probarlo, `fake-indexeddb` (Apache 2.0, sin dependencias): la base del navegador, en Node.

| El módulo | La aplicación |
|---|---|
| Guardar, cifrar, ordenar, apartar, mandar, calcular la hora | `sale`: su esquema y cómo se registra (`src/backend/sell`) |
| Llaves, operaciones registradas, huecos, topes | Quién está adentro y con qué permisos |
| Contestar «registrada», «para revisar», «ahora no», «no se pudo leer» | Anomalías, Actividad, textos y pantallas |

La primera carga suma lo que decide si hay corte y el aviso (hasta 3 KB); el resto se carga aparte y queda entre los
archivos guardados. Se mide con un tope propio en `pnpm size`.

### 10. Pantallas
Sin piezas nuevas: la franja de «Sin conexión» (`Banner`), el panel lateral, la lista, la ventana y la tarjeta de
Configuración que ya existen.

| Momento | Qué se ve |
|---|---|
| Corte | Franja: «Sin internet: seguí vendiendo. Precios y stock de las 10:40.» |
| Con ventas guardadas | En la misma franja, el botón «3 ventas guardadas», que abre la lista |
| Lo que no anda | «Cuenta corriente» apagada, «Necesita internet»; elegir un cliente, igual; al escanear, «Buscar por nombre» en lugar de «Usar el celular» |
| Volvió | «Mandando 2 de 3 ventas…» y «Se guardaron 3 ventas por $ 89.000.» |
| Una para revisar | La franja lo dice, con «Ver cuál»; en Anomalías, «Sin internet», con «Registrar igual» y «No registrar» |
| Una que no se puede leer | Franja «1 venta no se puede leer. No se va a registrar.», con «Ver qué pasó»; en la lista, «Sacarla», que pide confirmar (RF-SC-36) |
| «Salir» | «Hay 3 ventas sin mandar», con «Quedarme» como acción principal |
| Al otro día | Franja en el ingreso; al entrar, «Se guardaron 3 ventas de ayer», con «Ver cuáles» |
| Corte a la apertura | En el ingreso: «Para entrar, compartí los datos del celular con esta compu.»; adentro, «Listo: podés seguir sin internet.» |
| Otra persona | «Hay cosas sin mandar de otra persona.» |
| De una cuenta quitada, a quien puede sacarlas | «1 venta es de una cuenta quitada. No se va a registrar.», con «Ver qué pasó» |
| Un corte sin saber desde cuándo | «Sin internet, y no sabemos desde cuándo.» |
| El cierre de una caja a la que le llegaron ventas | «Llegaron después 2 ventas por $ …», con cuánto de cada medio |
| Configuración | Tarjeta «Sin internet» con su interruptor; en el celular, «Por ahora, solo en la compu.», sin interruptor, hasta la etapa 5 |

### 11. De qué depende
**El *service worker* comprueba lo que sirve** (NEW-21): si no, desde ese navegador se podría cambiar el código guardado de
la aplicación, que correría cuando entra la persona siguiente, y el cifrado no serviría de nada. La función no se enciende
hasta que eso, la reparación de la página guardada y la recarga al salir estén en producción.

## Justificación
- **Seguridad y resguardo (1):** una venta cobrada no se pierde al cerrar ni al apagar; nada corre a nombre de otro; el
  servidor decide todo de nuevo.
- **Batería y datos (2):** nada en segundo plano; unos 2 KB por venta.
- **Velocidad (3):** cobrar no espera a la red; la escritura tarda pocos ms.
- **Agentes (4):** un camino para la venta, no dos; el módulo se entiende sin conocer Ferrebress.
- **KISS:** el *service worker* no cambia de tarea, no hay librerías ni piezas de pantalla nuevas.

## Lo que se pierde
- **El cifrado no protege** de quien usa la compu con la sesión abierta (también en una pestaña que quedó abierta), de una
  extensión del navegador ni de un programa malicioso. Tampoco si se cierra Chrome sin «Salir» y el navegador restaura la
  pestaña: la llave sigue ahí hasta «Salir» o hasta otro ingreso. Quien copió la llave de una sesión abierta puede plantar ventas hasta que se cierre: se ven en la lista y en
  la caja.
- **Borrar no se puede impedir.** Un hueco en el medio se nota; las últimas borradas, no. Tampoco una venta que nunca se
  cargó, como hoy.
- Hasta que sale, lo guardado está en un solo disco.
- **Sin abrir nada se ve** cuántas entradas hay, en qué orden, de qué ingreso, su tamaño y el número de cada operación; no
  qué se vendió ni quién.
- Los topes del dispositivo (12 horas, tamaño, «Deshacer») son una cortesía: el que decide es el servidor.
- La copia del catálogo sigue sin cifrar (ADR-0029).
- En un corte, una pestaña nueva no abre: la mitad de la llave es de la pestaña que ya estaba. Se sigue en esa. Y si alguien
  entra en otra pestaña, la que estaba pierde la suya y no cobra.
- En un corte, dos personas no se pueden turnar en la misma compu. Está pensado para una sola persona en el mostrador.
- Lo guardado por una cuenta quitada no sale: se saca de la compu y se carga como ventas en papel.
- «Sin internet» lo dice el dispositivo: alguien podría decirlo para cobrar un precio viejo. Queda la anomalía.
- Un conteo de stock hecho con otro dispositivo durante el corte ya ve el faltante: cuando llega la venta, se descuenta de
  nuevo. Lo corrige el próximo conteo.
- Una fila más por venta en la base, y una llave por ingreso: un ingreso cuenta como un cambio para las copias de
  seguridad.
- Restaurar una copia anterior al último ingreso deja lo que esperaba en los dispositivos sin su llave: queda a la vista y
  se carga como ventas en papel.

## Se revisa si
`js.firstLoad` pasa 95 KB, las ventas para revisar dejan de ser raras, hay más de una persona en el mostrador, o se
empiezan a emitir facturas.
