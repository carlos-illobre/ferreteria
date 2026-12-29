# Sonda de correo (CR1)

Prueba con un Gmail y un proyecto de Google verdaderos lo que [ADR-0062](../../docs/adr/0062-correo-del-negocio.md) da por cierto (§7): que el modo personal
sirve con `gmail.send`, que con ese permiso solo se puede enviar, que dura más de 7 días, y qué pasa al cambiar la contraseña y al sacar el acceso.

- Corre en el **servidor de pruebas**, desde **tu propia terminal por SSH**. No toca la aplicación, su base, el ingreso ni las copias.
- Manda **un correo, de la casilla a sí misma**.
- Las claves y el permiso quedan en el servidor, en un archivo que solo lee el usuario de la aplicación, hasta «terminar». Ni ellos ni el correo salen en la
  pantalla. Nunca se los pases a un agente.

`<puerto>` es un número que elegís vos, entre 20000 y 60000; `<clon>`, `<usuario admin>` y `<host>`, como en la [sonda de Drive](../drive-probe/README.md).

## Antes (A17, una vez)

1. Creá el Gmail del negocio y activale la verificación en dos pasos.
2. **Con esa cuenta**, en [console.cloud.google.com](https://console.cloud.google.com): *New project* → menú ☰ → *APIs & Services* → *Library* → «Gmail API» → *Enable*.
3. Menú ☰ → *Google Auth Platform* → *Get started*. En *Audience*, elegí el **uso personal** si aparece («Personal use»). Si no aparece, elegí *External*, terminá y
   después *Audience* → *Publish app*, y contáselo al agente. **No lo dejes en «Testing»:** el permiso vencería a los 7 días.
4. *Data Access* → *Add or remove scopes* → `gmail.send` → *Update* → *Save*.
5. *Clients* → *Create client* → *Web application* → *Authorized redirect URIs*: `http://localhost:<puerto>/`, solo para la sonda → *Create*. Dejá abierta la
   pestaña con el *Client ID* y el *Client secret*.

**Un proyecto por instalación:** cuando Google corta un permiso, corta todos los de esa cuenta en ese proyecto. Producción lleva el suyo, y si vas a conectar también la de
pruebas, otro. No corras la sonda con el proyecto de una instalación que ya está conectada: `terminar` y los pasos 3 y 4 le cortarían el correo.

## Durante

1. `ssh -L <puerto>:127.0.0.1:<puerto> <usuario admin>@<host>` y `sudo <clon>/tools/mail-probe/run.sh empezar <puerto>`. Abrí la dirección que dice y seguí los dos pasos.
   Anotá si Google mostró el aviso de «aplicación sin verificar». Fijate si llegó el correo, con acentos y adjunto.
2. **Más de 7 días después:** `sudo <clon>/tools/mail-probe/run.sh revisar`. Tiene que decir «Sigue».
3. **Cambiá la contraseña del Gmail** y corré `revisar` otra vez. Se espera «Cortado: HTTP 400 (invalid_grant)». Mientras tanto, entrá a Ferrebress y mirá «Copias de seguridad»:
   tienen que seguir igual.
4. Volvé a `empezar`. Después, en la cuenta del Gmail, *Seguridad* → *Conexiones con apps de terceros*, sacá el acceso y corré `revisar`: se espera lo mismo.
5. `sudo <clon>/tools/mail-probe/run.sh terminar`.

## Después: conectar Ferrebress

Recién con la sonda **terminada**. En el cliente de Google del proyecto de esa instalación, borrá `http://localhost:<puerto>/` y sumá `https://<subdominio>/api/mail/callback`. En
«Claves de servicios», cargá sus dos claves y tocá «Conectar».

Pegale las tablas al agente: no tienen secretos.

## Para el agente

Los resultados van a `docs/analisis/sonda-correo.md` y, si algo no coincide, al ADR. Pruebas: `node --test` con un Google de mentira, con 100 % de cobertura, y `run_test.sh`
(`pnpm checks`, `tools/checks/deploy.mjs`).
