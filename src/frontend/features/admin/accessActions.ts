import { showToast } from "@lib/ui/index";
import type { Admin } from "./createAdmin";

export interface AccessActions {
  removeCategory: (name: string) => void;
  addCategory: (name: string) => void;
  removeUser: (email: string) => void;
  // RF-US-01: a Google account may sign in; false when what was typed is not an address.
  addUser: (email: string) => boolean;
}

const putBack = <T>(list: T[], item: T, index: number): T[] => [
  ...list.slice(0, index),
  item,
  ...list.slice(index),
];

export const accessActions = (store: Admin): AccessActions => ({
  removeCategory: (name) => {
    const index = store.categories.value.indexOf(name);
    store.categories.value = store.categories.value.filter((category) => category !== name);
    showToast({
      text: `Se sacó «${name}»`,
      onUndo: () => (store.categories.value = putBack(store.categories.value, name, index)),
    });
  },
  addCategory: (name) => {
    if (!store.categories.value.includes(name)) store.categories.value = [...store.categories.value, name];
  },
  removeUser: (email) => {
    const index = store.users.value.findIndex((user) => user.email === email);
    const user = store.users.value[index];
    if (!user) return;
    store.users.value = store.users.value.filter((other) => other !== user);
    showToast({
      text: `Se quitó a ${email}`,
      onUndo: () => (store.users.value = putBack(store.users.value, user, index)),
    });
  },
  addUser: (email) => {
    if (email.indexOf("@") < 1) {
      showToast({ text: "Escribí un correo completo", icon: "circle-alert" });
      return false;
    }
    const user = { email, lastSeen: "Nunca entró" };
    store.users.value = [...store.users.value, user];
    showToast({
      text: `Se autorizó a ${email}`,
      isOk: true,
      onUndo: () => (store.users.value = store.users.value.filter((other) => other !== user)),
    });
    return true;
  },
});
