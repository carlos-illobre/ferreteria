# Correo del negocio: opciones, Google Drive y límites

Sostiene [correo.md](../requerimientos/correo.md) y [CU-28](../casos-de-uso/CU-28-correo-del-negocio.md). Consultado el
28 de diciembre de 2026.

## 1. Cómo mandar

El responsable decidió que sea un Gmail del negocio. Las formas de usarlo:

| Opción | A favor | En contra |
|---|---|---|
| **API de Gmail con `gmail.send`** | Solo envía: quien robe la llave no lee la casilla; sin clave para copiar; sin librería nueva | Hay que reconectar si cambia la contraseña [1]; el mensaje con adjunto se arma en el código |
| Contraseña de aplicación (SMTP) | Sirve con otros correos; `nodemailer` (MIT-0) lo arma | Abre toda la casilla; Google no la recomienda y la corta al cambiar la contraseña [2] |
| Proveedor (Resend y otros) | Avisa si rebotó | Pide un dominio propio, y otro tercero ve lo que se manda |

## 2. La misma cuenta de Google y las copias en Drive

**Hoy, Drive** se conecta solo con la cuenta del ancla del SuperAdministrador (RF-CF-08), con el cliente del ingreso y el
permiso `drive.file` (ADR-0048 §3).

| | Una conexión con los dos permisos | **Dos conexiones** |
|---|---|---|
| Se cambia la contraseña | Google corta los permisos **que incluyen Gmail** [1]: se cortarían también las copias | Se corta solo el correo |
| Se toca «Desconectar» | Revocar un permiso combinado saca todo junto [3] | Cada una por su lado |
| Roban una llave | Manda correos y borra copias | Una sola cosa |
| Qué cuenta | Tiene que ser la misma | El correo, la del negocio; las copias, la del responsable |
| Trabajo | Un toque | Dos toques, una vez cada uno |

**Conviene separar, y con tres separaciones:**
1. **Otra llave:** cada una en su archivo de `data/secrets/`. La del correo no pide sumar permisos anteriores
   (`include_granted_scopes`).
2. **Otra cuenta:** la del negocio, sin roles en Ferrebress. Así, sacar el acceso desde la cuenta de Google tampoco toca
   las copias. Si algún día se quisiera guardar las copias en ese Drive, es un cambio de RF-CF-08, no de esto: juntaría
   en una sola contraseña lo que se manda y lo que se guarda.
3. **Otro proyecto de Google Cloud.** `gmail.send` es un permiso «sensible» [4]. Pedirlo desde el proyecto del ingreso,
   sin verificación de Google, cuenta para un tope de 100 usuarios nuevos y, al agotarlo, Google **deshabilita el ingreso** [5]. Con otro
   proyecto, el ingreso y las copias ni se enteran.

**Modo personal:** Google ofrece proyectos que solo usa la cuenta que los creó, sin verificación y **sin la pantalla de
«aplicación sin verificar»** [6]. Es justo este caso: el proyecto lo crea el Gmail del negocio. Se elige una vez y no se
cambia. La sonda lo comprueba antes de construir.

## 3. Límites

| Límite | Valor | Qué significa acá |
|---|---|---|
| Mensajes por día, Gmail común | 500; al pasarse, se espera de 1 a 24 horas [7] | Sobra: unos pocos recibos por mes |
| Muchas direcciones que no existen | Google puede frenar los envíos cerca de 24 horas [7] | Por eso la dirección sale de lo guardado |
| Destinatarios por mensaje | 500 [8] | Siempre uno |
| Ritmo de la API | 6.000 unidades por minuto por persona; un envío gasta 100 [8] | Unos 60 por minuto |
| Adjuntos | 25 MB por mensaje [9] | Tope propio de 10 MB: el archivo crece un tercio al viajar |
| Permiso sin usar | Vence a los seis meses [1] | Un mes sin recibos no alcanza; «Mandar un correo de prueba» lo renueva |
| Proyecto «en prueba» | El permiso vence a los 7 días [1] | No se deja en prueba |

Los 500 son de toda la casilla: también cuentan los que alguien manda a mano desde Gmail.

## 4. Módulo `src/modules/mailer/`

- **Qué tiene:** armar el mensaje con adjuntos (acentos en asunto y nombres de archivo), mandarlo, traducir la respuesta
  a un estado fijo, la tabla de correos y el tope diario.
- **Qué recibe de la aplicación:** la llave, el remitente, `fetch`, la hora, la transacción, si puede mandar de verdad y la
  declaración de cada uso.
- **Qué no sabe:** Ferrebress, recibos, permisos, pantallas ni Drive. No importa otros módulos.
- **Orden de un envío:** guarda «Mandando» y confirma en la base; llama a Google; guarda el resultado. Lo que quedó en
  «Mandando» al arrancar pasa a «No sabemos si salió». Sin temporizadores ni cola.
- **Contra texto malicioso:** un salto de línea en un nombre o una dirección no puede agregar encabezados ni
  destinatarios.
- **La conexión** repite los pasos de la de Drive. Si el código en común es más que unas líneas, el diseño decide si se
  separa: sería el segundo uso real (Constitución 12.4).

**Otros usos:** las alertas al responsable y los pedidos a proveedores quedan para después del MVP
([ampliaciones.md](../plan/ampliaciones.md)). Cada uso agrega su declaración, su texto y su botón.

## 5. Pruebas
- **Casilla inventada:** un Gmail de mentira en las pruebas, como el Drive de mentira que ya existe. Contesta bien, rechaza,
  tarda, corta a la mitad y dice que el permiso no vale.
- **Fuera de producción no hay ningún pedido a Google,** ni con la llave cargada, ni sin saber el ambiente.
- El mensaje armado se vuelve a leer: destinatario, asunto con acentos y adjunto idéntico.
- Encabezados metidos en un nombre; dos toques; el tope del día; reinicio en el medio.
- Cortar el correo no cambia nada de las copias.

## 6. Tamaño

| Tarjeta | Tamaño |
|---|---|
| Sonda con un Gmail inventado: modo personal, solo enviar, que el permiso no venza a los 7 días, qué pasa al cambiar la contraseña | S |
| Módulo `mailer` | M |
| Conectar, desconectar, correo de prueba, anomalía y Privacidad | M |

## 7. Fuentes
1. [Google, OAuth: por qué vence un permiso](https://developers.google.com/identity/protocols/oauth2).
2. [Google, contraseñas de aplicación](https://support.google.com/mail/answer/185833?hl=es).
3. [Google, OAuth para servidores: autorización combinada y revocar](https://developers.google.com/identity/protocols/oauth2/web-server).
4. [Google, permisos de Gmail](https://developers.google.com/workspace/gmail/api/auth/scopes).
5. [Google, aplicaciones sin verificar](https://support.google.com/cloud/answer/13463817).
6. [Google, cuándo no hace falta verificar](https://support.google.com/cloud/answer/13464323).
7. [Google, límites de envío de Gmail](https://support.google.com/mail/answer/22839?hl=es).
8. [Google, cuotas de la API de Gmail](https://developers.google.com/workspace/gmail/api/reference/quota).
9. [Google, tamaño de los adjuntos](https://support.google.com/mail/answer/6584?hl=es).
