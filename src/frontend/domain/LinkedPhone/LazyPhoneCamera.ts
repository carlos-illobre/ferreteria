// CU-13 RF-IN-11 ADR-0006: the phone's camera for the computer, out of the first load.
import { windowsApart } from "../WindowsApart/windowsApart";

export const LazyPhoneCamera = windowsApart.of(
  () => import("./PhoneCamera"),
  (file) => file.PhoneCamera,
);
