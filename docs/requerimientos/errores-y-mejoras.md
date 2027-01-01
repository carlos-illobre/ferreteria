# EM — Sugerencias (errores y mejoras)

Un buzón dentro del sistema para avisar errores y pedir mejoras; lo que se junta se aplica en futuras versiones.

- **RF-EM-01** `[OK]` Cualquier usuario manda un **reporte**: si es un **error** o una **mejora**, un mensaje
  y una o más **capturas de pantalla** adjuntas. El sistema guarda solo quién lo mandó, cuándo y desde
  qué pantalla.
- **RF-EM-02** `[OK]` Se reporta desde **«Sugerencias»** (en «Más») y desde un **botón chico
  en todas las pantallas**, que abre el formulario con la **captura de la pantalla actual ya adjunta**
  (se puede quitar o sumar otras). `[OK]` **Desde una pantalla que muestra sueldos** (Recibos de sueldo, Costos fijos y Reportes) no se
  saca ninguna captura y el formulario lo dice: quien ve Sugerencias puede no tener permiso para verlos (RF-RS-45). Vale también si
  se abre una mientras la captura se prepara.
- **RF-EM-03** `[OK]` Quien **revisa los reportes** (permiso «Sugerencias») ve la **lista de todos** con sus capturas. Cada reporte
  tiene un estado, **Pendiente**, **Hecho** o **Descartado**, y solo quien los revisa lo cambia. Descartar **pregunta antes**.
- **RF-EM-04** `[SI]` **Se dibuja sobre la captura** para mostrar dónde pasa. Al tocar una captura del reporte (también las sumadas), o con
  Enter sobre ella, se abre en grande, por encima de todo, como **una foto impresa sobre una mesa** (papel claro con «Captura de «Vender»», también en modo
  oscuro), para que no se confunda con la pantalla de verdad, y con una barra: **«Marcar»** (a mano alzada; es la elegida al abrir),
  **«Flecha»** (se arrastra de la cola a la punta), **«Texto»** (se toca un lugar y se escribe; Enter o tocar afuera lo deja; con «Texto»
  elegido se arrastra para moverlo y se toca para corregirlo), «Deshacer», «Borrar todo» (que también se deshace), «Cancelar» y «Listo».
  `[OK]` Un solo color, con un borde claro que lo hace verse sobre cualquier pantalla; sin colores ni tamaños para elegir.
  - `[SI]` **«Listo»** deja la captura marcada en el reporte; mientras no se mande, al abrirla de nuevo se sigue desde donde estaba. Se manda
    una sola imagen, con las marcas adentro y a la resolución de la captura; el papel no sale en ella ni se dibuja en él.
  - `[SI]` **Irse con marcas sin guardar pregunta** (RF-GE-13), también con el gesto de volver. Esc sale primero del texto que se escribe y
    después cierra. El reporte queda atrás como estaba, con lo escrito, también si se gira el celular.
  - `[OK]` Ctrl + Z deshace la última marca; mientras se escribe un texto, es del texto. A la barra se llega con el teclado, pero **dibujar
    es con el mouse o con el dedo**.
  - `[SI]` Lo que la captura tapa sigue tapado: se dibuja sobre la imagen ya sacada.
- **RF-EM-05** `[SI]` **Comentarios:** debajo de cada reporte hay una conversación: quién, cuándo y qué, de lo más viejo a lo más nuevo.
  Escribe cualquiera que ve ese reporte.
  - `[OK]` Cada persona corrige los suyos (quedan con «editado») y los borra, con pregunta antes; nadie toca los de otro, tampoco quien
    revisa los reportes.
  - `[OK]` Es texto solo, de hasta 2.000 letras, y 200 comentarios por reporte. El nombre es el de la cuenta de Google, nunca el correo
    (RF-US-28).
  - `[OK]` Lo que se está escribiendo queda en su reporte aunque se abra otro; irse de la pantalla pregunta (RF-GE-13). Si no se pudo
    guardar, sigue escrito, con «Reintentar».
- **RF-EM-06** `[SI]` **Un reporte mandado se edita:** lo hacen **quien lo mandó y quien los revisa**.
  - `[OK]` Se cambian el tipo, el mensaje y las capturas, que se suman (y se marcan, RF-EM-04) o se quitan. Una captura que ya estaba no se
    vuelve a marcar.
  - `[OK]` El reporte dice «Editado por … · cuándo» (la última vez) y, si lo que dice cambió, «Ver el original» muestra cómo se mandó.
  - `[OK]` **Dos a la vez:** al segundo no se le guarda. Ve quién lo editó y qué dice ahora, con lo suyo todavía escrito, y decide si lo
    guarda igual. Lo que no tocó sigue lo del otro.
  - `[OK]` Editarlo no cambia su estado.
- **RF-EM-07** `[OK]` **Quién ve qué:** cualquiera que entra abre «Sugerencias» y ve **los reportes que mandó**, para seguirlos, contestar y
  editarlos, sin cambiarles el estado. Ver los de los demás pide el permiso «Sugerencias». Lo verifica el servidor en cada pedido, también en
  cada captura: se suma a un reporte solo una que subió esa misma persona.
- **RF-EM-08** `[OK]` **Lo nuevo se nota:** la lista dice cuántos comentarios tiene cada reporte y marca **«Nuevo»** en los que otra persona
  comentó o editó desde la última vez que uno lo abrió. Nada más: ni correos ni números en el menú.
