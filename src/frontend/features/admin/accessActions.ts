// CU-01 RF-US-01 RF-US-11 RF-US-34, CU-02 RF-RE-03: who may sign in and the categories of fixed costs; each change shows at
// once, is saved and offers «Deshacer», which saves the way back too.
import { safeParse } from "valibot";
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { userEmailSchema } from "@shared/admin/schemas";
import { insertAt } from "@shared/arrays/insertAt";
import { wholeAddress } from "@shared/mail/wholeAddress";
import { addCategory, addUser, removeCategory, removeUser } from "./api";
import type { Admin } from "./createAdmin";

export interface AccessActions {
  removeCategory: (name: string) => void;
  addCategory: (name: string) => void;
  removeUser: (email: string) => void;
  // RF-US-01 RF-US-34: a Google account may sign in, typed whole or without its «@gmail.com»; false when it is not
  // an address.
  addUser: (email: string) => boolean;
}

const categoryTexts = {
  text: "No se pudieron guardar las categorías",
  retriedText: "Se guardaron las categorías",
};
const userTexts = {
  text: "No se pudo guardar quién puede entrar",
  retriedText: "Se guardó quién puede entrar",
};

const putCategory = (store: Admin, name: string, index: number): void => {
  store.categories.value = insertAt(store.categories.value, index, name);
  void saveOrRetry((key) => addCategory(name, index, key), categoryTexts);
};

const takeCategory = (store: Admin, name: string): void => {
  const index = store.categories.value.indexOf(name);
  store.categories.value = store.categories.value.filter((category) => category !== name);
  void saveOrRetry((key) => removeCategory(name, key), categoryTexts);
  showToast({ text: `Se sacó «${name}»`, onUndo: () => putCategory(store, name, index) });
};

// The account is saved, and the server says the id of each one to whoever may look at what they can do (RF-US-38).
const saveUser = async (store: Admin, email: string, key: string): Promise<void> => {
  const saved = (await addUser(email, key)).find((one) => one.email === email);
  if (saved?.id === undefined) return;
  const { id } = saved;
  store.users.value = store.users.value.map((user) => (user.email === email ? { ...user, id } : user));
};

const takeUser = (store: Admin, email: string): void => {
  const index = store.users.value.findIndex((user) => user.email === email);
  const user = store.users.value[index];
  if (!user || user.isYou) return;
  const putBack = (): void => {
    store.users.value = insertAt(store.users.value, index, user);
  };
  store.users.value = store.users.value.filter((other) => other !== user);
  const hide = showToast({
    text: `Se quitó a ${email}`,
    onUndo: () => {
      putBack();
      void saveOrRetry((key) => saveUser(store, email, key), userTexts);
    },
  });
  // RF-US-29: removing an account with a fixed role asks to confirm who acts; not confirmed, it never happened.
  void saveOrRetry((key) => removeUser(email, key), {
    ...userTexts,
    revert: () => {
      hide();
      putBack();
    },
  });
};

const putUser = (store: Admin, typed: string): boolean => {
  const parsed = safeParse(userEmailSchema, { email: wholeAddress(typed) });
  if (!parsed.success) {
    showToast({ text: "Escribí un correo completo", icon: "circle-alert" });
    return false;
  }
  const { email } = parsed.output;
  if (store.users.value.some((other) => other.email === email)) return true;
  store.users.value = [...store.users.value, { email, lastSeen: "Nunca entró" }];
  void saveOrRetry((key) => saveUser(store, email, key), userTexts);
  showToast({
    text: `Se autorizó a ${email}`,
    isOk: true,
    onUndo: () => {
      store.users.value = store.users.value.filter((other) => other.email !== email);
      void saveOrRetry((key) => removeUser(email, key), userTexts);
    },
  });
  return true;
};

export const accessActions = (store: Admin): AccessActions => ({
  removeCategory: (name) => takeCategory(store, name),
  addCategory: (name) => {
    if (!store.categories.value.includes(name)) putCategory(store, name, store.categories.value.length);
  },
  removeUser: (email) => takeUser(store, email),
  addUser: (email) => putUser(store, email),
});
