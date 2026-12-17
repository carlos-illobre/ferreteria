// ADR-0022 §4, ADR-0029 §1: a product's search text as stored and searched, in lower case without accents, so
// «acetica» finds «acética».
export const foldSearchText = (text: string): string =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
