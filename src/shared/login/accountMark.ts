// RNF-29 (S6 UI-2): a mark of an account's email, only to tell two accounts apart (FNV-1a); what the device keeps
// and what a page sends (accountHeader) carry it, never the email itself.
export const accountMark = (email: string): string => {
  let hash = 0x811c9dc5;
  for (const char of email) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return (hash >>> 0).toString(36);
};
