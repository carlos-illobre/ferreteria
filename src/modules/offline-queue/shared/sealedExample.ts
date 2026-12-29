// A sealed entry with its key and what it says: both sides must open it, and whoever writes another client can check
// theirs against it.
import type { SealedEntry } from "./types";

export const sealedExample: { secret: string; entry: SealedEntry; value: unknown } = {
  secret: "AwoRGB8mLTQ7QklQV15lbHN6gYiPlp2kq7K5wMfO1dw",
  entry: {
    keyId: "example",
    position: 7,
    iv: "AQwXIi04Q05ZZG96",
    sealed: "RG0k1LN5oR2f3eiVyRSJX_mST5-cCyUvzVu37ileqbGFtQ",
  },
  value: { text: "ñandú" },
};
