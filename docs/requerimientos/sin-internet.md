# SC — Trabajar sin conexión en el mostrador

Quien atiende el mostrador sigue vendiendo aunque se corte internet, y todo se actualiza solo al volver. Está pensado para
un comercio chico: un local, con una computadora y un celular, y cortes de unas horas. Caso de uso:
[CU-25](../casos-de-uso/CU-25-sin-internet.md). Mediciones, opciones técnicas, seguridad y etapas:
[analisis/sin-internet.md](../analisis/sin-internet.md).

**Tipos:** `[SI]` es lo que decidió el responsable. `[OK]` es un detalle resuelto con la opción más simple. Hasta que se
construya cada etapa, vale lo de hoy (vender en papel, RF-VE-05).

**Palabras:** un **corte** es cuando el dispositivo no llega a Ferrebress: porque no hay internet, porque el servidor
no anda o porque no contesta a tiempo. Para quien vende es lo mismo. Lo **guardado** es lo que se hizo y todavía no
llegó al servidor.

## Alcance

- **RF-SC-01** `[SI]` **Solo las operaciones del mostrador** funcionan en un corte. Cuáles sí y cuáles no, en «Qué
  entra y qué no». Lo demás dice «Necesita internet» y no se puede tocar.
- **RF-SC-02** `[SI]` **Se activa y se desactiva desde Configuración**, «Seguir trabajando sin internet». Al principio
  está **activado en la computadora y desactivado en el celular**. `[OK]` Es una preferencia de cada persona con un
  valor para sus computadoras y otro para sus celulares; cada dispositivo muestra solo el suyo.
- **RF-SC-03** `[OK]` **Desactivado, todo queda como hoy:** nada se guarda en el dispositivo y en un corte se vende en
  papel. Desactivarlo con algo guardado no lo borra: deja de guardar cosas nuevas y lo que hay sale igual.
- **RF-SC-04** `[OK]` **Un corte no da permisos nuevos:** cada operación pide el permiso de siempre, con los últimos que
  el dispositivo conoció.
- **RF-SC-05** `[OK]` **El papel sigue estando** (RF-VE-05): para un corte que no entra en estas reglas, una laptop rota
  o un corte de luz.

## Durante el corte

- **RF-SC-06** `[SI]` **Se busca y se escanea en la copia del dispositivo,** con su precio y su stock. `[OK]` La
  pantalla dice de cuándo son («Precios y stock de las 10:40»). El stock que se muestra ya descuenta lo vendido en ese
  dispositivo.
- **RF-SC-07** `[SI]` **Se cobra normalmente.** No aparece ninguna ventana ni un paso de más: arriba dice «Sin internet:
  seguí vendiendo», con cuántas ventas hay guardadas. `[OK]` La pantalla dice «Cobrado» recién cuando la venta quedó
  escrita en el disco. Si no se pudo escribir, dice «No se pudo guardar: anotala en papel» y la venta queda en pantalla. Lo mismo, y
  sin decir antes «Cobrado», en una pestaña que en un corte ya no tiene su llave (alguien entró en otra): la franja lo dice
  también («Sin conexión»).
- **RF-SC-08** `[OK]` **«Deshacer» funciona igual** (RNF-08): dentro de esos segundos, la operación no sale. Si ya salió,
  lo dice y manda a anularla en Ventas del día.
- **RF-SC-09** `[OK]` **Lo guardado aguanta** recargar la página, cambiar de pantalla, cerrar la pestaña, cerrar Chrome
  y que se apague la computadora, también de un día para el otro. No aguanta que se borren los datos del navegador, una
  ventana de incógnito ni que se rompa o se pierda la computadora.
- **RF-SC-10** `[OK]` **La aplicación abre sin internet** en una computadora con la sesión abierta: recargar o cambiar de
  pantalla no corta el trabajo.
- **RF-SC-32** `[SI]` **Entrar necesita internet, solo por un minuto.** Si la computadora se apagó o se cerró
    Chrome, la sesión terminó (RF-US-05). `[OK]` Si el corte agarra la apertura, o si se apaga durante un corte, se
  comparten los datos del
  celular hasta entrar. Cuando ya se puede cortar, la pantalla lo dice: «Listo: podés seguir sin internet». Sin señal en
  el celular, papel.
- **RF-SC-11** `[OK]` **Hay un tope de 12 horas** desde el último contacto con el servidor, que se cambia en
  Administración (RF-CF-03; de 1 a 24): alcanza para un día de trabajo entero. Desde una hora antes, el aviso lo dice.
  Pasado el tope no se cobran más hasta un contacto: un minuto con los datos del celular, o papel. Vender se cierra solo
  («No se pudo cargar») y, al volver el servidor, se abre con la venta que se estaba armando. Una computadora dormida o
  con el reloj cambiado no estira el tope: vale el más largo entre el reloj y lo que midió la página, y un reloj anterior al
  último contacto no abre. Si no se sabe cuándo fue el último contacto (una pestaña abierta en el corte), tampoco se cobra,
  y dice eso: «Sin internet, y no sabemos desde cuándo». **El tope es para vender, no para mandar:** lo guardado sale igual al día siguiente.
- **RF-SC-12** `[OK]` **Lo guardado se ve:** tocar el aviso abre la lista, con la hora, qué es y el importe, para no
  volver a cargar a mano una venta que ya está.
- **RF-SC-33** `[OK]` **Apagar la computadora con algo sin mandar:** la lista dice «Si apagás la compu no se pierden:
  salen cuando
  vuelvas a entrar», y cómo mandarlas ya (compartir un minuto los datos del celular). El navegador no deja mostrar un
  texto propio al apagar, así que el aviso está a la vista todo el corte. **Hasta que salgan, esas ventas están solo en
  esa computadora:** no van en la copia de seguridad de ese día.
- **RF-SC-34** `[OK]` **Al otro día,** la entrada dice «Hay ventas de ayer sin mandar en esta compu. Salen cuando entre
  quien las hizo. Si ya no tiene cuenta, las saca quien puede «Resolver anomalías del negocio»». Al entrar esa persona salen primero, antes de vender, con su día y su hora. La caja de ayer, si quedó abierta, se cierra
  sola con la primera venta de hoy, después de ellas (RF-VE-09). Al terminar dice cuántas fueron y por cuánto, con la lista a un toque, y queda **una** anomalía con todas
  juntas: son ventas que entran en otro día.

- **RF-SC-35** `[SI]` **Para leer códigos en un corte, la cámara de la computadora.** El celular no se enlaza para esto.
  `[OK]` Un lector de mano que escribe como teclado anda sin cambios (RF-TE-14). Si la cámara no lee, la ventana de
  escanear ofrece «Buscar por nombre», y Alt + B lleva al buscador. «Usar el celular» no aparece durante un corte.

## Al volver

- **RF-SC-13** `[SI]` **Sale solo,** sin tocar nada, **una sola vez y en el orden en que se hizo.** `[OK]` Hace falta
  que la aplicación esté abierta y a la vista, y la persona adentro: si la sesión venció, pide entrar (RF-US-10) y
  después sale.
- **RF-SC-14** `[OK]` **Dice qué pasó,** una vez: «Volvió internet: se guardaron 24 ventas por $ 412.000». Si algo quedó
  para revisar, lo dice con su detalle.
- **RF-SC-15** `[SI]` **El servidor no frena lo que ya pasó en el mostrador:** lo registra y manda a Anomalías lo que no
  cierra. `[OK]` Una venta queda **al precio que se cobró**, aunque haya cambiado mientras tanto.
- **RF-SC-16** `[OK]` **Solo queda sin registrar, «para revisar» en Anomalías,** lo que el servidor no puede registrar
  por su cuenta: la persona ya no tiene el permiso; el producto o el cliente ya no existe; lo que se corrige no está; o
  los datos no tienen sentido; o pasaron más de 30 días desde que se hizo. Quien tiene «Resolver anomalías del negocio» elige
  «Registrar igual» o «No registrar», con un comentario si quiere. «No registrar» avisa lo que deja: el
  producto salió y la plata entró, así que el stock y la caja no van a coincidir. **Una operación nunca frena a las que
  siguen.**
  `[OK]` Se ven todos los motivos, el cliente y la cantidad de cada producto. **Vale lo que la persona vio:** si al decidir
  hay otro motivo, no se registra, y la lista se actualiza y lo dice. **Se puede decidir una venta propia** (en un comercio
  chico el permiso lo puede tener una sola persona), siempre con la huella en Actividad: quién decidió, quién la hizo y qué
  venta era, también si no se registró.
- **RF-SC-17** `[OK]` **Lo guardado se borra del dispositivo solo cuando el servidor contestó** que lo registró o que lo
  dejó para revisar.
- **RF-SC-36** `[SI]` **Una venta guardada que no se puede leer** (se dañó en esa compu) no se registra, y se dice: la franja
  «1 venta no se puede leer. No se va a registrar.», la lista y «Salir». Quien tiene «Resolver anomalías del negocio» la puede sacar
  con «Sacarla», que pide confirmar porque no se puede recuperar; queda en Actividad quién la sacó. Necesita internet. Sin
  ese permiso, la lista dice cuál hace falta. Si alguien sabe qué venta era, se carga en papel (RF-VE-05).
- **RF-SC-18** `[OK]` **Cada operación queda con la hora en que se hizo,** en la venta, en el stock y en la caja de ese
  día. Un reloj mal puesto no la cambia: la hora se calcula desde el último contacto con el servidor. Si no se puede
  saber, lleva la del dispositivo, marcada, nunca antes del último contacto ni después de la llegada. Si la caja de ese día ya
  estaba cerrada, su cierre dice qué llegó después, cuánto y con qué medio de pago.
- **RF-SC-19** `[OK]` **En Actividad** cada una dice quién la hizo, a qué hora, a qué hora llegó y «Hecho sin internet»
  (RF-AU-06).

## De quién es y quién lo ve

- **RF-SC-20** `[SI]` **Lo guardado es de quien lo hizo** y solo sale con esa persona adentro. Nunca a nombre de otra.
- **RF-SC-21** `[SI]` **Se guarda cifrado,** con una llave que el servidor da en cada ingreso y que «Salir» inutiliza.
  Otra cuenta, en ese mismo navegador, no lo puede leer, cambiar ni dejar preparada una venta a nombre de otro. No
  protege de quien usa la compu con la sesión abierta, ni de un programa malicioso.
- **RF-SC-22** `[OK]` **Solo operaciones de la lista de «Qué entra».** Nada que cambie permisos, personas, parámetros,
  claves o listas de precios se puede guardar ni mandar por este camino.
- **RF-SC-23** `[SI]` **«Salir» con algo guardado:** con internet, primero lo manda. Sin internet, **quedan guardadas**, y
  antes de salir dice cuántas: «Hay 3 ventas sin mandar. Quedan guardadas en esta compu y salen cuando vuelvas a entrar
    acá», con «Quedarme» y «Salir», y que sin internet nadie va a poder vender en esa compu. Se pierden si esa persona
  no vuelve a entrar ahí o si se borran los datos de Chrome.
- **RF-SC-24** `[SI]` **Si entra otra persona,** ve solo «Hay cosas sin mandar de otra persona», sin nombre, cantidades ni
  importes. No las puede ver, mandar ni borrar. `[OK]` La excepción es quien tiene «Resolver anomalías del negocio»: si alguna no se va a
  registrar nunca, porque está dañada (RF-SC-36) o porque le quitaron la cuenta a quien la hizo (RF-SC-25), sabe cuántas son
  y las puede sacar; no de quién ni de cuánto.
- **RF-SC-25** `[OK]` **Cuenta quitada** (RF-US-31): el dispositivo borra la copia del catálogo y lo demás, como hoy. Lo
  guardado queda cerrado y no sale: esas ventas se cargan como ventas en papel (RF-VE-05). A quien entra en esa compu con
  «Resolver anomalías del negocio», la franja le dice «1 venta es de una cuenta quitada. No se va a registrar.», y la puede sacar como
  dice RF-SC-36.
- **RF-SC-26** `[OK]` **Privacidad** (RF-US-13) dice qué queda en el dispositivo, cifrado, y hasta cuándo.

## Con el celular también activado

- **RF-SC-27** `[OK]` **Cada dispositivo guarda y manda lo suyo,** y no ve lo del otro hasta que vuelve internet. Las
  ventas de los dos se suman; el stock descuenta las dos.
- **RF-SC-28** `[OK]` **La caja se abre y se cierra solo en la computadora** durante un corte. El celular dice «La caja
  se cierra en la compu».
- **RF-SC-29** `[OK]` **Lo mismo hecho en los dos** (anular la misma venta, recibir el mismo pedido): vale lo primero que
  llega. Lo segundo, si no cambia nada, se ignora; si cambia algo, queda para revisar.
- **RF-SC-30** `[OK]` **Un celular con datos móviles no está en un corte:** trabaja como siempre.

## El módulo

- **RF-SC-31** `[OK]` Lo que guarda, cifra, ordena y manda es un **módulo reutilizable** que no sabe nada de Ferrebress.
  Su límite, en el análisis §9.

## Qué entra y qué no

| Operación | En un corte | Por qué | Etapa |
|---|---|---|---|
| Buscar por nombre y escanear **con la cámara de la compu** | Sí | El catálogo ya está en el dispositivo y leer un código no usa la red (RF-SC-35) | 1 |
| Vender y cobrar: efectivo, Mercado Pago, transferencia, débito, crédito | Sí | Es la razón de la ampliación. Ferrebress solo anota el medio; que el posnet o la billetera anden es aparte | 1 |
| Precio a mano, factura A o B | Sí | La factura es un dato, no se emite (RF-VE-03) | 1 |
| Vender a cuenta | Sí, a un cliente conocido y no bloqueado | Necesita guardar los clientes en el dispositivo | 2 |
| Ver las ventas del día, anular o devolver | Sí, las que el dispositivo conoce | Corregir un error con el cliente adelante | 2 |
| Cobrar una deuda | Sí, con la deuda «según las 10:42» | El cliente vino a pagar. El servidor reparte el pago al llegar; si la deuda subió, el resto queda debiendo | 2 |
| Agregar un cliente | Sí, sin logo | Una factura A a una empresa nueva | 2 |
| Recibir mercadería a mano, sin pedido o contra uno ya enviado | Sí, sin foto | El proveedor no espera | 3 |
| Contar y dar de baja | Sí | El conteo vale para su hora: lo que se movió después en el otro dispositivo se le suma o se le resta | 3 |
| Sumar productos a un pedido en borrador | Sí, solo sumar | Sumar no pisa lo que haya hecho otro; cambiar el pedido entero, sí | 3 |
| Abrir y cerrar la caja | Sí, en la compu | El día termina igual. Se carga lo contado; la diferencia se ve al volver, cuando está todo | 4 |
| Asociar un código desconocido | No | La venta sigue buscando por nombre; al volver se vuelve a escanear | — |
| Leer fotos con IA | No | La IA está afuera | — |
| Planillas, precios, % de ganancia para todos | No | Cambian los precios de todos y salen de archivos nuevos | — |
| Marcar un pedido como enviado | No | Es administración: puede esperar | — |
| Bloquear o editar clientes, facturas, costos fijos | No | Pueden esperar unas horas | — |
| Reportes, Anomalías, Actividad, Procesos | No | Se calculan o viven en el servidor | — |
| Administración, Roles, Claves | No | Cambian lo que puede hacer cada persona: el servidor las tiene que ver en el momento | — |
| Entrar desde cero | No | Lo verifican Google y el servidor (RF-US-01) | — |

## Reglas aprobadas que cambian

El responsable aprobó cambiar las dos `[SI]`. Rigen desde que se construye la etapa 1.

| Regla | Hoy | Queda |
|---|---|---|
| **RNF-15** `[SI]` | Sin modo offline: se vende en papel | El mostrador sigue con RF-SC; el papel, para lo que no entra |
| **RF-VE-05** `[SI]` | Si se corta internet se vende en papel | Igual, solo cuando RF-SC no alcanza. La carga de papel no cambia |
| `vision.md`, fuera del alcance | «Funcionamiento sin internet» | Sale de esa lista |
| **RF-GE-03** `[OK]` | El cobro espera en un aviso, en memoria | Con la función activada, queda guardado y sigue la venta siguiente |
| **RF-GE-05** `[OK]` | Lo pendiente se pierde al cerrar la aplicación | Las operaciones de la lista, no |
| **RF-PR-13** `[OK]` | Si el precio cambió, no se cobra | Con conexión, igual. En un corte se registra lo cobrado, con anomalía |
| **RNF-29** `[OK]` | Al «Salir» no queda nada | Queda lo guardado sin mandar, cifrado (RF-SC-21, RF-SC-23) |
| **RF-US-31** `[OK]` | La cuenta quitada borra todo | Antes entrega lo guardado (RF-SC-25) |
| **RF-AU-06**, **RF-AN-03**, **RF-US-13** | — | Suman la marca «Hecho sin internet», sus anomalías y el texto de Privacidad |

**No cambian:** RNF-17 (la versión nueva se toma al abrir, nunca a mitad de una venta), RNF-14 (nada en segundo plano),
RF-US-05 y RF-US-09 (cuánto dura cada sesión).
