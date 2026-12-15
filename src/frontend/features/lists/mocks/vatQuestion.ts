import type { VatQuestion } from "@shared/lists/types";

// docs/ux/maqueta lists.html ?case=iva: IXNOVA's new list does not say whether it includes VAT.
export const vatQuestion: VatQuestion = {
  supplier: "IXNOVA",
  file: "IXNOVA lista 49.xlsx",
  readCount: 4122,
  previousHasVat: false,
  previousNote: "Marcado: lo que respondiste en la lista 48, el 25/11.",
  sample: [
    ["0020250/1", "Cemento de contacto 250 cc · $ 2.840,10"],
    ["0010280/1", "Silicona acética A300 · $ 3.229,00"],
    ["00NDC115", "Disco de corte 115 mm · $ 1.462,30"],
  ],
};
