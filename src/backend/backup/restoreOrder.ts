// What deploy/backup-restore.sh asks the app's restore command (ADR-0048 §12, ADR-0057 §5, RF-CF-14, RF-CF-24): the
// orders, as the script passes them inside the container. `lista`, `probar <copia>` and `probar-archivo <archivo>`
// (a .db.gz brought by hand, its .json beside it) only read; `bajar <copia> <carpeta>` leaves a copy of Drive, checked,
// in a folder of data/ the script then takes it from; `preparar` (a copy of Drive) and `preparar-archivo` check the copy
// into the destination the script gives, which it then puts in place of the database with the service stopped,
// keeping `<antes>` beside it.
export type RestoreSource = { drive: string } | { file: string };

export type RestoreOrder =
  | { order: "list" }
  | { order: "drill"; source: RestoreSource }
  | { order: "download"; name: string; folder: string }
  | { order: "prepare"; source: RestoreSource; destination: string; before: string };

export const restoreUsage =
  "Uso: lista | probar <copia> | probar-archivo <archivo.db.gz> | bajar <copia> <carpeta> | preparar <copia> <destino> <antes> | preparar-archivo <archivo.db.gz> <destino> <antes>";

const prepared = (source: RestoreSource, rest: readonly string[]): RestoreOrder | null => {
  const [destination, before] = rest;
  return rest.length === 2 && destination && before
    ? { order: "prepare", source, destination, before }
    : null;
};

const drilled = (source: RestoreSource, rest: readonly string[]): RestoreOrder | null =>
  rest.length === 0 ? { order: "drill", source } : null;

type Parse = (what: string | undefined, rest: readonly string[]) => RestoreOrder | null;

// Each order by its word, from what follows it.
const parsers = new Map<string, Parse>([
  ["lista", (what) => (what === undefined ? { order: "list" } : null)],
  ["probar", (name, rest) => (name ? drilled({ drive: name }, rest) : null)],
  ["probar-archivo", (file, rest) => (file ? drilled({ file }, rest) : null)],
  [
    "bajar",
    (name, [folder, ...more]) =>
      name && folder && more.length === 0 ? { order: "download", name, folder } : null,
  ],
  ["preparar", (name, rest) => (name ? prepared({ drive: name }, rest) : null)],
  ["preparar-archivo", (file, rest) => (file ? prepared({ file }, rest) : null)],
]);

// null: not an order it knows.
export const restoreOrderOf = ([order = "", what, ...rest]: readonly string[]): RestoreOrder | null =>
  parsers.get(order)?.(what, rest) ?? null;

// Whether it needs Google Drive, which preproduction does not have (ADR-0057 §5).
export const usesDrive = (order: RestoreOrder): boolean =>
  order.order === "list" || order.order === "download" || "drive" in order.source;
