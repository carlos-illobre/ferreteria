// Lowercase and without accents, so «acetica» finds «acética».
export const foldText = (text: string): string => text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
