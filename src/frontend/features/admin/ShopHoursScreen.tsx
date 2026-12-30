// CU-02 RF-CF-04 RF-GE-13 ADR-0048 §6
import type { JSX } from "preact";
import { Card } from "@modules/ui-kit/client/ui/index";
import { CardSection } from "@domain/CardSection/CardSection";
import { AdminTab } from "./components/AdminTab";
import { SaveBar } from "./components/SaveBar";
import { ShopHoursBlock } from "./components/ShopHoursBlock";
import styles from "./ShopHoursScreen.module.css";

// Horario del local: when the shop opens each day, with its own save.
export const ShopHoursScreen = (): JSX.Element => (
  <AdminTab>
    <Card isPop isFill class={styles.card}>
      <div class={styles.body}>
        <CardSection
          title="Días y horas de atención"
          desc="Las copias de seguridad se hacen en este horario y al cierre"
        >
          <ShopHoursBlock />
        </CardSection>
      </div>
      <SaveBar saveShortcut="shop-hours.save" discardShortcut="shop-hours.discard" />
    </Card>
  </AdminTab>
);
