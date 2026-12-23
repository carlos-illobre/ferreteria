// CU-11 RF-IN-04 RF-IN-13
import type { JSX } from "preact";
import { Card, CardBody, GroupHead, Help, Pill } from "@modules/ui-kit/client/ui/index";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import { CountNotice } from "./CountNotice";
import { FoundFacts } from "./FoundFacts";
import { FoundHead } from "./FoundHead";
import { NoProduct } from "./NoProduct";
import { Suggested } from "./Suggested";
import card from "./countCard.module.css";
import styles from "./Found.module.css";

const Next = (): JSX.Element => (
  <div class={styles.next}>
    <GroupHead isFlush>
      {"Sugeridos para contar "}
      <Help title="Sugeridos">
        <p>Los que más se venden y todavía no se contaron, cerca de donde estás.</p>
      </Help>
    </GroupHead>
    <Suggested />
  </div>
);

const Found = ({ product }: { product: Product }): JSX.Element => (
  <>
    <CardBody isScroll class={`${card.body} ${styles.top}`}>
      <FoundHead
        product={product}
        end={
          product.isCounted && (
            <Pill tone="success" icon="circle-check">
              Inventariado
            </Pill>
          )
        }
      />
      <FoundFacts product={product} />
      <CountNotice />
    </CardBody>
    <Next />
  </>
);

// The product being counted, with all that helps to count it, and what to count next. Another product
// (or none) fades in in its place: keyed, so its parts mount again with their entrance.
export const FoundCard = (): JSX.Element => {
  const product = useCount().product.value;
  return (
    <Card isFill isPop class={styles.found}>
      {product ? <Found key={product.id} product={product} /> : <NoProduct key="none" />}
    </Card>
  );
};
