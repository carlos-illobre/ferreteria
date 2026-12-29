# es-ar module: amounts, numbers and days as Argentina writes them

For the AI agent of **another project**. **Extracted:** copy `src/modules/es-ar/` as it is; read only this folder. The
design is in [ADR-0055](../../../docs/adr/0055-kit-de-pantallas.md). It is what `src/modules/ui-kit/` writes with, and the host's
server uses it too.

## What it does

Plain TypeScript (valibot only), for the screens and the server alike. It knows nothing of the application.
It is a **leaf module**: it depends on no other module, so another module may depend on it (the kit does). Every file
is at 100 % coverage.

- **Money:** whole pesos, thousands with dots, a true minus sign: `formatMoney(-500)` → «−$ 500»; `formatThousands`,
  `isNegativeMoney`, `parseMoney` («24.600» → 24600).
- **Numbers:** decimal comma: `formatDecimal`, `parseDecimal`, `formatPercent` («12,5 %»).
- **Words:** `countText` («1 factura», «0 facturas»), `foldText` (lowercase, no accents), `hasWords` (search),
  `withoutDirectionMarks` (a text from outside, without the marks that turn its direction around).
- **Days** are ISO strings («2026-12-14»): they compare as text and travel as they are. `addDays`, `daysBetween`,
  `dateOf` (noon UTC, so no time zone moves the day), `isoOf`, `dateText`, `dayMonth`, `dayMonthYear`, `weekdayName`,
  `isoDaySchema` (valibot). `typedDay` and `typedMonth` read them however they are typed («12122026», «1/3/20», «4-27»).

## Files

```
shared/   one function per file, named like it; tests next to them
```

## Plugging it in

The alias `@modules` → `src/modules`; anything imports `@modules/es-ar/shared/<name>`. Of the other modules, only the
kit imports it. Another country or language: a module of its own with the same names.
