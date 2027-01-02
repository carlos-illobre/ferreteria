// The API contract number (ADR-0041 §3): the server accepts this one and the previous one; a change that
// breaks the contract raises it, by two when the previous one cannot go on working (3: the photo asked to the phone, RF-GE-19; 5: what a product is sold by,
// RF-VE-18: an older page would say in units what is in kilos).
export const apiVersion = 5;
