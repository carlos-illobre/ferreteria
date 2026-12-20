# ADR-0049 — Secretos y números de la aplicación desde Administración, con resguardos

- **Estado:** Propuesto
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-CF-02, RF-CF-03, RF-CF-04, RF-CF-16, RF-CF-17, RF-US-29, RF-US-30; RNF-01;
  ADR-0025, ADR-0031, ADR-0032, ADR-0034, ADR-0043, ADR-0047, ADR-0048

## Contexto
- El responsable quiere que **toda la aplicación se administre desde Administración**, salvo lo que abra un hueco de
  seguridad. Eso incluye los secretos que usa la aplicación y **todo número que la afecte**, también horarios y
  frecuencias, que son datos de la aplicación.
- Los secretos se cargan hoy en el `env` del servidor por la terminal del responsable (`GOOGLE_CLIENT_ID`,
  `GOOGLE_CLIENT_SECRET`, `GITHUB_ISSUES_TOKEN`; la clave del proveedor de IA elegido, ADR-0034).
- Algunos números protegen la seguridad: la ventana de la confirmación (5 minutos, ADR-0047 §8), la de la prueba
  reciente para registrar una huella (10 minutos, RF-US-33), los límites de códigos del QR (10 por red, 1000 en total,
  60 s, ADR-0031 §4), los límites de intentos de ingreso.
- Una sesión robada y confirmada es la amenaza que manda: no le tiene que alcanzar para mover el ancla, para dejar
  a todos sin entrar ni para debilitar la seguridad sin que el responsable se entere.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Secretos | **Desde Administración, solo de escritura, en archivos fuera de la base, con permiso exclusivo, confirmación y aviso** | Se administra todo desde la aplicación; nadie tiene que entrar por SSH para rotar una clave | Una sesión robada y confirmada puede cambiar una clave (lo avisa el teléfono) |
| | Solo por la terminal | El secreto nunca pasa por el navegador | Rotar una clave pide SSH; contra el pedido del responsable |
| | En la base | Un solo lugar | Entraría en cada copia de seguridad (ADR-0048) |
| Números de seguridad | **En Administración, con mínimo y máximo fijos en el código, permiso exclusivo, confirmación y aviso** | Se ajustan sin programar; el código pone el piso | Hay que decidir y probar cada límite |
| | Fijos en el código | Nadie los debilita | Contra RF-CF-03 |
| | En Administración sin límites | Lo más flexible | Una sesión robada abre la puerta (por ejemplo, una confirmación de un año) |

## Decisión
1. **Los secretos que usa la aplicación se cargan desde Administración.** Ejemplos: el token de Google Drive (ADR-0048,
   que llega de Google sin que nadie lo vea), las claves de los proveedores de IA, el token de GitHub de los
   *issues* y el cliente de Google del ingreso (id y secreto). Resguardos:
   1. **Solo de escritura:** nunca se muestran de vuelta, ni enteros ni en parte. La pantalla dice «Cargada el
      `<fecha>`» con «Reemplazar» y «Borrar».
   2. **Fuera de la base:** cada uno en un archivo de `data/secrets/` (carpeta 700, archivos 600), así nunca entra en
      una copia de seguridad ni en un registro. Lo escribe el servidor con un nombre temporal y lo renombra, para
      no dejarlo a medias.
   3. **Permiso exclusivo con confirmación** (ADR-0047 §8), uno por pantalla que tiene secretos.
   4. **Aviso al teléfono en cada cambio** (qué secreto, nunca su valor), por `data/notices/` (ADR-0032 §4).
   5. **Se valida antes de guardar** donde se puede, para que un error de tipeo no deje a todos afuera: el cliente
      de Google, con un canje de prueba (un código inválido tiene que dar `invalid_grant`, no `invalid_client`); una
      clave de IA, con un pedido barato al proveedor; el token de GitHub, leyendo el repositorio y su permiso de
      *issues*. Si no pasa, no se guarda y se dice por qué.
   6. El archivo manda sobre `env`: lo cargado en Administración reemplaza lo que vino de la instalación. El cliente
      de Google del ingreso no se ofrece para «Borrar» (dejaría a todos afuera), solo para «Reemplazar».
2. **Arranque por SSH:** lo que la aplicación necesita para arrancar o para dejar entrar a la primera persona se
   carga por SSH al instalar: el cliente de Google del ingreso y `OWNER_EMAIL`. El cliente se puede reemplazar
   después desde Administración (punto 1). **`OWNER_EMAIL` queda solo por SSH:** es el ancla de recuperación
   (ADR-0047 §9); si una sesión robada y confirmada pudiera cambiarlo, el ladrón movería el ancla a su cuenta y el
   reinicio, que hoy recupera el sistema, se lo entregaría a él.
3. **Lo que la aplicación nunca ve queda afuera de ella**, porque Ferrebress no puede ni debe tocarlo: el tema de ntfy
   del despliegue, los secretos de GitHub Actions y la configuración de TLS y de Caddy.
4. **Todo número que afecta a la aplicación se configura en Administración** (RF-CF-03), también los horarios y las
   frecuencias.
   - Los **números de seguridad** tienen un mínimo y un máximo **fijos en el código**: Administración no los puede
     llevar más allá de un límite seguro. Ejemplos: la ventana de la confirmación, la de la prueba reciente para
     registrar una huella, los límites de los códigos del QR, los límites de intentos de ingreso.
   - Un número de seguridad cambia solo con un permiso exclusivo, confirmación y aviso al teléfono.
   - Los números del negocio siguen la regla común de los parámetros (permiso «Parámetros», validados con su rango).
   - **Este ADR no cambia los números de hoy.** La ampliación «Todo número se configura en Administración»
     ([ampliaciones.md](../plan/ampliaciones.md)) empieza con un inventario de los números fijos del código, cada uno
     clasificado como del negocio o de seguridad y con sus límites propuestos; el responsable lo aprueba antes de
     construir. Las copias de seguridad (ADR-0048 §8) ya siguen esta regla.
5. **Las pantallas de secretos no son parte de las copias de seguridad:** son la ampliación «Secretos desde
   Administración». Hasta entonces, los secretos siguen en `env` por la terminal; el token de Drive ya se guarda en
   `data/secrets/` desde el principio.

## Justificación
- **Seguridad (1):** solo de escritura y fuera de la base, un secreto no se filtra por una pantalla, una copia ni un
  registro; el permiso exclusivo con confirmación pide la huella o Google justo antes; el aviso hace que un cambio
  no esperado se vea enseguida; la validación evita quedar afuera por un error. El ancla y la infraestructura no se
  pueden tocar desde la aplicación, así que una sesión robada no se queda con el sistema. Los límites en el código
  impiden debilitar la seguridad desde Administración.
- **Agentes y KISS (4):** una carpeta de secretos y una regla para los números, en vez de una excepción por caso.

## Lo que se pierde
- Un secreto pasa por el navegador de quien lo carga (por HTTPS, sin guardarse en el dispositivo): es más superficie
  que la terminal.
- Una sesión robada y confirmada puede reemplazar una clave (por ejemplo, la de IA por una suya); el aviso al teléfono
  lo muestra, pero el cambio ya está hecho hasta que el responsable lo vuelve atrás.
- Cada número de seguridad necesita su límite decidido y probado.
- Con los secretos en dos lugares (`env` de la instalación y `data/secrets/`), hay que saber que el archivo manda.

## Se revisa si
Un secreto nuevo de la aplicación no se puede validar antes de guardarlo y dejarlo mal deja a todos afuera, o
aparece un secreto que solo se puede cargar por la terminal.
