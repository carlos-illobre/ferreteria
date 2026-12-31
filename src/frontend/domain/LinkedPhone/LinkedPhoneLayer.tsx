// CU-06 «Escaneo desde el celular» RF-US-06 RF-IN-11 ADR-0030 §2 §3
import type { JSX } from "preact";
import { useEffect } from "preact/hooks";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { ProductPhotoForComputer } from "./ProductPhotoForComputer";
import { ScanForComputer } from "./ScanForComputer";
import { watchLinkedPhone } from "./useLinkedPhone";

// What the frame keeps for the linked phone from the start: whether it is connected and, on the phone, the camera
// the computer asks for.
export const LinkedPhoneLayer = (): JSX.Element | null => {
  useEffect(watchLinkedPhone, []);
  if (!useViewport().isPhone.value) return null;
  return (
    <>
      <ScanForComputer />
      <ProductPhotoForComputer />
    </>
  );
};
