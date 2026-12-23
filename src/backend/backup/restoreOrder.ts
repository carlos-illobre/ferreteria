// What deploy/backup-restore.sh asks the app's restore command (ADR-0048 §12, RF-CF-14): the orders, as the script
// passes them inside the container. `lista` and `probar <copia>` only read; `preparar` (a copy of Drive) and
// `preparar-archivo` (a .db.gz brought by hand, its .json beside it) check the copy into the destination the script
// gives, which it then puts in place of the database with the service stopped, keeping `<antes>` beside it.
export type RestoreSource = { drive: string } | { file: string };

export type RestoreOrder =
  | { order: "list" }
  | { order: "drill"; name: string }
  | { order: "prepare"; source: RestoreSource; destination: string; before: string };

export const restoreUsage =
  "Uso: lista | probar <copia> | preparar <copia> <destino> <antes> | preparar-archivo <archivo.db.gz> <destino> <antes>";

const prepared = (source: RestoreSource, rest: readonly string[]): RestoreOrder | null => {
  const [destination, before] = rest;
  return rest.length === 2 && destination && before
    ? { order: "prepare", source, destination, before }
    : null;
};

type Parse = (what: string | undefined, rest: readonly string[]) => RestoreOrder | null;

// Each order by its word, from what follows it.
const parsers = new Map<string, Parse>([
  ["lista", (what) => (what === undefined ? { order: "list" } : null)],
  ["probar", (name, rest) => (name && rest.length === 0 ? { order: "drill", name } : null)],
  ["preparar", (name, rest) => (name ? prepared({ drive: name }, rest) : null)],
  ["preparar-archivo", (file, rest) => (file ? prepared({ file }, rest) : null)],
]);

// null: not an order it knows.
export const restoreOrderOf = ([order = "", what, ...rest]: readonly string[]): RestoreOrder | null =>
  parsers.get(order)?.(what, rest) ?? null;
