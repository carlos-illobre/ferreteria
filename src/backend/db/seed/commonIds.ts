// The fixed ids of the common invented data (plan B2), so each feature's seed and the end-to-end tests find
// them without depending on one another.
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

export const commonIds = {
  // RF-US-03: three users; what each may do comes from its roles (commonRoles): the first, everything; the second
  // and the third, «Mostrador».
  users: [id(1), id(2), id(3)],
  roles: { business: id(901), counter: id(902) },
  suppliers: { erpa: id(11), threeGe: id(12), ixnova: id(13) },
  products: {
    contactCement: id(101),
    tape: id(102),
    wrench: id(103),
    superglue: id(104),
    cuttingDisc: id(105),
    silicone: id(106),
    cable: id(107),
    screw: id(108),
  },
} as const;
