# CR — Correo del negocio

Ampliación pedida por el responsable: Ferrebress manda correos **desde un Gmail del negocio**. El primer uso son los
recibos de sueldo ([RS](recibos-de-sueldo.md)); los demás se agregan sin cambiar esta parte. Caso de uso:
[CU-28](../casos-de-uso/CU-28-correo-del-negocio.md). Opciones, límites y relación con Google Drive:
[analisis/correo.md](../analisis/correo.md).

**Tipos:** `[SI]` es lo que pidió o decidió el responsable. `[OK]` es un detalle resuelto con la opción más simple.

- **RF-CR-01** `[SI]` **Un Gmail propio del negocio,** no el personal de nadie. `[OK]` Es una casilla para mandar: esa
  cuenta no entra a Ferrebress ni tiene roles.
- **RF-CR-02** `[SI]` **Es una pieza aparte, para usar en otras funciones y en otras aplicaciones.** `[OK]` Cada uso
  declara su nombre, su texto, a quién le escribe y el permiso que hace falta.
- **RF-CR-03** `[OK]` **Solo enviar.** No puede leer, buscar ni borrar nada de la casilla. Las respuestas y los avisos de
  «dirección inexistente» se leen en Gmail.
- **RF-CR-04** `[OK]` **Se conecta en «Claves de servicios» (una pestaña de Administración),** con «Conectar el Gmail del negocio», su permiso y su
  confirmación con la huella. Muestra qué casilla está conectada, desde cuándo y «Desconectar».
- **RF-CR-05** `[OK]` **Conexión separada de la de Google Drive:** desconectar o perder una no toca la otra.
- **RF-CR-06** `[OK]` **Cada correo sale porque una persona lo pidió,** a una dirección ya guardada, con un texto fijo del
  uso. No hay una pantalla para escribir correos libres. Mandar solo, sin que nadie toque nada, es una decisión aparte de cada uso.
- **RF-CR-07** `[OK]` **Adjuntos:** PDF e imágenes, hasta 10 MB por correo.
- **RF-CR-08** `[OK]` **Estado de cada correo:** «Mandando», «Mandado a las 10:32», «No salió: …» o «No sabemos si salió».
  Nunca «recibido». Se ve donde se pidió.
- **RF-CR-09** `[OK]` **No reintenta solo.** «Mandar otra vez» es un toque; dos toques seguidos mandan uno.
- **RF-CR-10** `[OK]` **Qué se guarda de cada correo:** uso, a quién, asunto, qué se adjuntó, cuándo, quién lo pidió y cómo
  terminó. No se guarda otra copia del adjunto.
- **RF-CR-11** `[OK]` **Tope propio de 100 correos por día,** por debajo del de Gmail: frena un error o una sesión robada.
  Es un número de seguridad (RF-CF-17). Al llegar, dice «Hoy ya no se pueden mandar más correos».
- **RF-CR-12** `[SI]` **Producción y pruebas mandan de verdad.** En pruebas el asunto empieza con «[Prueba] » y la primera línea
  dice que no tiene validez. `[OK]` En preproducción (tiene datos de personas verdaderas), la demo y el desarrollo el correo termina
  en «De prueba: no se mandó» y se puede ver cómo habría salido. Si el servidor no sabe en qué ambiente está, no manda.
- **RF-CR-13** `[OK]` **Si Google corta el permiso,** hay una anomalía, los usos dicen «El correo no está conectado» y
  siguen andando sin él. Todo uso tiene un camino sin correo.
- **RF-CR-14** `[OK]` **Actividad** registra cada envío y cada conexión, sin la dirección ni el contenido. **Privacidad**
  dice que Google transporta los correos, para qué se usan y que quedan en «Enviados».
- **RF-CR-15** `[OK]` **Cada correo va en texto simple y en HTML, con lo mismo,** y muestra el nombre del comercio como remitente. Sin imágenes.
