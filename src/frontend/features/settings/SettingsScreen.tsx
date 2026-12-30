// CU-02 RF-CF-01 RF-US-02 RF-US-06
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { canDo } from "@domain/Access/canDo";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { MoreBelow, Stack, useViewport } from "@modules/ui-kit/client/ui/index";
import type { LinkedPhone } from "@shared/settings/types";
import { getSettings, listenLinkedPhone } from "./api";
import { AccountCard } from "./components/AccountCard";
import { KeyboardCard } from "./components/KeyboardCard";
import { LookCard } from "./components/LookCard";
import { OfflineCard } from "./components/OfflineCard";
import { PhoneCard } from "./components/PhoneCard";
import { SellingCard } from "./components/SellingCard";
import styles from "./SettingsScreen.module.css";

// RF-US-06: the linked device while Configuración is open (the channel is usually open already: the last presence).
const useLinkedDevice = (owner: string | undefined): LinkedPhone | null => {
  const isPhone = useViewport().isPhone.value;
  const [phone, setPhone] = useState<LinkedPhone | null>(null);
  useEffect(
    () => (owner === undefined ? undefined : listenLinkedPhone(owner, isPhone, setPhone)),
    [owner, isPhone],
  );
  return phone;
};

// RF-SC-02, RF-VE-15: for whoever may sell.
const Selling = (): JSX.Element | null =>
  canDo("sell.charge") ? (
    <>
      <SellingCard />
      {import.meta.env.VITE_OFFLINE === "1" && <OfflineCard />}
    </>
  ) : null;

export interface SettingsScreenProps {
  onLeave: () => void;
}

// Configuración: how the app looks and moves for this user, the linked phone and the account.
export const SettingsScreen = ({ onLeave }: SettingsScreenProps): JSX.Element | null => {
  const settings = useLoaded(getSettings);
  const isPhone = useViewport().isPhone.value;
  const phone = useLinkedDevice(settings?.account.name);
  if (!settings) return null;
  return (
    <div class={styles.cfg}>
      <Stack gap="s4" isStaggered class={styles.col}>
        <LookCard />
        <PhoneCard phone={phone} />
      </Stack>
      <MoreBelow over="page" />
      <Stack gap="s4" isStaggered class={styles.col}>
        <Selling />
        {!isPhone && <KeyboardCard />}
        <AccountCard settings={settings} onLeave={onLeave} />
      </Stack>
      <MoreBelow over="page" />
    </div>
  );
};
