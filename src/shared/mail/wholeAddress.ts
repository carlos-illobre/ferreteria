// RF-US-34: the address somebody means: what they typed goes before «@gmail.com»; with an «@», it is what they typed.
import { usualMailEnding } from "./usualMailEnding";

export const wholeAddress = (typed: string): string => {
  const text = typed.trim();
  return text === "" || text.includes("@") ? text : text + usualMailEnding;
};
