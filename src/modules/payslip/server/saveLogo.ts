// RF-RS-07 RNF-30 ADR-0061 §6: keeps a business's logo, once checkLogo lets it through, or takes it away.
import { checkLogo } from "./checkLogo";
import { PayslipError } from "./payslipError";
import type { PayslipWrite } from "./payslipWrite";
import { requireVersion } from "./requireVersion";

export const saveLogo = async (
  write: PayslipWrite,
  { id, seen, logo }: { id: string; seen: number; logo: Uint8Array | null },
): Promise<number> => {
  if (logo && checkLogo(logo)) {
    throw new PayslipError(400, "payslip_logo_refused", "The logo is not a PNG that can be used.");
  }
  const result = await write.db
    .updateTable("payslip_business")
    .set({
      ...{ logo: logo && Buffer.from(logo).toString("base64"), version: seen + 1 },
      ...{ updated_at: write.now, updated_by: write.userId },
    })
    .where("id", "=", id)
    .where("version", "=", seen)
    .executeTakeFirstOrThrow();
  await requireVersion(write, "payslip_business", { id, result });
  return seen + 1;
};
