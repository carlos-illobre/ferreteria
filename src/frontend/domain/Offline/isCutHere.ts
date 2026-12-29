// RF-SC-01 (CU-25): this device goes on without internet, so what needs it is off and says so. With the function off, everything
// is as always (RF-SC-03). Read in a render, it redraws.
import { offlineSwitch } from "./offlineSwitch";
import { serverContact } from "./serverContact";

export const isCutHere = (): boolean => serverContact.isCut.value && offlineSwitch.isOn();
