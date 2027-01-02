# CU-28 — Correo del negocio

**Objetivo:** mandar un correo desde el Gmail del negocio y saber si salió.
**Actores:** quien tiene «Claves de servicios» (conecta); quien tiene el permiso de cada uso (manda).
**Requisitos:** RF-CR-01 a RF-CR-14 ([correo.md](../requerimientos/correo.md)).
**Dependencias:**
- **Dura:** CU-19 (permisos y huella), CU-21 (Actividad).
- **Blandas:** CU-03 (anomalía), CU-20 (cómo se conecta Google). Lo usa CU-26.

## Antes, una sola vez (el responsable, fuera de la aplicación)
1. Crea el Gmail del negocio, con la verificación en dos pasos.
2. Con esa cuenta crea en Google Cloud un proyecto por instalación, en modo personal, con la dirección de vuelta de esa instalación
   ([paso a paso](#paso-a-paso-en-google)).
3. Carga sus dos claves en «Claves de servicios».

## Flujo principal — conectar
1. En «Claves de servicios» toca «Conectar el Gmail del negocio» y confirma con la huella.
2. Google pide elegir la cuenta y aceptar «Enviar correos en tu nombre».
3. Vuelve y dice «Conectado: negocio@ejemplo.com», con «Mandar un correo de prueba», que va a esa misma casilla.
- **No aceptó, o eligió otra cuenta que Google no deja:** queda sin conectar y dice por qué.

## Flujo principal — mandar (desde cualquier uso)
1. La persona toca «Mandar por correo». Ve a quién y qué va a leer, y confirma.
2. Dice «Mandando» y después «Mandado a las 10:32».
- **Google lo rechaza:** «No salió: …», con «Mandar otra vez».
- **Google no contesta, o el servidor se reinicia en el medio:** «No sabemos si salió. Fijate en Enviados del Gmail del
  negocio».
- **Llegó al tope del día:** lo dice y ofrece el camino sin correo.
- **La dirección no existe:** la aplicación no se entera; el aviso llega a la casilla.

## Flujo — se cortó
Google responde que el permiso ya no vale (se cambió la contraseña o se sacó el acceso): se abre una anomalía y hay que
conectar de nuevo. Las copias en Google Drive siguen.

## En pruebas
Manda de verdad, a la dirección cargada. El asunto empieza con «[Prueba] » y el texto, con «Este es un recibo de prueba: no tiene
validez.»

## En preproducción, la demo y el desarrollo
El correo termina en «De prueba: no se mandó», y «Ver cómo salía» muestra destinatario y texto.

## Anomalías que genera
«Google cortó el permiso para mandar correos», una sola abierta por vez.

## Paso a paso en Google
Con guía y los valores para copiar: `deploy/google.sh --parte correo`
([cómo](../../deploy/oracle/README.md#5-ingreso-con-google-a6)). A mano, una vez por instalación, **con la cuenta del Gmail del negocio**, en [console.cloud.google.com](https://console.cloud.google.com):
1. *New project*. Menú ☰ → *APIs & Services* → *Library* → «Gmail API» → *Enable*.
2. Menú ☰ → *Google Auth Platform* → *Get started*. En *Audience*, el **uso personal** («Personal use») si aparece. Si no, *External*
   y después *Audience* → *Publish app*. **Nunca queda en «Testing»:** el permiso vence a los 7 días.
3. *Data Access* → *Add or remove scopes* → `gmail.send` → *Update* → *Save*.
4. *Clients* → *Create client* → *Web application* → *Authorized redirect URIs*: `https://<subdominio>/api/mail/callback` → *Create*.
5. En «Claves de servicios», fila «Gmail del negocio»: «Cargar las claves», pegar el *Client ID* en «ID de cliente» y el *Client
   secret* en «Secreto del cliente», «Probar y guardar». Después, «Conectar», elegir el Gmail del negocio y aceptar. Por último, «Probar».

El proyecto de producción no se usa en otra instalación. Fuera de producción, «Desconectar» solo olvida la llave: el acceso se saca en
la cuenta de Google, *Seguridad* → *Conexiones con apps de terceros*.
