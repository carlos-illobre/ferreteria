// The pages of the Drive probe (ADR-0048 §13), in the owner's own browser through the SSH port forward
// (README.md): one step each, in plain words. Every form carries the run's key.
const escape = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const style = `body{font:17px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;padding:0 1rem}
a.button,button{display:inline-block;font:inherit;padding:.6rem 1.2rem;border-radius:.6rem;border:0;
background:#3b5bdb;color:#fff;text-decoration:none;cursor:pointer}input{font:inherit;width:100%;padding:.4rem;
margin:.2rem 0 1rem;box-sizing:border-box}.note{background:#fff3bf;padding:.6rem 1rem;border-radius:.6rem}
.cancel button{background:#868e96;margin-top:2rem}li{margin:.4rem 0}`;

const page = (title, body, key) => `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<title>${escape(title)}</title><style>${style}</style><h1>${escape(title)}</h1>${body}${
  key
    ? `<form class="cancel" method="post"><input type="hidden" name="key" value="${key}">
<input type="hidden" name="action" value="cancel"><button>Cortar la sonda</button></form>`
    : ""
}</html>`;

const note = (text) => (text ? `<p class="note">${escape(text)}</p>` : "");

const form = (key, fields, button) => `<form method="post"><input type="hidden" name="key" value="${key}">
${fields}<button>${escape(button)}</button></form>`;

const folderLink = (id) => `https://drive.google.com/drive/folders/${encodeURIComponent(id)}`;

export const connectPage = (key, { url, title, text }, warning) =>
  page(
    title,
    `<p>${escape(text)}</p><p>En la pantalla de Google, <b>marcá el permiso de Google Drive</b> y tocá
«Continuar».</p>${note(warning)}<p><a class="button" href="${escape(url)}">Entrar con Google</a></p>`,
    key,
  );

export const movePage = (key) =>
  page(
    "Paso 2 de 4 · Mové la carpeta",
    `<p>La sonda creó la carpeta <b>sonda-drive</b> en <a href="https://drive.google.com/drive/my-drive"
target="_blank">Mi unidad</a>, con su marca adentro.</p><ol><li>En Mi unidad, creá una carpeta <b>prueba-sonda</b>:
«Nuevo» → «Carpeta».</li><li>Mové <b>sonda-drive</b> adentro de <b>prueba-sonda</b>: clic derecho en
<b>sonda-drive</b> → «Organizar» → «Mover» → <b>prueba-sonda</b> → «Mover».</li></ol>${form(key, "", "Ya la moví")}`,
    key,
  );

export const copyPage = (key, folderId, warning) =>
  page(
    "Paso 3 de 4 · Hacé una copia",
    `<p>La sonda subió un archivo de prueba de 40 MB. Ahora, con tu cuenta, hacé una copia en Drive:</p><ol>
<li>Abrí <a href="${folderLink(folderId)}" target="_blank">la carpeta <b>sonda-drive</b></a>.</li><li>Clic derecho
en <b>sonda-drive-40mb.db.gz</b> → «Hacer una copia». Aparece <b>Copia de sonda-drive-40mb.db.gz</b>.</li><li>Clic
derecho en la copia → «Compartir» → «Copiar vínculo».</li><li>Pegá el vínculo acá abajo.</li></ol>${note(warning)}
${form(key, `<label>Vínculo de la copia<input name="link" autocomplete="off" required></label>`, "Listo")}`,
    key,
  );

export const secondPage = (key) =>
  page(
    "Paso 4 de 4 · Segundo proyecto",
    `<p>Pegá el ID de cliente y el secreto del <b>segundo proyecto</b> (README, «Antes», paso 2). Quedan solo
en la memoria de la sonda y se olvidan al terminar.</p>${form(
      key,
      `<label>ID de cliente<input name="clientId" autocomplete="off" required></label>
<label>Secreto del cliente<input name="clientSecret" type="password" autocomplete="off" required></label>`,
      "Seguir",
    )}`,
    key,
  );

export const finalPage = (text) =>
  page(
    "Terminó la sonda",
    `<p>${escape(text)}</p><p>Volvé a la terminal: ahí está la tabla para copiar.</p>`,
  );

export const consents = {
  first: {
    title: "Paso 1 de 4 · Entrá con Google",
    text: "Entrá con la cuenta de Google del responsable.",
  },
  second: {
    title: "Paso 4 de 4 · Entrá con Google otra vez",
    text: "Entrá con la misma cuenta de antes, ahora para el segundo proyecto. Si Google dice que no verificó la app, tocá «Continuar».",
  },
};
