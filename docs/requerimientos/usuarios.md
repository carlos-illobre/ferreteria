# US — Usuarios y acceso

- **RF-US-01** `[SI]` Login exclusivamente con cuentas Google. El correo del primer usuario se
  carga al instalar; cualquier usuario autoriza o quita los demás correos desde una pantalla de usuarios
  (sin roles, RF-US-03).
- **RF-US-02** `[SI]` La huella se usa **solo en el celular** (la laptop no tiene lector).
  Login en la laptop: la pantalla muestra un **QR** de un solo uso que se renueva periódicamente; al
  escanearlo con el celular, este pide la huella y la laptop queda logueada. La laptop también
  ofrece "Continuar con Google". Referencia funcional: [`../ux/referencias/login-laptop.webp`](../ux/referencias/login-laptop.webp).
- **RF-US-03** `[SI]` En el MVP hay tres usuarios y todos pueden ver y hacer todo.
- **RF-US-04** `[SI]` El celular se usa como lector de códigos de barras y como cámara para remitos y facturas.
- **RF-US-05** `[SI]` En la laptop la sesión queda abierta **hasta que se cierra Chrome**, como mucho
  7 días, y en el MVP **no se bloquea** por inactividad. Al volver a abrir Chrome se entra otra vez con el QR.
- **RF-US-06** `[OK]` El celular logueado con el mismo usuario funciona como **lector de códigos de
  barras de la pantalla abierta en la laptop** (venta, conteo, pedidos), sin ningún paso de vinculación.
- **RF-US-07** `[OK]` La primera pantalla al entrar es **Vender**, porque es la tarea más importante. En la
  compu, abrir la dirección del sistema (el ingreso) con la sesión abierta lleva directo a Vender.
  En la búsqueda de productos (Catálogo), cada resultado tiene **"Agregar a la venta"**, que abre la
  venta con ese producto.
- **RF-US-08** `[SI]` El MVP **no incluye manual de usuario** ni un botón para abrirlo desde el ingreso. Se
  retoma cuando exista el manual.
- **RF-US-09** `[SI]` En el celular la huella se pide **la primera vez de cada día**; la sesión dura 30
  días y después se entra otra vez con Google. El QR de la laptop vale 60 s y se renueva solo.
- **RF-US-10** `[OK]` Si la sesión vence a mitad de una tarea, la pantalla queda como está y se pide
  entrar encima (huella en el celular, QR en la laptop): lo cargado no se pierde.
- **RF-US-11** `[OK]` Nadie puede quitar su propio correo: siempre queda al menos un usuario autorizado.
- **RF-US-12** `[OK]` La aplicación se instala en cada dispositivo desde el menú de Chrome; la
  aplicación no muestra un aviso propio para instalarla.
- **RF-US-13** `[OK]` **Privacidad:** una página pública, sin iniciar sesión, en `/privacidad`, dice en palabras
  simples qué datos guarda el sistema, con quién los comparte, dónde y por cuánto tiempo, qué cookies usa y a quién
  pedir ver o borrar los datos; describe solo lo que el sistema hace y muestra la fecha de su último cambio. Se llega
  desde un enlace discreto «Privacidad» en el ingreso (compu y celular). El correo de contacto no está en el código:
  es un ajuste del servidor (`CONTACT_EMAIL`); sin él, la página dice que se consulte en persona en el local. Google
  la pide para publicar el ingreso con Google (RF-US-01).
