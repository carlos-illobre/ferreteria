// CU-02 RF-CF-01 RF-US-02 RF-US-06
import type { JSX } from "preact";
import { useLoaded } from "@lib/store/useLoaded";
import { Stack } from "@lib/ui/index";
import { getSettings } from "./api";
import { AccountCard } from "./components/AccountCard";
import { LookCard } from "./components/LookCard";
import { PhoneCard } from "./components/PhoneCard";
import styles from "./SettingsScreen.module.css";

// Configuración: how the app looks and moves for this user, the linked phone and the account.
export const SettingsScreen = (): JSX.Element | null => {
  const settings = useLoaded(getSettings);
  if (!settings) return null;
  return (
    <div class={styles.cfg}>
      <Stack gap="s4" isStaggered class={styles.col}>
        <LookCard />
        <PhoneCard phone={settings.phone} />
      </Stack>
      <Stack gap="s4" isStaggered class={styles.col}>
        <AccountCard settings={settings} />
      </Stack>
    </div>
  );
};
