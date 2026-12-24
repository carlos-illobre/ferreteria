// S6 SRV-2 RF-PN-13: there are as many diagrams as allowed (securityLimits.diagramsMax): said on creating one and on
// saving a copy.
import { securityLimits } from "@shared/security/securityLimits";

export const tooManyText = `Ya hay ${securityLimits.diagramsMax} diagramas, el máximo. Borrá los que no uses para hacer otro.`;
