// The result table of the Drive probe, point by point of ADR-0048 §13 (RF-CF-05, RF-CF-11), for the owner to paste
// back. Only what was seen: no ids, emails, tokens nor addresses.
const points = [
  ["folder", "Crear la carpeta `sonda-drive` en Mi unidad", "Se crea"],
  ["marker", "Escribir la marca adentro", "Se escribe"],
  [
    "moved",
    "El responsable la mueve: ¿la sonda la sigue viendo y lee la marca?",
    "Sí: `drive.file` es por archivo, no por lugar (§3.4)",
  ],
  ["upload", "Subir 40 MB con subida reanudable", "Sube; se mide cuánto tarda (supuesto: 5–10 s, 4–8 MB/s)"],
  ["size", "`size` y `md5Checksum` de Drive contra los del archivo", "Iguales (§9.3)"],
  ["sha256", "¿Drive informa `sha256Checksum`?", "«Si está disponible»: si lo informa, igual al del archivo"],
  ["appProperties", "`appProperties` guarda el `sha256`", "Sí (§4)"],
  ["list", "Listar la carpeta", "Están la marca y el archivo subido"],
  ["download", "Bajar el archivo", "Mismo SHA-256"],
  ["copyHidden", "Copia hecha con «Hacer una copia»: pedirla", "No la ve (§11.6)"],
  ["copyNotListed", "Esa copia, al listar la carpeta", "No aparece"],
  ["copyUntouchable", "Esa copia, mandarla a la papelera", "No puede"],
  ["sameAccount", "Segundo proyecto: ¿entró la misma cuenta?", "Sí"],
  [
    "otherProject",
    "Segundo proyecto: pedir la carpeta y la marca, y listar la carpeta",
    "No ve nada (§2, capa 1)",
  ],
  ["trash", "Mandar el archivo subido a la papelera", "Queda en la papelera"],
  ["delete", "Borrarlo para siempre (con la carpeta ya movida), y la marca", "Desaparecen"],
  ["revoke", "Revocar el permiso al terminar", "Revocado"],
];

export const createResults = () => {
  const rows = new Map();
  let current = null;
  return {
    // Runs one point; what it returns, [text, ok], is its row.
    point: async (key, check) => {
      current = key;
      const [text, ok] = await check();
      rows.set(key, { text, ok });
      current = null;
    },
    // A failure belongs to the point that was running, if any.
    fail: (message) => current && rows.set(current, { text: `Falló: ${message}`, ok: false }),
    record: (key, text, ok) => rows.set(key, { text, ok }),
    allOk: () => points.every(([key]) => rows.get(key)?.ok),
    table: (date, failure) => {
      const lines = points.map(([key, point, expected], index) => {
        const row = rows.get(key) ?? { text: "No se probó", ok: false };
        return `| ${index + 1} | ${point} | ${expected} | ${row.text} | ${row.ok ? "sí" : "**NO**"} |`;
      });
      const wrong = points.flatMap(([key], index) => (rows.get(key)?.ok ? [] : [index + 1]));
      return [
        `## Sonda de Google Drive (ADR-0048 §13), ${date}`,
        "",
        "| # | Punto | Esperado (ADR-0048) | Resultado | ¿Coincide? |",
        "|---|---|---|---|---|",
        ...lines,
        "",
        ...(failure ? [`La sonda se cortó: ${failure}`] : []),
        wrong.length === 0
          ? "Todo coincide con ADR-0048."
          : `No coinciden o no se probaron: ${wrong.join(", ")}.`,
      ].join("\n");
    },
  };
};
