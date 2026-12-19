// ADR-0047 §3: what the mock server sends of Administración. In development ?estado=solo-superadmin leaves the
// parameters out, as for an account with only the SuperAdministrador's permissions (app/frame/devStates.ts).
export const adminMockParts = { hasParams: true };
