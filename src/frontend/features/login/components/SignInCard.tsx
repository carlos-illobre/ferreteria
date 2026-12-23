// CU-01 RF-US-13 RF-US-14
// «Entrá con tu celular»: the computer's code, its two steps and its countdown; Google as the alternative.
import type { JSX } from "preact";
import logo from "@domain/Brand/logo.svg";
import logoDark from "@domain/Brand/logo-oscuro.svg";
import { GoogleButton } from "./GoogleButton";
import { QrCode } from "./QrCode";
import { SignInNotice } from "./SignInNotice";
import { showToast } from "@modules/ui-kit/client/ui/index";
import { useEnterApp } from "../useEnterApp";
import { useComputerCode } from "./useComputerCode";
import { useDesktopSignIn } from "./useDesktopSignIn";
import { PublicDemoLink } from "./PublicDemoLink";
import styles from "./SignInCard.module.css";

const RING = 97.39;

const Countdown = ({ left, share }: { left: number; share: number }): JSX.Element => (
  <div class={styles.renew}>
    <svg class={styles.ring} viewBox="0 0 36 36" aria-hidden="true">
      <circle class={styles.ringBack} cx="18" cy="18" r="15.5" />
      <circle
        class={`${styles.ringFront} ${share === 1 ? styles.isFull : ""}`}
        cx="18"
        cy="18"
        r="15.5"
        style={{ strokeDashoffset: (RING * (1 - share)).toFixed(2) }}
      />
    </svg>
    <span>
      El código cambia en{" "}
      <b class={styles.left}>{`${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`}</b>
      <br />y sirve una sola vez.
    </span>
  </div>
);

const Foot = (): JSX.Element => (
  <div class={styles.foot}>
    <span class={styles.lock}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <rect x="5" y="10.5" width="14" height="10" rx="2" />
        <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
      </svg>
      Solo cuentas autorizadas
    </span>
    <span class={styles.rule} />
    <img class={styles.onLight} src={logo} alt="Ferrebress" />
    <img class={styles.onDark} src={logoDark} alt="" />
    <span class={styles.rule} />
    <span class={styles.links}>
      <PublicDemoLink class={styles.privacy} />
      {/* RF-US-13: public, without a session. */}
      <a class={styles.privacy} href={`${import.meta.env.BASE_URL}privacidad`}>
        Privacidad
      </a>
    </span>
  </div>
);

export const SignInCard = (): JSX.Element => {
  const signIn = useDesktopSignIn();
  const enter = useEnterApp();
  // RF-US-02: the phone read the code and its owner put the fingerprint.
  const qr = useComputerCode(() => {
    showToast({ text: "Listo: entraste con la huella del celular", isOk: true, icon: "fingerprint" });
    enter(700);
  });
  return (
    <div class={styles.card}>
      <h2 class={styles.title}>Entrá con tu celular</h2>
      <p class={styles.sub}>Con tu huella, sin contraseñas.</p>
      <QrCode
        modules={qr.modules}
        isRenewing={qr.isRenewing}
        isRead={qr.isRead}
        onRead={qr.onSimulatedRead}
      />
      <div class={styles.steps}>
        <div>
          <i>1</i>
          <span>En el celular, abrí Ferrebress, tocá «Escanear código QR» y apuntá a este código.</span>
        </div>
        <div>
          <i>2</i>
          <span>Poné la huella en el celular. Esta pantalla entra sola.</span>
        </div>
      </div>
      <Countdown left={qr.left} share={qr.share} />
      <div class={styles.or}>o</div>
      <GoogleButton look="blue" isBusy={signIn.isGoogleBusy} onClick={signIn.google} />
      <SignInNotice denials={signIn.denials} />
      <Foot />
    </div>
  );
};
