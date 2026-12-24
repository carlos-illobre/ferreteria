// RF-US-29 on the computer: what the gate says of the way back from Google. A change waiting comes back ready to save;
// a preparation (http.prepare, ADR-0049 §3.1: before a key is typed) has nothing waiting, so it only comes back to go
// on.
export const googleConfirmText = (isOnlyPreparing: boolean): string =>
  `Entrá otra vez con tu cuenta de Google: volvés a esta pantalla ${isOnlyPreparing ? "para seguir" : "con el cambio listo"}.`;
