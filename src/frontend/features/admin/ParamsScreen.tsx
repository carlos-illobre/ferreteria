// CU-02 RF-CF-02 RF-CF-03 RF-CF-04 RF-GE-13
import type { JSX } from "preact";
import { Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import { AdminTab } from "./components/AdminTab";
import { AiExamplesPart } from "./components/AiExamplesPart";
import { ParamsCard } from "./components/ParamsCard";
import styles from "./ParamsScreen.module.css";

const Parts = (): JSX.Element => (
  <>
    <AiExamplesPart />
    <ParamsCard />
  </>
);

// Parámetros: every number the app works with, for everyone, and the shop's hours, each part only for whoever may see it
// (ADR-0047 §3).
export const ParamsScreen = (): JSX.Element => (
  <AdminTab>
    {useViewport().isPhone.value ? (
      <Stack isOneColumn>
        <Parts />
      </Stack>
    ) : (
      <div class={styles.main}>
        <Parts />
      </div>
    )}
  </AdminTab>
);
