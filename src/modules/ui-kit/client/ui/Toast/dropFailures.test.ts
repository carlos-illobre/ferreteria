// RF-GE-02 RF-GE-05 ADR-0049 §3.1 (S3 PAN-1): the host drops the notices of saves that failed when what they would
// send stops being the person's to send («Salir», another account, a new version): no «Reintentar» is left to press.
import { afterEach, describe, expect, it } from "vitest";
import { dropFailures } from "./dropFailures";
import { showFailure } from "./showFailure";
import { showToast } from "./showToast";
import { toastList } from "./toastList";

afterEach(() => {
  toastList.value = [];
});

describe("dropFailures", () => {
  it("S3 PAN-1: every notice with «Reintentar» goes; the others stay", () => {
    showToast({ text: "Se guardó el cambio" });
    showFailure({
      text: "No se pudo borrar la clave",
      retriedText: "Clave borrada.",
      onRetry: async () => true,
    });
    showFailure({
      text: "No se pudo mandar el reporte",
      retriedText: "Se mandó.",
      isClosable: true,
      onRetry: async () => true,
    });
    dropFailures();
    expect(toastList.value.map(({ text }) => text)).toEqual(["Se guardó el cambio"]);
  });

  it("S3 PAN-1: with no failure on screen, the list is left as it is", () => {
    showToast({ text: "Se guardó el cambio" });
    const before = toastList.value;
    dropFailures();
    expect(toastList.value).toBe(before);
  });
});
