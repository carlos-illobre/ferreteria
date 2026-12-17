// CU-06 RF-VE-01 RF-LP-19
import type { JSX } from "preact";
import { PrepNotice } from "@domain/ProductFinder/PrepNotice";
import { useCatalog } from "../useCatalog";
import { NoResults } from "./NoResults";

// No product in sight: the first download still running (the finders' own notice), or nothing matches.
export const CatalogEmpty = (): JSX.Element => {
  const catalog = useCatalog();
  const prep = catalog.prep.value;
  return prep ? <PrepNotice prep={prep} query={catalog.query.value} /> : <NoResults />;
};
