// ADR-0034 §7 RNF-22: what a free account of the provider means for the photos, said when choosing it and as long as it is
// the one in use (https://aistudio.google.com/docs/terms, «Unpaid Services»).
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";

export const FreeAccountNotice = (): JSX.Element => (
  <Notice tone="urgent" icon="triangle-alert" isInline>
    Con la cuenta gratis, Google puede usar las fotos para mejorar sus productos, y puede haber personas que
    las vean. Las fotos pueden tener nombres y CUIT de clientes y proveedores, y Google pide no mandarle datos
    personales con esa cuenta. Con una cuenta paga no las usa para eso.
  </Notice>
);
