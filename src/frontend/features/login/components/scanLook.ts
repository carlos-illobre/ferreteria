// RF-US-02 RF-US-06 RF-US-29: what the phone says at each step with a computer's code, by what the code is for.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { CodePurpose } from "@modules/signin/shared/types";
import type { ComputerScan, ScanStep } from "./useComputerScan";

export interface ScanLook {
  sheetTitle: string;
  icon: IconName;
  title: string;
  says: string;
  // Its button; none while the fingerprint is being put.
  button?: string;
}

const enterLooks: Partial<Record<ScanStep, ScanLook>> = {
  fingerprint: {
    sheetTitle: "Entrar en la compu",
    icon: "fingerprint",
    title: "Poné la huella",
    says: "Con tu huella entra esta compu:",
  },
  check: {
    sheetTitle: "Entrar en la compu",
    icon: "fingerprint",
    title: "Falta la huella",
    says: "Con tu huella entra esta compu:",
    button: "Poner la huella",
  },
};

const confirmLooks: Partial<Record<ScanStep, ScanLook>> = {
  fingerprint: {
    sheetTitle: "Confirmá el cambio",
    icon: "fingerprint",
    title: "Poné la huella",
    says: "Para confirmar el cambio en esta compu:",
  },
  check: {
    sheetTitle: "Confirmá el cambio",
    icon: "shield-check",
    title: "¿Estás haciendo un cambio en esa compu?",
    says: "Esa compu ya está con tu cuenta y quiere hacer un cambio importante. Si no lo pediste vos recién, o alguien te mostró el código, cancelá.",
    button: "Sí, lo pedí yo",
  },
};

const connecting = {
  sheetTitle: "Conectar el celular",
  says: "Con tu huella entrás a tu nombre en este celular, para escanear con él. En esta compu no entra nadie:",
};
const connectLooks: Partial<Record<ScanStep, ScanLook>> = {
  fingerprint: { ...connecting, icon: "fingerprint", title: "Poné la huella" },
  check: { ...connecting, icon: "fingerprint", title: "Falta la huella", button: "Poner la huella" },
};

const missingLooks: Partial<Record<ScanStep, ScanLook>> = {
  register: {
    sheetTitle: "Registrá tu huella",
    icon: "fingerprint",
    title: "Primero registrá tu huella",
    says: "En este celular todavía no está registrada. Después seguimos con la compu.",
    button: "Registrar la huella",
  },
  google: {
    sheetTitle: "Entrá en este celular",
    icon: "log-in",
    title: "Primero entrá con Google",
    says: "Hace falta en este celular, una vez. Después seguimos con la compu.",
    button: "Continuar con Google",
  },
};

const purposeLooks: Record<CodePurpose, Partial<Record<ScanStep, ScanLook>>> = {
  enter: enterLooks,
  confirm: confirmLooks,
  connect: connectLooks,
};

// Nothing while aiming or looking for the computer.
export const scanLookOf = ({
  step,
  computer,
}: Pick<ComputerScan, "step" | "computer">): ScanLook | undefined =>
  missingLooks[step] ?? purposeLooks[computer?.purpose ?? "enter"][step];
