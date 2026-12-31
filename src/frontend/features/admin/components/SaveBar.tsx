// CU-02 RF-CF-02 RF-GE-13 RF-GE-14: the one bar that saves everything typed in the tab, always in sight: how many changes wait,
// «Descartar» and «Guardar cambios», which with something not valid says what to look at and takes there. With nothing
// to save it is off and says so, next to «Sin cambios».
import type { JSX } from "preact";
import { DiscardButton } from "@domain/DiscardButton/DiscardButton";
import { countText } from "@modules/es-ar/shared/countText";
import type { ButtonProps } from "@modules/ui-kit/client/ui/Button/Button";
import { ActionBar, Button, FormButton, useViewport } from "@modules/ui-kit/client/ui/index";
import { unsavedCount } from "../unsavedCount";
import { useAdmin } from "../useAdmin";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SaveBar.module.css";

export interface SaveBarProps {
  saveShortcut: string;
  discardShortcut: string;
  // It is pressed: with something not valid, its place shows.
  onTry?: (() => void) | undefined;
}

const nothingToDiscard = "No hay cambios para descartar.";

interface SaveProps extends Pick<SaveBarProps, "saveShortcut" | "onTry"> {
  isPhone: boolean;
}

const Save = ({ saveShortcut, isPhone, onTry }: SaveProps): JSX.Element => {
  const admin = useAdmin();
  const look: Pick<ButtonProps, "variant" | "size" | "class" | "data-shortcut"> = {
    ...{ variant: "primary" as const, "data-shortcut": saveShortcut },
    ...(isPhone ? { size: "lg" as const, class: styles.grow } : {}),
  };
  const label = isPhone ? "Guardar" : "Guardar cambios";
  if (!unsavedCount(admin))
    return (
      <Button {...look} offWhy="No hay cambios para guardar.">
        {label}
      </Button>
    );
  return (
    <div class={styles.save} onClickCapture={onTry}>
      <FormButton {...look} isBusy={admin.isSaving.value} onSave={() => void admin.save()}>
        {label}
      </FormButton>
    </div>
  );
};

const PhoneBar = ({ saveShortcut, onTry }: SaveBarProps): JSX.Element => {
  const admin = useAdmin();
  const hasChanges = unsavedCount(admin) > 0;
  return (
    <ActionBar>
      <div class={styles.phone}>
        <DiscardButton
          variant="plain"
          size="lg"
          isIcon
          icon="rotate-ccw"
          label="Descartar los cambios"
          class={styles.apart}
          offWhy={hasChanges ? null : nothingToDiscard}
          hasChanges={hasChanges}
          onDiscard={admin.discard}
        />
        <Save saveShortcut={saveShortcut} onTry={onTry} isPhone />
      </div>
    </ActionBar>
  );
};

const DesktopBar = ({ saveShortcut, discardShortcut, onTry }: SaveBarProps): JSX.Element => {
  const admin = useAdmin();
  const count = unsavedCount(admin);
  return (
    <div class={styles.foot}>
      <span class={`${text.quiet} ${styles.count}`}>
        {count
          ? countText(count, "cambio sin guardar", { many: "cambios sin guardar" })
          : admin.idleNote.value}
      </span>
      <DiscardButton
        variant="plain"
        offWhy={count ? null : nothingToDiscard}
        data-shortcut={discardShortcut}
        hasChanges={count > 0}
        onDiscard={admin.discard}
      >
        Descartar
      </DiscardButton>
      <Save saveShortcut={saveShortcut} onTry={onTry} isPhone={false} />
    </div>
  );
};

export const SaveBar = (props: SaveBarProps): JSX.Element =>
  useViewport().isPhone.value ? <PhoneBar {...props} /> : <DesktopBar {...props} />;
