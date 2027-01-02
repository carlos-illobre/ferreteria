// ADR-0067 §5: before the tests, and `pnpm dev:full`: whether the second program that opens the sheets is there. Without it no list is imported, and
// here it says once what to do.
import { existsSync } from "node:fs";

const isThere = (): boolean => existsSync(".python/installed.txt");

export default (): void => {
  if (!isThere())
    console.error(
      "\nFaltan las librerías de Python que comprueban las planillas: corré `pnpm python` (hace falta Python 3.10 o más nuevo, con pip). Sin ellas no se importa ninguna lista, y las pruebas que lo hacen fallan.\n",
    );
};
