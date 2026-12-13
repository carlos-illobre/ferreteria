// CU-02 RF-CF-01 RF-US-02 RF-US-06
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { Settings } from "@shared/settings/types";
import { getSettings } from "./api";
import { AccountCard } from "./components/AccountCard";
import { LookCard } from "./components/LookCard";
import { PhoneCard } from "./components/PhoneCard";
import styles from "./SettingsScreen.module.css";

// Configuración: how the app looks and moves for this user, the linked phone and the account.
export const SettingsScreen = (): JSX.Element | null => {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    void getSettings().then(setSettings);
  }, []);
  if (!settings) return null;
  return (
    <div class={styles.cfg}>
      <div class={styles.col}>
        <LookCard />
        <PhoneCard phone={settings.phone} />
      </div>
      <div class={styles.col}>
        <AccountCard settings={settings} />
      </div>
    </div>
  );
};
