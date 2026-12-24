// RF-GE-02 RF-GE-05 (S3 PAN-1): the notices of saves that failed go, with their «Reintentar», when the host says what
// they would send is no longer the person's (they left, another account came in, a new version). The list changes only
// when one was there, so an effect that reads it can call this.
import { toastList } from "./toastList";

export const dropFailures = (): void => {
  const toasts = toastList.value;
  if (toasts.some(({ failure }) => failure)) toastList.value = toasts.filter(({ failure }) => !failure);
};
