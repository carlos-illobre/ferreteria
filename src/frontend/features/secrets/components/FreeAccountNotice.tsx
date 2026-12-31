// ADR-0034 §7 RNF-22: what a free account of the provider means for the photos, said when choosing it and as long as it is
// the one in use.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { AiProvider } from "@shared/reading/aiProviders";

export const FreeAccountNotice = ({
  provider: { name, free },
}: {
  provider: AiProvider;
}): JSX.Element | null =>
  free && (
    <Notice tone="urgent" icon="triangle-alert" isInline>
      Con la cuenta gratis, {name} recibe las fotos y {free.does}. Pueden tener nombres y CUIT de clientes y
      proveedores, y {name} {free.asks}. Con una cuenta paga no las usa para eso.
    </Notice>
  );
