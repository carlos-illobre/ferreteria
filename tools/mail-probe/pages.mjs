// The pages of the mail probe (ADR-0062 §7), in the owner's own browser through the SSH port forward (README.md).
const escape = (text) => String(text).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const page = (title, body) => `<!doctype html><html lang="es"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<title>${escape(title)}</title><style>body{font:17px/1.5 system-ui,sans-serif;max-width:40rem;margin:2rem auto;
padding:0 1rem}input{font:inherit;width:100%;padding:.4rem;margin:.2rem 0 1rem;box-sizing:border-box}</style>
<h1>${escape(title)}</h1>${body}</html>`;

export const keysPage = (key) =>
  page(
    "Paso 1 de 2 · Las claves",
    `<p>Pegá las dos claves del proyecto de Google que creó el Gmail del negocio.</p><form method="post">
<input type="hidden" name="key" value="${key}"><label>ID de cliente<input name="clientId" autocomplete="off" required>
</label><label>Secreto del cliente<input name="clientSecret" type="password" autocomplete="off" required></label>
<button>Seguir</button></form>`,
  );

export const consentPage = (url) =>
  page(
    "Paso 2 de 2 · Entrá con el Gmail del negocio",
    `<p>Elegí el Gmail del negocio y aceptá «Enviar correos en tu nombre». <b>Fijate si Google muestra un aviso de
«aplicación sin verificar»</b>: hay que anotarlo.</p><p><a href="${escape(url)}">Entrar con Google</a></p>`,
  );

export const finalPage = (text) =>
  page("Terminó", `<p>${escape(text)}</p><p>Volvé a la terminal: ahí está la tabla para copiar.</p>`);
