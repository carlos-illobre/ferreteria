// Lowercase and without accents, so «acetica» finds «acética».
// Replaced the copy that lived in domain/ProductFinder.
export const foldText = (text: string): string => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
