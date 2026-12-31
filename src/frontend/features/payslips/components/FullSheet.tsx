// CU-26 RF-RS-74 RF-RS-47: the sheet of an issued receipt in full screen: both copies, covered while the amounts are hidden.
import type { JSX } from "preact";
import { privacy } from "@lib/privacy/privacy";
import { CircleButton, FullScreen } from "@modules/ui-kit/client/ui/index";
import { useSharpPages } from "@lib/pdf/useSharpPages";
import styles from "../Payslips.module.css";

export interface FullSheetProps {
  name: string;
  file: Blob;
  // The ones on the screen behind, seen until they are drawn at this size.
  pages: string[];
  onClose: () => void;
}

const Eye = (): JSX.Element => {
  const isPrivate = privacy.isPrivate.value;
  return (
    <CircleButton
      icon={isPrivate ? "eye-off" : "eye"}
      label={isPrivate ? "Mostrar los importes" : "Ocultar los importes"}
      isPressed={isPrivate}
      data-shortcut="app.amounts"
      onClick={privacy.toggle}
    />
  );
};

export const FullSheet = ({ name, file, pages, onClose }: FullSheetProps): JSX.Element => {
  const { shown, drawAt } = useSharpPages({ file, pages });
  return (
    <FullScreen
      {...{ name, onClose, pages: shown, onWidth: drawAt }}
      pageClass={styles.fullPage}
      tools={<Eye />}
    />
  );
};
