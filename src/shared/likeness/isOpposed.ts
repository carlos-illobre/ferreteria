// RF-VE-16: whether what goes before a word in a text and in a product makes them two things: «con manija» and «SIN manija», «un
// punto» and «dos puntos». Said by only one of them, only «sin» does.
export const isOpposed = (one: string | null, other: string | null): boolean => {
  if (one === other) return false;
  return one === "sin" || other === "sin" || (one !== null && other !== null);
};
