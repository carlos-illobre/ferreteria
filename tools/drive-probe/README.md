# Sonda de Google Drive (C1)

Antes de construir las copias de seguridad en Google Drive, esta sonda prueba con un cliente real de Google lo que
[ADR-0048](../../docs/adr/0048-copias-de-seguridad-en-google-drive.md) da por cierto (§13; RF-CF-05, RF-CF-11): que
con el permiso `drive.file` la aplicación ve solo lo que ella creó, también después de que movés su carpeta; que no
ve una copia que hacés vos a mano; que otro proyecto de Google con tu misma cuenta no ve nada; si Drive informa
`sha256Checksum`; y cuánto tarda subir 40 MB. Al final escribe una tabla, punto por punto, para pegarle al agente.
Los resultados de la primera corrida, lo que prueban y lo que no: [docs/analisis/sonda-google-drive.md](../../docs/analisis/sonda-google-drive.md).

- Corre en el **servidor de pruebas**, desde **tu propia terminal por SSH**, con el Node de la imagen de la
  aplicación y el cliente de Google de `env` (el del ingreso, A6). No cambia nada de la aplicación ni de su base.
- **El secreto, el código de Google y los permisos (tokens) no salen del servidor** y no aparecen en la pantalla
  ni en la tabla. El permiso vive solo en la memoria de la sonda y se revoca al terminar, aunque la cortes.
- La vuelta de Google llega a la sonda por un **reenvío de puerto de SSH**: tu navegador abre
  `http://localhost:<puerto>/` en tu computadora y SSH lo lleva al servidor.
- No hace falta editar ningún archivo.

Nada de la máquina se escribe en el repositorio. En los comandos se reemplaza:

| Marca | Qué es |
| --- | --- |
| `<puerto>` | Un número que elegís vos, entre 20000 y 60000. El **mismo** en todos los pasos |
| `<usuario admin>`, `<host>` | El usuario con el que entrás por SSH y la dirección de la máquina |
| `<clon>` | La carpeta donde está el clon del repositorio en la máquina |
| `<correo>` | Tu cuenta de Google, la del responsable |
| `<subdominio>` | El nombre completo del sitio de pruebas |

## Antes (A11, una vez)

En [console.cloud.google.com](https://console.cloud.google.com), con tu cuenta de Google. Los nombres de los menús
están como aparecen en inglés; si tu consola está en castellano, son los equivalentes.

### 1. En el proyecto de pruebas (el de A6)

1. Arriba, el selector de proyectos → elegí el proyecto de pruebas (el del ingreso de Ferrebress).
2. **Habilitar Drive:** menú ☰ → *APIs & Services* → *Library* → buscá «Google Drive API» → abrila → *Enable*.
   Si dice *Manage*, ya estaba habilitada.
3. **Data Access:** menú ☰ → *Google Auth Platform* → *Data Access* → *Add or remove scopes* → en el filtro
   escribí `drive.file` → marcá la fila `.../auth/drive.file` («See, edit, create, and delete only the specific
   Google Drive files you use with this app») → *Update* → abajo, *Save*. Queda en *Your non-sensitive scopes*.
4. **La dirección de vuelta, solo para la prueba:** *Clients* → el cliente `Ferrebress` → *Authorized redirect
   URIs* → *Add URI* → `http://localhost:<puerto>/` (con la barra del final) → *Save*. La de
   `https://<subdominio>/api/login/google/callback` queda como está. Si Google no deja guardarla, pará acá y
   avisale al agente.

### 2. Un segundo proyecto, solo para la prueba

1. El selector de proyectos → *New project* → nombre `sonda-segundo` → *Create* → elegilo en el selector.
2. **Habilitar Drive**, como en el paso 1.2.
3. Menú ☰ → *Google Auth Platform* → *Get started*:
   - *App name*: `Sonda segundo proyecto`; *User support email*: `<correo>` → *Next*.
   - *Audience*: *External* → *Next*.
   - *Contact information*: `<correo>` → *Next*.
   - Marcá que aceptás la política → *Continue* → *Create*.
4. *Audience* → *Test users* → *Add users* → `<correo>` → *Save*. Queda en «Testing»: no lo publiques.
5. *Data Access*: `drive.file`, como en el paso 1.3.
6. *Clients* → *Create client* → *Application type*: *Web application* → *Name*: `sonda` → *Authorized redirect
   URIs* → *Add URI* → `http://localhost:<puerto>/` → *Create*. **Dejá abierta esa pestaña** con el *Client ID* y
   el *Client secret*: la sonda los pide en su paso 4. Si se cierra, en ese cliente → *Add secret* y usá el nuevo.

Google avisa que un cambio puede tardar unos minutos en valer. Si en el paso 1 de la sonda Google muestra
`redirect_uri_mismatch`, esperá un rato y volvé a empezar.

## Durante (A11)

1. **Abrí la terminal con el reenvío** (en Mac, *Terminal*; en Linux, *Terminal*; en Windows, *PowerShell*):
   ```sh
   ssh -L <puerto>:127.0.0.1:<puerto> <usuario admin>@<host>
   ```
   Si pide la clave o el segundo factor, dalos. Si dice `Address already in use`, elegí otro `<puerto>` (y cambialo
   también en los dos clientes de Google). Para pegar: Cmd+V en Mac, Ctrl+Shift+V en Linux, clic derecho en
   PowerShell.
2. **Traé la sonda** (mientras el PR no está mergeado, vive en su rama):
   ```sh
   git -C <clon> fetch origin feat/sonda-drive
   git -C <clon> switch feat/sonda-drive
   ```
3. **Corré la sonda:**
   ```sh
   sudo <clon>/tools/drive-probe/run.sh <puerto>
   ```
   Dice «Abrí http://localhost:<puerto>/ en el navegador de tu computadora…».
4. **En el navegador de tu computadora**, abrí `http://localhost:<puerto>/` y seguí los pasos de la página:
   1. **Entrá con Google** con tu cuenta. En la pantalla de Google, **marcá el permiso de Google Drive** y tocá
      *Continuar*.
   2. **Mové la carpeta:** la sonda creó `sonda-drive` en Mi unidad. En Drive, «Nuevo» → «Carpeta» →
      `prueba-sonda`. Después, clic derecho en `sonda-drive` → «Organizar» → «Mover» → `prueba-sonda` →
      «Mover». Volvé a la página de la sonda → «Ya la moví». Tarda unos segundos: sube y baja 40 MB.
   3. **Hacé una copia:** abrí `sonda-drive` (el enlace de la página) → clic derecho en
      `sonda-drive-40mb.db.gz` → «Hacer una copia». Aparece `Copia de sonda-drive-40mb.db.gz`: clic derecho en
      la copia → «Compartir» → «Copiar vínculo». Pegalo en la página → «Listo». La sonda prueba verla, encontrarla
      en la carpeta y mandarla a la papelera: no tendría que poder ninguna.
   4. **Segundo proyecto:** pegá el *Client ID* y el *Client secret* de la pestaña del paso 2.6 → «Seguir» →
      «Entrar con Google» con **la misma cuenta**. Si Google dice que no verificó la app, tocá *Continuar*.
      Marcá el permiso de Google Drive → *Continuar*.
   5. Dice «Terminó la sonda».
5. **Copiá la tabla** de la terminal: desde `## Sonda de Google Drive` hasta la última línea («Todo coincide…» o
   «No coinciden…»). Seleccionala con el mouse y copiala (Mac: Cmd+C; Linux: Ctrl+Shift+C; PowerShell: clic
   derecho). No tiene secretos: va tal cual al agente.
6. **Volvé el clon a `main`** y cerrá:
   ```sh
   git -C <clon> switch main
   git -C <clon> branch -D feat/sonda-drive
   clear
   exit
   ```

**Para cortar** en cualquier momento: el botón «Cortar la sonda» de la página, o Ctrl+C en la terminal. Igual
revoca el permiso y escribe la tabla con lo que llegó a probar. Si se corta la conexión SSH, el permiso vence solo
en una hora.

| Si dice | Qué hacer |
| --- | --- |
| `No pude usar el puerto <puerto>` | Otro número; cambialo también en los dos clientes de Google y en el `ssh -L` |
| `Falta GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET` | Falta A6 en el servidor de pruebas |
| `accessNotConfigured` | Falta habilitar «Google Drive API» en ese proyecto (pasos 1.2 y 2.2) |
| `invalid_client` | El ID de cliente o el secreto no son de ese proyecto: copialos de nuevo |
| `quedó sin marcar el permiso de Drive` | Volvé a empezar y marcá la casilla de Google Drive en la pantalla de Google |
| `No encuentro el contenedor` | La aplicación no está instalada en esa máquina |

## Después (A11)

1. **Pegale la tabla al agente** en el chat.
2. **Proyecto de pruebas:** *Google Auth Platform* → *Clients* → `Ferrebress` → en *Authorized redirect URIs*,
   el tacho al lado de `http://localhost:<puerto>/` → *Save*. `drive.file` y «Google Drive API» **quedan**: los
   usa la aplicación cuando conectes Drive (A12).
3. **Borrar el segundo proyecto:** elegí `sonda-segundo` en el selector → menú ☰ → *IAM & Admin* → *Settings*
   → *Shut down* → escribí el ID del proyecto que muestra → *Shut down*. Google lo borra del todo a los 30 días;
   desde ya, su cliente deja de andar.
4. **Drive:** clic derecho en `prueba-sonda` (adentro están `sonda-drive` y tu copia) → «Mover a la papelera».
   La sonda ya borró lo suyo. La papelera se vacía sola a los 30 días, o desde «Papelera» → «Vaciar papelera».

## Para el agente

- `run.sh` corre `main.mjs` con la imagen del contenedor de la aplicación (`podman run --network host`, solo
  lectura, sin privilegios, con `env` del servidor), como su usuario, desde una copia de estos archivos que borra
  al terminar. `probe.mjs` hace los pasos; `google.mjs` habla con Google (`fetch`, sin SDK); `browser.mjs` y
  `pages.mjs` son las páginas; `results.mjs`, la tabla.
- Pruebas: `node --test` con un Google de mentira (`fakeGoogle.mjs`), con 100 % de cobertura, y `run_test.sh`
  para esta aplicación y otra (`pnpm checks`, `tools/checks/deploy.mjs`).
