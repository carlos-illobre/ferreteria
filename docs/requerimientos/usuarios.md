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
- **RF-US-05** `[SI]` En la laptop la sesión dura toda la jornada y en el MVP **no se bloquea** por inactividad.
- **RF-US-06** `[OK]` El celular logueado con el mismo usuario funciona como **lector de códigos de
  barras de la pantalla abierta en la laptop** (venta, conteo, pedidos), sin ningún paso de vinculación.
- **RF-US-07** `[OK]` La primera pantalla al entrar es el **Catálogo** (búsqueda de productos),
  para que el usuario explore la aplicación. Cada resultado tiene **"Agregar a la venta"**, que abre
  la venta con ese producto: explorar y vender empiezan en el mismo lugar.
- **RF-US-08** `[SI]` El MVP **no incluye manual de usuario** ni un botón para abrirlo desde el ingreso. Se
  retoma cuando exista el manual (Q-86).
