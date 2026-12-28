// RF-RS-34 ADR-0061 §5: Manrope inside every PDF, as TTF: from WOFF2 the text is invisible in some readers.
import bold from "./fonts/Manrope_700Bold.ttf?inline";
import regular from "./fonts/Manrope_400Regular.ttf?inline";
import semibold from "./fonts/Manrope_600SemiBold.ttf?inline";
import type { Weight } from "./pen";

const bytesOf = (dataUrl: string): Buffer => Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

export const payslipFonts: Readonly<Record<Weight, Buffer>> = {
  ...{ regular: bytesOf(regular), semibold: bytesOf(semibold), bold: bytesOf(bold) },
};
