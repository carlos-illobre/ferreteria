# ADR-0062 — Correo del negocio: módulo reutilizable `src/modules/mailer/`, un Gmail que solo envía y su propio proyecto de Google

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-28
- **Requerimientos relacionados:** RF-CR-01 a RF-CR-14, CU-28; RF-CF-08, RF-CF-17, RF-US-29, RF-AU-14; RNF-24, RNF-28, RNF-30;
  ADR-0043, ADR-0048, ADR-0049, ADR-0050, ADR-0052, ADR-0054, ADR-0061

## Contexto
La aplicación no manda correos. El primer uso son los recibos de sueldo, desde un Gmail del negocio. Google Drive ya está
conectado para las copias, con otra cuenta (RF-CF-08). Opciones y límites, con sus fuentes:
[analisis/correo.md](../analisis/correo.md).

## Alternativas consideradas

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cómo se manda | **API de Gmail, `gmail.send`** | La llave robada no lee la casilla; sin clave para copiar; sin librería | Se reconecta al cambiar la contraseña |
| | Contraseña de aplicación por SMTP | Sirve con otros correos | Abre toda la casilla; Google no la recomienda |
| | Un proveedor | Avisa los rebotes | Pide dominio propio; otro tercero ve lo mandado |
| Con Drive | **Otra llave, otra cuenta y otro proyecto** | Perder uno no toca al otro ni al ingreso | Una configuración más, una vez |
| | Un permiso combinado | Un toque | Cambiar la contraseña cortaría también las copias |
| Armar el mensaje | **Propio** | Un remitente, un destinatario, un texto y un adjunto: poco código | Hay que probar acentos y encabezados |
| | `nodemailer` (MIT-0) | Muy usada | Trae mucho que no se usa |
| Cuándo se manda | **En el pedido** | Se sabe al momento | La persona espera un segundo o dos |
| | Una cola | No espera | Temporizadores y reintentos (RNF-28) |

## Decisión
1. **Módulo `src/modules/mailer/`:** `buildMessage`, `sendMail`, la tabla `mail` y el tope del día. No sabe de Ferrebress ni de
   recibos. La aplicación le pasa la llave, el remitente, `fetch`, la hora, la transacción y los usos declarados
   (`src/shared/<feature>/mailUses.ts`: id, asunto y texto fijos, tipo de adjunto).
2. **Conexión**, como la de Drive (ADR-0048 §3): ida atada a la sesión, vuelta propia (`/api/mail/callback`), canje en el
   servidor y llave en `data/secrets/mail-token`. Pide `openid`, `email` y `gmail.send`, **sin**
   `include_granted_scopes`.
   - Usa **su propio cliente** de Google, del proyecto en modo personal que creó el Gmail del negocio. El id va en los
     ajustes, y el secreto, en «Claves de servicios».
   - **Un proyecto de Google por instalación:** al devolver un permiso, Google corta todos los de esa cuenta en ese proyecto. Con uno compartido,
     desconectar en pruebas cortaría el correo de producción.
   - **Solo producción devuelve permisos a Google** (al desconectar, o si no se queda con el que recibió). Las demás solo olvidan su llave: si alguien las conectó con el
     proyecto de producción, no la cortan.
   - Las dos claves se cargan juntas y se prueban antes de guardar (ADR-0049 §3.5). Con la casilla conectada no se cambian: el
     permiso solo sirve con las claves con las que se dio.
   - El correo conectado se muestra: hay que saber desde dónde sale. No da ningún rol, y **una cuenta que entra a Ferrebress no se acepta**
     (RF-CR-01). Va en el mismo archivo que la llave, fuera de las copias.
   - Se conecta en producción y en pruebas. En preproducción, o sin saber el ambiente, no se conecta, y «Desconectar» olvida la llave que haya quedado.
   - Desconectar devuelve el permiso (en producción) y borra la llave. `invalid_grant` hace lo mismo y abre la anomalía `mailCut`, con
     `anomalies.security`.
3. **Un envío:**
   1. en una transacción, controla el tope (`securityLimits.mailsPerDay`, 100) y guarda la fila en `sending`;
   2. llama a Google, con un tope de 20 s;
   3. guarda `sent`, `failed` con un código fijo, o `unknown` si no contestó o falló ella después de recibirlo, y también
      si el resultado no se pudo guardar: un error haría que la persona reintente y saldría dos veces.

   Al arrancar, lo que quedó en `sending` pasa a `unknown`; también lo que lleva así más de lo que puede durar un envío. `Idempotency-Key` hace que dos
   toques manden uno, y mientras uno del mismo uso y la misma cosa está saliendo no sale otro.
4. **Solo producción manda.** El ambiente viene del Quadlet, no de `env` (ADR-0048 §2). Cualquier otro valor, o ninguno,
   guarda `notSent` y **no arma ningún pedido a Google**. El control está dentro de `sendMail`, no en quien lo llama.
5. **Texto hostil:** nombres y direcciones pasan por el esquema (una dirección, sin saltos de línea) y los encabezados se
   codifican. Un destinatario por mensaje.
6. **Registro:** la fila guarda uso, id de lo que se mandó, dirección, asunto, nombre del adjunto, quién y estado. Dirección y
   asunto son `personal` en Actividad. La tabla va en las copias; la llave, no.
7. **Antes de construir, una sonda** con un Gmail inventado: modo personal con `gmail.send`, que el permiso no venza a los 7
   días, qué pasa al cambiar la contraseña y al revocar. Si el modo personal no sirve, el proyecto se publica sin verificar
   y quien conecta ve la advertencia de Google una vez.

## Justificación
- **Seguridad:** la llave más chica posible, separada de las copias y del ingreso.
- **Reutilizable:** un uso nuevo es una declaración, un texto y un botón.
- **Sin temporizadores ni librerías nuevas.**

## Lo que se pierde
- No se sabe si el correo llegó.
- El responsable crea un proyecto de Google más.
- Al cambiar la contraseña del Gmail hay que conectar de nuevo.

## Se revisa si
- Hay que mandar sin que nadie toque nada (alertas, RNF-24).
- Se pasan los 50 correos por día, o el negocio tiene dominio propio.
