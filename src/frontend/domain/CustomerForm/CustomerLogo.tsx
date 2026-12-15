// CU-14 RF-CC-01
import type { JSX } from "preact";
import { Button, Icon, useFilePick, useFlash } from "@lib/ui/index";
import text from "@lib/theme/text.module.css";
import styles from "./CustomerForm.module.css";

export interface CustomerLogoProps {
  logoUrl: string | null;
  onChange: (logoUrl: string | null) => void;
}

// The image chosen, read as a data URL (mock: the backend will store the file).
const readImage = (file: File, onRead: (url: string) => void): void => {
  const reader = new FileReader();
  reader.onload = () => onRead(String(reader.result));
  reader.readAsDataURL(file);
};

interface LogoBoxProps extends CustomerLogoProps {
  onPick: () => void;
}

// The square with the logo (or an invitation to upload one) and the cross that takes it out.
const LogoBox = ({ logoUrl, onChange, onPick }: LogoBoxProps): JSX.Element => {
  const flash = useFlash<HTMLButtonElement>(logoUrl ?? "", "center");
  return (
    <>
      <button
        ref={flash}
        type="button"
        class={`${styles.logo} ${logoUrl ? styles.hasImage : ""}`}
        aria-label="Subir el logo"
        onClick={onPick}
      >
        {logoUrl ? <img src={logoUrl} alt="Logo del cliente" /> : <Icon name="image-plus" />}
      </button>
      {logoUrl && (
        <button
          type="button"
          class={styles.logoOff}
          aria-label="Sacar el logo"
          data-tip="Sacar el logo"
          onClick={() => onChange(null)}
        >
          <Icon name="x" size="s" />
        </button>
      )}
    </>
  );
};

// The optional logo: only to recognise the customer in the lists (docs/ux/maqueta/fb.js
// FB.clientForm). A new one pops in place (T10: added to the mockup's motion).
export const CustomerLogo = (props: CustomerLogoProps): JSX.Element => {
  const { open, input } = useFilePick({
    accept: "image/*",
    onFile: (file) => readImage(file, props.onChange),
  });
  return (
    <div class={styles.logoRow}>
      <span class={styles.logoWrap}>
        <LogoBox {...props} onPick={open} />
        {input}
      </span>
      <span class={text.grow}>
        <Button variant="plain" size="sm" icon="upload" class={styles.upload} onClick={open}>
          {props.logoUrl ? "Cambiar la imagen" : "Subir una imagen"}
        </Button>
        <br />
        <span class={text.quieter}>Solo para reconocerlo en las listas</span>
      </span>
    </div>
  );
};
