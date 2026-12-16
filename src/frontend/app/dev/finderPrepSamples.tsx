// RF-LP-19: the product finder while the products arrive for the first time.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { FindRow } from "@domain/ProductFinder/FindRow";
import { ProductFinder } from "@domain/ProductFinder/ProductFinder";
import type { CatalogPrep } from "@domain/ProductFinder/catalogPrep";
import { products } from "@domain/mocks/products";

const noop = (): void => undefined;

const Finder = ({ prep }: { prep: CatalogPrep | null }): JSX.Element => (
  <FindRow onScan={noop}>
    <ProductFinder
      products={products}
      placeholder="Buscá un producto para sumarlo"
      isLarge
      prep={prep}
      onPick={noop}
    />
  </FindRow>
);

// Halfway: the field says how much came; typing shows the notice with what will be searched.
export const FinderPrepSample = (): JSX.Element => <Finder prep={{ percent: 45, isStopped: false }} />;

// The connection dropped: it waits, and goes on by itself when it comes back.
export const FinderPrepStoppedSample = (): JSX.Element => <Finder prep={{ percent: 62, isStopped: true }} />;

// From 0 to 100 in a few seconds, then the finder searches; it starts over after a pause.
export const FinderPrepLiveSample = (): JSX.Element => {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    const tick = setInterval(() => setPercent((value) => (value >= 130 ? 0 : value + 4)), 160);
    return () => clearInterval(tick);
  }, []);
  return <Finder prep={percent < 100 ? { percent, isStopped: false } : null} />;
};
