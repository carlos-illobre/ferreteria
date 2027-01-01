// A division of whole numbers, never negative, rounded half up: exact, where floating point may fall short of the half.
export const halfUp = (amount: bigint, parts: bigint): bigint => (amount * 2n + parts) / (parts * 2n);
