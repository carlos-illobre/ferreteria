// ADR-0049 §3 and «Lo que se pierde»: how the keys are looked after, in a card under them on the phone, which has no «?».
import type { JSX } from "preact";
import { Card } from "@modules/ui-kit/client/ui/index";
import { CareList } from "./CareList";

export const CareCard = (): JSX.Element => (
  <Card title="Cómo se cuidan" isPop delay={80}>
    <CareList />
  </Card>
);
