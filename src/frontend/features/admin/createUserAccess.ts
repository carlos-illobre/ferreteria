// CU-19 RF-US-38 RF-US-24: the person whose permissions are being looked at in Usuarios, what they can do as the server said it
// last, and what is being looked for in it. The filter stays from one person to the next, to compare them.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import { canDo } from "@domain/Access/canDo";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import type { AuthorizedUser } from "@shared/admin/types";
import type { UserAccess } from "@shared/userAccess/types";
import type { AccessFilter } from "./accessSections";
import { getUserAccess } from "./api";
import type { Admin } from "./createAdmin";
import { keptPerson } from "./keptPerson";

export interface UserAccessView {
  // Nobody, or somebody no longer listed: null.
  opened: ReadonlySignal<AuthorizedUser | null>;
  // On its way: undefined. They may not sign in now: null.
  access: Signal<UserAccess | null | undefined>;
  filter: Signal<AccessFilter>;
  query: Signal<string>;
  open: (email: string) => void;
  close: () => void;
  // Asks for it again; what is on screen stays until the answer. True once it arrived.
  refresh: () => Promise<boolean>;
}

const isRefusal = (error: unknown, code: string): boolean =>
  error instanceof HttpError && error.code === code;

const read = async (email: string): Promise<UserAccess | null> => {
  try {
    return await getUserAccess(email);
  } catch (error) {
    if (isRefusal(error, "user_not_found")) return null;
    throw error;
  }
};

type Asked = Pick<UserAccessView, "access"> & { email: Signal<string | null> };

// Only the answer to what was asked last counts: whoever is chosen meanwhile, or nobody, drops it.
const asking = (
  { email, access }: Asked,
  onAnswer: (email: string, answer: UserAccess | null) => void,
): Pick<UserAccessView, "refresh"> & { choose: (email: string | null) => void } => {
  let asked = 0;
  const choose = (next: string | null): void => {
    asked += 1;
    access.value = undefined;
    email.value = next;
  };
  // RF-US-24: whoever may no longer look keeps nothing on screen. Any other failure only shows with nothing to show yet.
  const fail = (error: unknown): void => {
    if (isRefusal(error, "no_permission")) choose(null);
    else if (access.value === undefined) loadFailure.value = { error, retry: refresh };
  };
  const refresh = async (): Promise<boolean> => {
    const of = email.value;
    if (of === null) return true;
    const turn = (asked += 1);
    try {
      const answer = await read(of);
      if (turn === asked) onAnswer(of, answer);
      return true;
    } catch (error) {
      if (turn === asked) fail(error);
      return false;
    }
  };
  return { choose, refresh };
};

export const createUserAccess = ({ users }: Pick<Admin, "users">): UserAccessView => {
  const kept = keptPerson.take();
  const email = signal(canDo("users.access") ? kept : null);
  const access = signal<UserAccess | null | undefined>(undefined);
  // The list says the same roles as the person open beside it.
  const showAnswer = (of: string, answer: UserAccess | null): void => {
    access.value = answer;
    if (!answer) return;
    const roles = answer.roles.map(({ id }) => id);
    users.value = users.value.map((user) => (user.email === of ? { ...user, roles } : user));
  };
  const { choose, refresh } = asking({ email, access }, showAnswer);
  return {
    opened: computed(() => users.value.find((user) => user.email === email.value) ?? null),
    access,
    filter: signal<AccessFilter>("all"),
    query: signal(""),
    open: (next) => {
      if (next !== email.value) choose(next);
    },
    close: () => choose(null),
    refresh,
  };
};
