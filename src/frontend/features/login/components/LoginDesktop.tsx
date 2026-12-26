// CU-01
// The computer's entry: the original screen the owner chose, copied as is (lineamientos [SI]).
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ThemeToggle } from "@modules/ui-kit/client/ui/index";
import { useEnterApp } from "../useEnterApp";
import { ComputerScanSheet } from "./ComputerScanSheet";
import { DesktopPitch } from "./DesktopPitch";
import { DesktopEdges } from "./DesktopEdges";
import { DesktopScene } from "./DesktopScene";
import { SignInCard } from "./SignInCard";
import { useCanvasScale } from "./useCanvasScale";
import { useLinkedCode } from "./useLinkedCode";
import styles from "./LoginDesktop.module.css";

export const LoginDesktop = (): JSX.Element => {
  const canvas = useCanvasScale();
  // RF-US-02: a wide phone, or one asking for the desktop site, also opens the link of a computer's QR.
  const [code, setCode] = useState<string | null>(null);
  const forgetCode = useLinkedCode(setCode);
  const enterApp = useEnterApp();
  const close = (): void => {
    forgetCode();
    setCode(null);
  };
  return (
    <main class={styles.desk}>
      <div ref={canvas} class={styles.canvas}>
        <DesktopScene />
        <DesktopEdges />
        <div class={styles.left}>
          <DesktopPitch />
        </div>
        <div class={styles.right}>
          <SignInCard />
        </div>
        <ThemeToggle look="solid" label="Cambiar el modo" class={styles.mode} />
      </div>
      {code && <ComputerScanSheet code={code} onClose={close} onIn={enterApp} />}
    </main>
  );
};
