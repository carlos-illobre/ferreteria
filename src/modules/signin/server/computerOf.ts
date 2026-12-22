// RF-US-02 (ADR-0031 §4): the browser and system of the computer that asks for a code, as its User-Agent says them,
// for the phone to show before the fingerprint. Only the family names: null when it is none of these. The header
// is the computer's word, a hint for its owner and no proof.
type Names = readonly (readonly [RegExp, string])[];

// The first that matches: Edge, Opera and Samsung Internet also say «Chrome»; every iPhone browser says «Safari».
const browsers: Names = [
  [/Edg(e|A|iOS)?\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/SamsungBrowser\//, "Samsung Internet"],
  [/Firefox\/|FxiOS\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];
// Android also says «Linux»; iPhone and iPad also say «Mac OS X».
const systems: Names = [
  [/Windows/, "Windows"],
  [/Android/, "Android"],
  [/iPhone|iPad|iPod/, "iOS"],
  [/CrOS/, "ChromeOS"],
  [/Macintosh|Mac OS X/, "macOS"],
  [/Linux/, "Linux"],
];

const nameIn = (names: Names, userAgent: string): string | null =>
  names.find(([pattern]) => pattern.test(userAgent))?.[1] ?? null;

export const computerOf = (userAgent: string): { browser: string | null; system: string | null } => ({
  browser: nameIn(browsers, userAgent),
  system: nameIn(systems, userAgent),
});
