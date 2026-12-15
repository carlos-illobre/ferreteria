import type { JSX } from "preact";
import { DesktopPitch } from "./DesktopPitch";
import { DesktopEdges } from "./DesktopEdges";
import { DesktopScene } from "./DesktopScene";
import { ModeButton } from "./ModeButton";
import { SignInCard } from "./SignInCard";
import { useCanvasScale } from "./useCanvasScale";
import styles from "./LoginDesktop.module.css";

// The computer's entry: the original screen the owner chose, copied as is (lineamientos [SI]).
export const LoginDesktop = (): JSX.Element => {
  const canvas = useCanvasScale();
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
        <ModeButton look="light" />
      </div>
    </main>
  );
};
