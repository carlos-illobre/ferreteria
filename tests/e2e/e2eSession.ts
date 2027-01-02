// The end-to-end tests' fixed world (ADR-0046), shared by the config, the server and the tests: the clock both
// the server and the browser read, and the sessions the server keeps and the browser carries as its cookie.
// Invented values: the database is a new one on every run.

// Wednesday 16 Dec 2026, 12:00 in Argentina.
export const e2eNow = "2026-12-16T15:00:00.000Z";
// The session of the first invented user (db/seed/common.ts), on the computer.
export const e2eToken = "e2e-made-up-session-token";
// The same user's phone, just signed in with Google (unlocked for the day, no fingerprint yet).
export const e2ePhoneToken = "e2e-made-up-phone-token";
// The second invented user's phone, just signed in with Google: it never registers a fingerprint before the test
// that needs a phone without one (the first user's phone gets one in several tests).
export const e2eBarePhoneToken = "e2e-made-up-bare-phone-token";
// RF-US-31: the third invented user's computer and phone, open while their account is taken away (no other test
// uses that user); and a session of the first user that already expired.
export const e2eRemovedToken = "e2e-made-up-removed-computer-token";
export const e2eRemovedPhoneToken = "e2e-made-up-removed-phone-token";
export const e2eExpiredToken = "e2e-made-up-expired-token";
// RF-US-23: the computer of an account authorized without roles, made by the server for its test only.
export const e2eNoRolesToken = "e2e-made-up-no-roles-token";
export const e2eNoRolesEmail = "usuario6@ejemplo.com";
// RF-PN-12: the computers of two invented accounts of Procesos only, made by the server for its tests: one may only
// look at the diagrams («Ver procesos»), the other also change them, but not delete them.
export const e2eProcessesViewToken = "e2e-made-up-processes-view-token";
export const e2eProcessesEditToken = "e2e-made-up-processes-edit-token";
// RF-RS-45: the computer of an invented account that loads people and fills in what the salaries need.
export const e2ePayrollToken = "e2e-made-up-payroll-token";
// The accountant: only «Revisar sueldos» (RF-RS-24).
export const e2eAccountantToken = "e2e-made-up-accountant-token";
// Who issues them, confirmed a moment ago (RF-RS-45, RF-RS-46).
export const e2eIssuerToken = "e2e-made-up-issuer-token";
// CU-09 RF-VE-15: a seller who chooses whether to confirm before charging (confirmCharge.spec.ts only), and their phone.
export const e2eCarefulToken = "e2e-careful-token";
export const e2eCarefulPhoneToken = "e2e-careful-phone-token";
// RF-VE-19 RF-VE-20 RF-RE-06: two people who sell on the same day (whoSold.spec.ts only), and the phone of the first.
export const e2eAnaToken = "e2e-made-up-ana-token";
export const e2eAnaPhoneToken = "e2e-made-up-ana-phone-token";
export const e2eBetoToken = "e2e-made-up-beto-token";
// RF-CF-28: somebody who only looks at the numbers, with the role Gerente of the installation (largeText.spec.ts only), and their phone.
export const e2eManagerToken = "e2e-manager-token";
export const e2eManagerPhoneToken = "e2e-manager-phone-token";
// RF-US-29 RF-US-32: the computer of an invented owner with only the two system roles (SuperAdministrador and
// Administrador), never confirmed: as right after the install. Only its test uses it.
export const e2eOwnerOnlyToken = "e2e-made-up-owner-only-token";
export const e2eOwnerOnlyEmail = "usuario10@ejemplo.com";
// RF-US-29: the first user's computer and phone, which confirmed who acts a moment ago: for the screens whose test is
// not about confirming.
export const e2eConfirmedToken = "e2e-made-up-confirmed-token";
export const e2eConfirmedPhoneToken = "e2e-made-up-confirmed-phone-token";
// RF-US-29, RF-US-33: an account of its own with both fixed roles that never used a phone, as the only one of a new
// installation: its computer, its phone just signed in with Google, and another phone's session of it from more than
// 10 minutes ago, as somebody who copied its cookie would have. For confirmOnComputer.spec.ts only.
export const e2eOwnerEmail = "responsable@ejemplo.com";
export const e2eOwnerToken = "e2e-made-up-owner-token";
export const e2eOwnerPhoneToken = "e2e-made-up-owner-phone-token";
export const e2eOwnerOldPhoneToken = "e2e-made-up-owner-old-phone-token";
// RF-US-01 RF-US-02: the phone of an account that is authorized until its own test takes its access away
// (computerLink.spec.ts only).
export const e2eLeavingEmail = "usuario11@ejemplo.com";
export const e2eLeavingPhoneToken = "e2e-made-up-leaving-phone-token";
// S11 NEW-4: four computers of the first user that really sign out, one for each test of leaveSlowly.spec.ts only.
export const e2eSlowLeaverToken = "e2e-made-up-slow-leaver-token";
export const e2eOfflineLeaverToken = "e2e-made-up-offline-leaver-token";
export const e2eUnknownLeaverToken = "e2e-made-up-unknown-leaver-token";
export const e2eBackToken = "e2e-made-up-back-token";
// S11 NEW-7: two more, for leaveWithSale.spec.ts only.
export const e2eSaleLeaverToken = "e2e-made-up-sale-leaver-token";
export const e2eUnsentLeaverToken = "e2e-made-up-unsent-leaver-token";
export const e2eLoserToken = "e2e-made-up-loser-token";
// CU-25: a computer that goes on without internet and signs out, for offlineOpen.spec.ts only.
export const e2eOfflineSellerToken = "e2e-made-up-offline-seller-token";
// CU-25 RF-SC-23: another one, for offlineDay.spec.ts only.
export const e2eCutLeaverToken = "e2e-made-up-cut-leaver-token";
// RF-US-14: the public demo's address, as deploy.yml sets it for the image's build (invented).
export const e2eDemoUrl = "https://demo.ejemplo.com/";
export const e2ePort = Number(process.env["E2E_PORT"] ?? 4330);
// RF-CF-21: the server of preproduction's tests, next to it.
export const e2ePreproductionPort = e2ePort + 1;
// RF-CF-33: the server that recovers a copy, which starts again (recoverServer.mjs).
export const e2eRecoverPort = e2ePort + 4;
// Where a test tells the invented AI of that installation to go on writing (aiPace.ts).
export const e2eAiPacePort = e2ePort + 3;
// RF-RS-68: the token of the first receipt sent by mail (server.mjs).
export const e2eReceiptToken = "0123456789abcdef0123456789abcdef01234567";
