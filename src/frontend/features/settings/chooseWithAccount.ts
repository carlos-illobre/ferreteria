// RF-GE-02: a choice the server keeps and says back with the account; without the server nothing changes, and it can be tried
// again.
import { showFailure } from "@modules/ui-kit/client/ui/Toast/showFailure";
import type { SignedInAccount } from "@shared/login/types";

export const chooseWithAccount = async (
  save: () => Promise<SignedInAccount>,
  follow: (account: SignedInAccount) => void,
): Promise<void> => {
  const isSaved = (): Promise<boolean> =>
    save().then(
      (account) => {
        follow(account);
        return true;
      },
      () => false,
    );
  if (await isSaved()) return;
  showFailure({
    text: "No se pudo guardar el cambio",
    retriedText: "Se guardó el cambio",
    isClosable: true,
    onRetry: isSaved,
  });
};
