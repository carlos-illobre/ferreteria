// RF-US-06 RF-US-02 (ADR-0031 §4): the code of Ingreso, to connect a phone to a computer already in: reading it with the
// fingerprint signs the phone in. The computer stays as it is: it never trades the approved code, so whoever put the
// fingerprint, nobody is swapped on it. A phone still putting the fingerprint is not asked to scan yet.
import { useEffect, useState } from "preact/hooks";
import type { ConnectPhoneProps } from "@domain/LinkedPhone/phoneConnect";
import { saveComputerCode } from "@features/login/api";
import { useComputerCode, type ComputerCode } from "@features/login/components/useComputerCode";

export interface ConnectCode extends ComputerCode {
  isApproved: boolean;
}

export const useConnectPhone = ({ isLinked, onLinked }: ConnectPhoneProps): ConnectCode => {
  const [isApproved, setIsApproved] = useState(false);
  const code = useComputerCode({
    ask: () => {
      setIsApproved(false);
      return saveComputerCode();
    },
    approved: async () => setIsApproved(true),
  });
  const isReady = isLinked && (isApproved || !code.isRead);
  useEffect(() => {
    if (isReady) onLinked();
  }, [isReady]);
  return { ...code, isApproved };
};
