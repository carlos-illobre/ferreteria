// RF-RE-03: the taxes paid are the fixed costs of this category.
const TAX_CATEGORY = "Impuestos";

export const isTax = ({ category }: { category: string }): boolean => category === TAX_CATEGORY;
