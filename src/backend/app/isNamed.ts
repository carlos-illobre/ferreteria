// ADR-0034 §4: whether a name read from a photo names one of ours (a supplier, a customer): without case nor
// accents, one name inside the other. Nothing read names nothing.
import { foldSearchText } from "@shared/catalog/foldSearchText";

export const isNamed = (read: string, name: string): boolean => {
  const [one, other] = [foldSearchText(read.trim()), foldSearchText(name)];
  return one !== "" && (one.includes(other) || other.includes(one));
};
