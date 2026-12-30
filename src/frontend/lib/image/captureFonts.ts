// RF-EM-01, ADR-0038, ADR-0043 §3: the letters of a capture, with their files inside. The library looks for them through an inline
// <style>, which the site's Content-Security-Policy blocks, and then nothing is drawn: they are given to it instead.
const familyOf = (name: string): string => name.replace(/["']/g, "").toLowerCase();

const dataUrlOf = (file: Blob): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The font could not be read."));
    reader.readAsDataURL(file);
  });

const addressIn = (rule: CSSFontFaceRule): string =>
  /url\(["']?([^"')]+)/.exec(rule.style.getPropertyValue("src"))?.[1] ?? "";

const embedded = async (rule: CSSFontFaceRule): Promise<string> => {
  const address = addressIn(rule);
  const response = await fetch(new URL(address, rule.parentStyleSheet?.href ?? location.href), {
    cache: "force-cache",
  });
  if (!response.ok) throw new Error(`The font is gone (${response.status}).`);
  return rule.cssText.replace(address, await dataUrlOf(await response.blob()));
};

// Only the families in use: Ingreso's is not brought for the rest.
export const captureFonts = async (): Promise<string> => {
  const loaded = [...document.fonts].filter(({ status }) => status === "loaded");
  const inUse = new Set(loaded.map(({ family }) => familyOf(family)));
  const rules = [...document.styleSheets]
    .flatMap((sheet) => [...sheet.cssRules])
    .filter((rule) => rule instanceof CSSFontFaceRule)
    .filter((rule) => inUse.has(familyOf(rule.style.getPropertyValue("font-family"))));
  // One that does not come leaves the system's letters, not a report without its capture.
  return (await Promise.all(rules.map((rule) => embedded(rule).catch(() => "")))).join("\n");
};
