// The invented phones of the mocks (RF-RS-67): Ana and Bruno have one; Carla, none.
import type { LinkedPhone } from "@modules/payslip/shared/linkViews";

const linkedAt = "2026-12-01T13:00:00.000Z";
const phones = new Map<string, LinkedPhone[]>(
  ["ana", "bruno"].map((employeeId) => [employeeId, [{ id: `celular-${employeeId}`, linkedAt }]]),
);

export const phonesOf = (employeeId: string): LinkedPhone[] => phones.get(employeeId) ?? [];
export const linkPhoneOf = (employeeId: string): void => {
  phones.set(employeeId, [...phonesOf(employeeId), { id: crypto.randomUUID(), linkedAt }]);
};
export const unlinkPhoneOf = (employeeId: string, phoneId: string): void => {
  phones.set(
    employeeId,
    phonesOf(employeeId).filter(({ id }) => id !== phoneId),
  );
};
