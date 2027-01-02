# GE — Comportamiento común

Lo que pasa igual en todas las pantallas: errores, conexión, versiones, cámara y lectura de fotos con IA.

## Errores y conexión
- **RF-GE-01** `[OK]` **No se pudo cargar:** la pantalla lo dice y ofrece «Reintentar». No hay
  reintentos solos.
- **RF-GE-02** `[OK]` **No se pudo guardar:** lo cargado queda en pantalla, con el aviso y «Reintentar».
- **RF-GE-03** `[OK]` **Sin conexión:** un aviso fijo arriba; lo que se está cargando queda en pantalla. Al
  tocar «Cobrar» sin conexión, la pantalla se libera con «Cobrado» y el cobro queda esperando en el aviso que no
  se cierra solo, con «Reintentar» (RF-GE-05), hasta que vuelve la conexión; si no vuelve, se vende en papel
  (RF-VE-05).
- **RF-GE-04** `[OK]` **Versión nueva que obliga a recargar** (el servidor no acepta la versión del
  dispositivo): aviso «Hay una versión nueva» con «Actualizar». La venta que se estaba armando se
  conserva al recargar.
- **RF-GE-05** `[OK]` Si falla el guardado de una acción con Deshacer (RNF-08), que sale unos segundos
  después, aparece un aviso que no se cierra solo («No se pudo guardar el cobro de $ X») con
  «Reintentar», aunque el usuario ya esté en otra tarea. Si se mandó y no llegó la respuesta, el aviso no dice que no se guardó: «Guardar el
  cobro de $ X. No sabemos si se guardó. Fijate en Ventas del día antes de cobrar de nuevo.» Lo que no es una venta: «Fijate antes de
  hacerlo de nuevo.»; lo que no es guardar (anular, empezar una copia): «No sabemos si se hizo. Fijate antes de hacerlo de
  nuevo.» Lo pendiente queda en memoria mientras la
  aplicación esté abierta. Cerrar la pestaña manda lo pendiente sin mostrar nada. **Al «Salir»**, cada
  pestaña manda antes lo que espera su «Deshacer» y termina lo que está en camino, tenga o no «Deshacer», y recién después
  se cierra la sesión. Una venta cuenta desde que se toca «Cobrar», también mientras se comprueban sus precios; si cambiaron
  (RF-PR-13), no se cobró y sigue contando como no guardada. Si quien vendía ya salió, no se cobra. Si algo
  no se guardó, en cualquier pestaña, no sale todavía: la ventana «Falta guardar algo antes de salir» lo muestra uno por
  uno, con su importe si es una venta, y dice cuál de los tres casos es: no se guardó; no se sabe (hay que fijarse antes
  de hacerlo de nuevo; una venta, en Ventas del día); o espera la respuesta del servidor. Lo que había fallado **no se
  manda solo**, porque la persona pudo hacerlo otra vez a mano: elige «Reintentar» o «Descartar» en cada uno, y sin nada
  pendiente sale solo. La opción principal es «Quedarme»; «Salir igual» avisa que se pierde y, a quien puede, que una
  venta se carga después en «Cargar ventas en papel» (RF-VE-05). No se guarda nada en el dispositivo. Lo que hizo una
  cuenta **nunca** se guarda a nombre de otra que entró después en ese navegador: el servidor lo rechaza.

## Cámara
- **RF-GE-06** `[OK]` Si la cámara no se puede usar, la ventana de la cámara lo dice en lugar de la imagen,
  siempre con «Reintentar»; en la laptop ofrece además «Usar el celular»:
  - Chrome la tiene bloqueada: «La cámara está bloqueada», con los pasos para habilitarla en Chrome.
  - No hay cámara: «No encontramos una cámara», con «Conectá una cámara y tocá «Reintentar»».
  - Otra aplicación la está usando: «La cámara la está usando otra aplicación», con «Cerrá esa aplicación
    y tocá «Reintentar»».
- **RF-GE-19** `[SI]` **Una foto se saca igual en todos lados.** En la laptop, el botón abre siempre la misma ventana, que
  **pregunta con qué cámara**: la del **celular** (el botón principal; sin uno conectado, muestra cómo conectarlo, RF-US-06) o la de la
  computadora. Ninguna se prende antes de elegirla; después se puede cambiar. «Elegir un archivo» queda adentro. Escanear un código
  pregunta igual (RF-VE-01). Sin internet no hay qué elegir: abre la de la computadora. La foto se revisa ahí: «Usar esta foto», o sacar otra. Vale para productos (RF-IN-11), remitos
  (RF-CO-02), facturas (RF-CO-04), hojas del cuaderno (RF-VE-05) y comprobantes (RF-RE-03). En el celular, la foto se
  saca con su cámara, como siempre. Logos y capturas de pantalla no son fotos: se suben como archivo. Con el celular:
  - Abre la cámara sobre cualquier pantalla, diciendo de qué es la foto, y la manda al sacarla («Reintentar» si no llega).
  - Cancelar en la laptop cierra la cámara del celular; si estaba bloqueado, se cierra al volver. Cerrarla ahí sin sacar la foto lo avisa en
    la laptop. «Pedirla de nuevo» está siempre, también mientras espera.
  - No se pierde si el celular se bloquea apenas la sacó, ni si la pestaña de la laptop quedó oculta o se cortó la conexión:
    al volver, la laptop la pide otra vez y el celular la manda de nuevo.
  - Cada pedido es de una sola foto: la de otro producto, de otra pantalla o de un pedido cancelado no se usa.
  - Pedirla, mandarla y recibirla exige el permiso de la pantalla que la usa. El servidor la pasa sin guardarla ni anotarla.
  - Vale también con la cámara de la laptop bloqueada (RF-GE-06); sin internet no se ofrece.

## Lectura de fotos con IA
Vale para remitos y facturas (RF-CO-02, RF-CO-04), hojas del cuaderno (RF-VE-05) y comprobantes de
costos fijos (RF-RE-03).
- **RF-GE-07** `[OK]` Salir de la pantalla sin confirmar la lectura la descarta: no queda una lectura a
  medio verificar para retomar. La foto se borra al confirmar o descartar la lectura (RNF-01), salvo la que
  se guarda como ejemplo (RF-GE-10); las
  abandonadas se borran a los 7 días, sin aviso. La pantalla no dice que la foto queda guardada.
- **RF-GE-08** `[OK]` **Tope de gasto** (RNF-23): al 80 % del tope del mes, el recuadro de la foto avisa
  «Se usó el 80 % del gasto en IA del mes»; al 100 %, dice que este mes las fotos no se leen y abre el
  formulario para cargar a mano.
- **RF-GE-09** `[OK]` Si la lectura no responde en 30 s o falla, se muestra «No se pudo leer la foto» con
  «Reintentar» (no se paga dos veces) y «Cargar a mano». Una que se ve en vivo (ADR-0034 §9) y ya empezó puede seguir hasta 90 s,
  mientras no pasen más de 35 s sin señales; si se corta a la mitad, la pantalla lo dice: en el cuaderno y el
  remito, que pueden faltar renglones; en la factura y el comprobante, «La lectura se cortó». En los cuatro se puede
  dejar de esperar con «Dejar de leer» (RF-VE-05, RF-CO-02, RF-CO-04, RF-RE-03).
- **RF-GE-10** `[OK]` **Fotos de ejemplo** (ADR-0034 §1): mientras no hay un modelo de IA elegido,
  las fotos no se leen: la pantalla muestra la foto junto al formulario para cargar a mano, con el aviso «Las fotos
  todavía no se leen solas: cargá los datos mirando la foto.». Ningún texto promete que la foto se lee sola (bajo
  «Fotografiar una factura» dice «Queda a la vista para cargarla; si todavía no la pagaste, queda en «Para
  pagar»»; mientras la foto sube, «Guardando la foto…»). Al confirmar, el
  servidor guarda la foto con lo confirmado como **ejemplo**, para comparar modelos, hasta juntar 6 remitos, 6
  facturas, 4 hojas del cuaderno y 4 comprobantes; las de un tipo que ya está completo se borran como
  siempre. Con los 20, deja el aviso por permiso «Ya están las fotos para la prueba de IA» en
  Parámetros para quien tiene «Parámetros»; mientras existan, Parámetros le muestra cada foto con lo cargado
  para revisarlo (RF-AN-03). Las
  fotos de los ejemplos solo las ve quien tiene «Parámetros»; nunca salen
  del servidor salvo hacia un modelo que se compara. Al elegir el modelo quedan guardadas, sin sumarse otras, hasta que
  quien las ve las borra con «Borrar las fotos de ejemplo», que pregunta antes.
- **RF-GE-11** `[OK]` **Modelo elegido sin su clave** (RNF-31): si falta la clave, o se la borra, las fotos no se leen y
  todo sigue como sin IA: la foto a la vista junto al formulario, con el mismo aviso de RF-GE-10. No se guarda ningún
  ejemplo ni se paga nada. A quien carga el dato no le cambia nada saber que falta una clave; lo dice «Claves de servicios».
- **RF-GE-12** `[OK]` **La versión a la vista:** la pestaña del navegador dice «Ferrebress · v0.<número>» (en
  preproducción, «Preproducción · Ferrebress · v0.<número>»), y Configuración la dice al pie de «Tu cuenta», también
  en el celular, que no tiene pestaña. Es la versión de la página que está abierta, no la del servidor. El número
  crece solo con cada merge a `main`; el 0 dice que todavía no hay producción y pasa a 1 al lanzarla (ADR-0041 §6).
  El nombre de la aplicación instalada no cambia.
- **RF-GE-13** `[SI]` **Descartar pregunta antes:** «Descartar» en Parámetros y en Horario del local (también en los ajustes de las copias)
  y en Roles, y «Cancelar» en un rol nuevo, con cambios sin guardar abren «¿Descartar los cambios?», con «Volver»,
  donde empieza el cursor, y «Descartar»; Esc la cierra y no se pierde nada. Sin cambios no hay pregunta. En
  Roles pregunta lo mismo al elegir otro rol, al tocar «Nuevo rol» y, en el celular, al volver a la lista. **Irse de una
  pantalla de Administración** con cambios sin guardar (por otra pestaña, el menú, un enlace, un atajo, las flechas, «Salir» o el
  botón de atrás del navegador) pregunta lo mismo, una sola vez; «Volver» deja todo como estaba escrito. El dibujo de Procesos no
  pregunta al cambiar de pantalla: queda guardado en el dispositivo y sigue ahí al volver. Una versión nueva o una sesión vencida no preguntan. En el
  celular, «Descartar» queda separado de «Guardar».
- **RF-GE-14** `[SI]` **Un botón que no puede actuar dice qué falta.** El botón principal de una ventana con un formulario se
  puede tocar siempre. Si falta algo o algo está mal, no manda nada: lo dice en una línea a su lado («Falta el CUIL y revisá la
  fecha.»; con más de tres datos, cuántos son) y pone el cursor en el primero. Cada caja dice debajo qué hacer: lo que está mal, al salir de
  ella; lo que falta, al tocar el botón. Está apagado solo mientras guarda; sin permiso, no se muestra. Donde Enter
  guarda, también lo dice. **Un botón apagado por otra razón** (no hay cambios para guardar, el
  pedido no tiene productos) la dice al pasar el mouse, al tocarlo y con el teclado, que también llega hasta él.
- **RF-GE-15** `[SI]` **O es obligatorio o no falta:** lo opcional nunca cuenta como «Sin completar», no pide confirmarse ni frena
  nada, y dice qué pasa si queda vacío.
- **RF-GE-16** `[SI]` **Toda caja para una fecha abre un calendario,** en todas las pantallas de hoy y en las que se
  hagan; la de un mes, uno de meses. También se escribe, con barras o sin nada, y al salir queda con sus barras. Lo que
  la caja no acepta está apagado en el calendario, y si se escribe, lo dice. Cómo se ve y se maneja:
  [lineamientos](../ux/lineamientos.md), «Fechas». Una prueba falla si se hace una caja de fecha sin su calendario.
- **RF-GE-17** `[SI]` **Un sí o no se contesta en su renglón,** sin abrir una ventana; también una de pocas opciones. Se guarda al tocar, con
  «Deshacer». `[OK]` Las opciones cortas van al lado de la pregunta; las largas, debajo. Lo que un «Sí» pide además se abre debajo del renglón.
- **RF-GE-18** `[SI]` **Un documento en pantalla completa** se ve hasta que se toca Esc; en el celular, hasta el gesto de volver, que lo cierra y deja la
  pantalla donde estaba, o «Cerrar». `[OK]` También lo cierra otro doble clic, y una sesión que vence. Es la pantalla completa del navegador; si el
  dispositivo no la tiene o no la da, el documento tapa toda la ventana. Ocupa todo el ancho, sus hojas van una debajo de la otra, se recorre con las flechas
  o Av Pág, y en el celular se agranda con dos dedos.
