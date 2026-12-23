// RF-CF-16 ADR-0049 §4: the public settings of Administración (the Privacidad email, the readers' requests project).
// Until T2 keeps them in the database, the server sends none and the screen shows no «Datos públicos».
export interface PublicData {
  contactEmail: string;
  issuesRepo: string;
}

export const getPublicData = async (): Promise<PublicData | null> => null;
