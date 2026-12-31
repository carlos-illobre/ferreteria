// The invented customers with their accounts, kept while the app is open: Clientes, Cliente and the one added from Vender
// see each other's changes.
import { keptMock } from "@lib/dev/keptMock";
import { customerAccounts } from "./customerAccounts";

export const customerStore = keptMock(() => [...customerAccounts]);
