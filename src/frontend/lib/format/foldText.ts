// Lowercase and without accents, so «acetica» finds «acética».
// Replaces domain/ProductFinder/foldText.ts (now a re-export of this one).
export const foldText = (text: string): string => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
