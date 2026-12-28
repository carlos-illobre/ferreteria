# CU-28 — Correo del negocio

**Objetivo:** mandar un correo desde el Gmail del negocio y saber si salió.
**Actores:** quien tiene «Claves de servicios» (conecta); quien tiene el permiso de cada uso (manda).
**Requisitos:** RF-CR-01 a RF-CR-14 ([correo.md](../requerimientos/correo.md)).
**Dependencias:**
- **Dura:** CU-19 (permisos y huella), CU-21 (Actividad).
- **Blandas:** CU-03 (anomalía), CU-20 (cómo se conecta Google). Lo usa CU-26.

## Antes, una sola vez (el responsable, fuera de la aplicación)
1. Crea el Gmail del negocio, con la verificación en dos pasos.
2. Con esa cuenta crea un proyecto propio en Google Cloud, en modo personal, con la dirección de vuelta de Ferrebress.
3. Carga sus dos claves en «Claves de servicios».

## Flujo principal — conectar
1. En «Claves de servicios» toca «Conectar el Gmail del negocio» y confirma con la huella.
2. Google pide elegir la cuenta y aceptar «Enviar correos en tu nombre».
3. Vuelve y dice «Conectado: negocio@ejemplo.com», con «Mandar un correo de prueba», que va a esa misma casilla.
- **No aceptó, o eligió otra cuenta que Google no deja:** queda sin conectar y dice por qué.

## Flujo principal — mandar (desde cualquier uso)
1. La persona toca «Mandar por correo». Ve a quién y qué se adjunta, y confirma.
2. Dice «Mandando» y después «Mandado a las 10:32».
- **Google lo rechaza:** «No salió: …», con «Mandar otra vez».
- **Google no contesta, o el servidor se reinicia en el medio:** «No sabemos si salió. Fijate en Enviados del Gmail del
  negocio».
- **Llegó al tope del día:** lo dice y ofrece el camino sin correo.
- **La dirección no existe:** la aplicación no se entera; el aviso llega a la casilla.

## Flujo — se cortó
Google responde que el permiso ya no vale (se cambió la contraseña o se sacó el acceso): se abre una anomalía y hay que
conectar de nuevo. Las copias en Google Drive siguen.

## Fuera de producción
El correo termina en «De prueba: no se mandó», y «Ver cómo salía» muestra destinatario, texto y adjunto.

## Anomalías que genera
«Google cortó el permiso para mandar correos», una sola abierta por vez.
