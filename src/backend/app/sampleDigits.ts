// ADR-0025 §3, RF-LP-17: the digits of the anonymised sample. Each digit changes for another, so a price, a phone or
// a DNI keeps its format and nothing of the original; a CUIT or CUIL keeps its type and gets a valid check digit.

// Another digit, never the same; the first digit is never 0, so the number keeps its length.
const otherDigit = (digit: string, isFirst: boolean, random: () => number): string => {
  const options = [..."0123456789"].filter((each) => each !== digit && !(isFirst && each === "0"));
  return options[Math.floor(random() * options.length)] as string;
};

// In a number cell no digit becomes 0: a last decimal 0 would vanish and change its format.
const change = (text: string, random: () => number, isNumber = false): string => {
  const first = text.search(/\d/);
  return text.replace(/\d/g, (digit, at: number) => otherDigit(digit, isNumber || at === first, random));
};

// A CUIT or CUIL as written: its type (20, 23, 24, 27, 30, 33, 34), eight digits and the check digit.
const cuitShape = /^(?:2[0347]|3[034])[-\s.]?\d{8}[-\s.]?\d$/;
const weights = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];

const checkOf = (digits: number[]): number => {
  const sum = digits.reduce((total, digit, at) => total + digit * (weights[at] as number), 0);
  return (11 - (sum % 11)) % 11;
};

// The type stays (it says only person or company); the eight digits change; a check of 10 does not exist, so the
// last of them moves by one, which changes the check.
const cuit = (run: string, random: () => number): string => {
  const digits = run.replace(/\D/g, "");
  const body = [...(digits.slice(0, 2) + change(digits.slice(2, 10), random))].map(Number);
  if (checkOf(body) === 10) body[9] = ((body[9] as number) + 1) % 10;
  const invented = [...body, checkOf(body)];
  let at = 0;
  return run.replace(/\d/g, () => String(invented[at++]));
};

// A run of digits of a text (phone, DNI, CUIT, a code): another of the same format.
const run = (text: string, random: () => number): string =>
  cuitShape.test(text) ? cuit(text, random) : change(text, random);

export const sampleDigits = { change, run };
