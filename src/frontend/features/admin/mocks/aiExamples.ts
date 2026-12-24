// RF-GE-10 mocks: the invented photos for the AI test, all 20 in, and their notice, for Administración's part of
// whoever has «Parámetros»; /admin?aiExamples=ready shows them (without it, as while they are being gathered: none).
// The photos are drawings of a paper.
import type { AdminParts } from "@shared/admin/types";
import { noticeKinds } from "@shared/notices/noticeKinds";
import type { ShownExample } from "@shared/reading/types";

const paper = (heading: string, lines: number): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 400"><rect width="300" height="400" fill="#E9E4DC"/>` +
      `<rect x="30" y="24" width="240" height="352" rx="6" fill="#FFFDF8" transform="rotate(-2 150 200)"/>` +
      `<text x="56" y="76" font-family="sans-serif" font-size="20" font-weight="700" fill="#4A4038">${heading}</text>` +
      Array.from(
        { length: lines },
        (_, i) =>
          `<rect x="56" y="${104 + i * 22}" width="${120 + ((i * 37) % 70)}" height="7" rx="3" fill="#C9C0B4"/>` +
          `<rect x="214" y="${104 + i * 22}" width="34" height="7" rx="3" fill="#C9C0B4"/>`,
      ).join("") +
      `</svg>`,
  )}`;

type Kind = [
  name: string,
  one: string,
  heading: string,
  count: number,
  facts: (n: number) => [string, string][],
];

const kinds: Kind[] = [
  [
    "Remitos",
    "Remito",
    "REMITO",
    6,
    (n) => [
      ["Proveedor", n % 2 ? "ERPA" : "IXNOVA"],
      ["Número", `R 0001-0000452${n}`],
      ["Renglones", String(8 + n)],
    ],
  ],
  [
    "Facturas",
    "Factura",
    "FACTURA A",
    6,
    (n) => [
      ["Proveedor", n % 2 ? "ERPA" : "Bulonera Oeste"],
      ["Número", `A 0004-0001856${n}`],
      ["Total", `$ ${180 + n * 12}.300`],
    ],
  ],
  [
    "Hojas del cuaderno",
    "Hoja del cuaderno",
    "Ventas",
    4,
    (n) => [
      ["Día", `0${n + 1}/12`],
      ["Ventas", String(14 + n * 3)],
    ],
  ],
  [
    "Comprobantes",
    "Comprobante",
    "TRANSFERENCIA",
    4,
    (n) => [
      ["Medio", n % 2 ? "Transferencia" : "Tarjeta"],
      ["Importe", `$ ${42 + n * 7}.500`],
    ],
  ],
];

const examplesOf = ([, one, heading, count, facts]: Kind): ShownExample[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${one}-${i + 1}`,
    photo: paper(heading, 9 + (i % 4)),
    title: `${one} ${i + 1}`,
    facts: facts(i + 1),
  }));

const isReady = (): boolean => new URLSearchParams(globalThis.location?.search).get("aiExamples") === "ready";

// ADR-0052 §2: the groups and the notice, only when asked for.
export const mockAiExamples = (): Required<Pick<AdminParts, "aiExamples" | "notices">> | null =>
  isReady()
    ? {
        aiExamples: kinds.map((kind) => ({ name: kind[0], examples: examplesOf(kind) })),
        notices: [
          {
            id: "notice-ai",
            place: noticeKinds.aiExamples.place,
            text: noticeKinds.aiExamples.text({}),
            when: "Hoy, 08:30",
          },
        ],
      }
    : null;
