// The store of «Copias de seguridad» (CU-20, RF-CF-04, RF-US-29; ADR-0046 «Stores del frontend»): typing a setting,
// going back, discarding, saving, a copy now, disconnecting, and what fails or is not confirmed.
import { h } from "preact";
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import type { BackupSettingShown } from "@shared/backup/types";
import * as api from "./api";
import { backupActions } from "./backupActions";
import { BackupContext, type BackupStore } from "./BackupContext";
import { createBackup } from "./createBackup";
import { backupMockData } from "./mocks/backupMockData";
import { openInDrive } from "./openInDrive";
import { useBackup } from "./useBackup";

vi.mock("./mocks/api", { spy: true });
// As app/main.tsx sets it at start (ADR-0055 §2).
toastSettings.isCancelled = isCancelledRequest;

const loaded = (): BackupStore => {
  const backup = createBackup(backupMockData.default(), null);
  return { ...backup, ...backupActions(backup) };
};
const settingOf = (store: BackupStore, id: string): BackupSettingShown =>
  store.data.value.settings.find((one) => one.id === id) as BackupSettingShown;
const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  toastList.value = [];
});

describe("the settings", () => {
  it("RF-CF-04: «Volver a …» puts the initial value; «Descartar» the values in use", () => {
    const store = loaded();
    const everyHours = settingOf(store, "backupEveryHours");
    store.type(everyHours, "5");
    store.backToInitial(everyHours);
    expect(store.typed.value.backupEveryHours).toBe("2");
    store.type(everyHours, "5");
    store.discard();
    expect(store.changed.value).toEqual([]);
  });

  it("RF-CF-04 CU-20: «Guardar cambios» sends the changes in their unit and says «Listo: se guardó el cambio.»", async () => {
    const store = loaded();
    store.type(settingOf(store, "backupEveryHours"), "4");
    store.type(settingOf(store, "backupClosingCopy"), "0");
    await store.save();
    expect(api.saveBackupSettings).toHaveBeenCalledWith({
      values: { backupEveryHours: 4, backupClosingCopy: 0 },
    });
    expect(settingOf(store, "backupEveryHours").value).toBe(4);
    expect(store.changed.value).toEqual([]);
    expect(lastToast()).toMatchObject({ text: "Listo: se guardó el cambio.", isOk: true });
    expect(store.isSaving.value).toBe(false);
  });

  it.each(failures)(
    "RF-GE-02: a save that fails (%s) keeps what was typed and offers «Reintentar»",
    async (kind) => {
      vi.mocked(api.saveBackupSettings).mockRejectedValueOnce(httpFailure(kind));
      const store = loaded();
      store.type(settingOf(store, "backupKeepDaily"), "10");
      await store.save();
      expect(store.typed.value.backupKeepDaily).toBe("10");
      expect(lastToast()).toMatchObject({ text: "No se pudo guardar el cambio" });
    },
  );

  it("RF-US-29: not confirming who acts puts the settings back, without a notice", async () => {
    vi.mocked(api.saveBackupSettings).mockRejectedValueOnce(httpFailure("cancelled"));
    const store = loaded();
    store.type(settingOf(store, "backupKeepDaily"), "10");
    await store.save();
    expect(store.typed.value.backupKeepDaily).toBe("7");
    expect(lastToast()).toBeUndefined();
  });
});

describe("a copy now", () => {
  it("CU-20: it starts and the state shows it running", async () => {
    vi.mocked(api.saveCopyNow).mockResolvedValueOnce({ isAlreadyRunning: false });
    vi.mocked(api.getBackupData).mockResolvedValueOnce(backupMockData.running());
    const store = loaded();
    await store.copyNow();
    expect(store.data.value.lastCopy?.status).toBe("running");
    expect(lastToast()).toBeUndefined();
    expect(store.isStarting.value).toBe(false);
  });

  it("CU-20: with another one running, «Ya se está haciendo una copia.»", async () => {
    vi.mocked(api.saveCopyNow).mockResolvedValueOnce({ isAlreadyRunning: true });
    const store = loaded();
    await store.copyNow();
    expect(lastToast()).toMatchObject({ text: "Ya se está haciendo una copia." });
  });

  it.each(failures)("RF-GE-02: one that cannot start (%s) says so", async (kind) => {
    vi.mocked(api.saveCopyNow).mockRejectedValueOnce(httpFailure(kind));
    await loaded().copyNow();
    expect(lastToast()).toMatchObject({ text: "No se pudo empezar la copia" });
  });
});

describe("Google Drive", () => {
  it("ADR-0048 §3: «Conectar Google Drive» goes to Google", async () => {
    vi.mocked(api.getDriveConnect).mockResolvedValueOnce(undefined as never);
    await loaded().connect();
    expect(api.getDriveConnect).toHaveBeenCalled();
  });

  it("CU-20: «Desconectar», once asked, leaves it disconnected and says «Google Drive desconectado.»", async () => {
    vi.mocked(api.deleteDrive).mockResolvedValueOnce(backupMockData.disconnected());
    const store = loaded();
    store.asking.value = 1;
    await store.disconnect();
    expect(store.data.value.connection).toBe("disconnected");
    expect(store.asking.value).toBeNull();
    expect(lastToast()).toMatchObject({ text: "Google Drive desconectado.", isOk: true });
  });

  it.each(failures)("RF-GE-02: a disconnection that fails (%s) keeps it connected", async (kind) => {
    vi.mocked(api.deleteDrive).mockRejectedValueOnce(httpFailure(kind));
    const store = loaded();
    store.asking.value = 2;
    await store.disconnect();
    expect(store.data.value.connection).toBe("connected");
    expect(api.deleteDrive).toHaveBeenCalledWith(2, expect.any(String));
    expect(lastToast()).toMatchObject({ text: "No se pudo desconectar Google Drive 2" });
  });

  it("ADR-0048 §3.4 §11.6: a folder or a copy opens in Drive, in another tab", () => {
    const open = vi.fn();
    vi.stubGlobal("window", { open });
    openInDrive("https://drive.google.com/drive/folders/carpeta-de-prueba");
    expect(open).toHaveBeenCalledWith(
      "https://drive.google.com/drive/folders/carpeta-de-prueba",
      "_blank",
      "noopener",
    );
  });
});

it("CU-20: every piece reads the same store", () => {
  const store = loaded();
  expect(runHook(useBackup, (inner) => h(BackupContext.Provider, { value: store }, inner))).toBe(store);
});
