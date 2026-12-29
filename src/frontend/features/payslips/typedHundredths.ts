// RNF-30: what someone typed with up to two decimals, in hundredths («1.765,5» → 176550); null if it is not a number written so. A
// point only separates thousands: «1765.50» would be read a hundred times bigger, so it is not taken.
export const typedHundredths = (text: string): number | null => {
  const typed = text.replace(/[$%\s]/g, "");
  if (!/^(\d{1,12}|\d{1,3}(\.\d{3}){1,3})(,\d{1,2})?$/.test(typed)) return null;
  const [whole = "", decimals = ""] = typed.replaceAll(".", "").split(",");
  return Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
};
