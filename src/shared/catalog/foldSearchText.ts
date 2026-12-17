// ADR-0022 §4, ADR-0029 §1, RF-VE-01: the one fold of a product's search text and of what is typed to find it:
// lower case and without accents, so «acetica» finds «Acética».
export const foldSearchText = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
