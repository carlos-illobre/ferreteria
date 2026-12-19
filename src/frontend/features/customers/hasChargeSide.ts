// CU-14 RF-CC-03 RF-US-22: whether a customer's account shows its charging column (the computer) or its «Cobrar»
// bar (the phone): charging asks for «Cobrar cuentas»; without it the account takes the whole width.
import { canDo } from "@domain/Access/canDo";

export const hasChargeSide = (): boolean => canDo("customers.charge");
