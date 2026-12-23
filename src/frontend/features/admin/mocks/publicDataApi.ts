// The mock backend of «Datos públicos» (ADR-0046, ADR-0049 §4): invented values; /admin?public=empty, none loaded.
import type { PublicData } from "../publicDataApi";

export const getPublicData = async (): Promise<PublicData | null> =>
  new URLSearchParams(globalThis.location?.search).get("public") === "empty"
    ? { contactEmail: "", issuesRepo: "" }
    : { contactEmail: "usuario1@ejemplo.com", issuesRepo: "usuario-de-prueba/pedidos" };
