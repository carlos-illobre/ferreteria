// Tests only (ADR-0046): Cliente's store on the mocks, and what its tests do with the notices.
import type { HttpErrorKind } from "@lib/http/HttpError";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import type { AccountStore } from "./AccountContext";
import { accountActions } from "./accountActions";
import { getCustomerData } from "./api";
import { createAccount } from "./createAccount";

// Los Álamos has the fullest account; the corner neighbour is blocked; the Gómez owe nothing.
export const loaded = async (id = "la"): Promise<AccountStore> => {
  const store = createAccount(
    (await getCustomerData(id)) as NonNullable<Awaited<ReturnType<typeof getCustomerData>>>,
  );
  return { ...store, ...accountActions(store) };
};

// «error al guardar», «sesión vencida», «sin conexión».
export const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

// «Reintentar» of the notice on screen.
export const retried = async (): Promise<void> => {
  await lastToast()?.failure?.onRetry();
};

// The keys a request was sent with, each once.
export const keysOf = (calls: unknown[][]): Set<unknown> => new Set(calls.map((call) => call.at(-1)));
