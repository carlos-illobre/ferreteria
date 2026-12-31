// RF-GE-19 ADR-0030 §2: the photo taken for an ask, kept while the ask is open: the computer asking again did not get it (its
// channel was closed as it went by), so it is sent again, never two at once.
export interface KeptShot {
  sendAgain: () => void;
  // The computer has it, or no longer wants it.
  end: () => void;
}

export const createKeptShot = (send: () => Promise<void>): KeptShot => {
  let isOver = false;
  let last = send();
  let isNext = false;
  return {
    sendAgain: () => {
      if (isNext) return;
      isNext = true;
      last = last.then(() => {
        isNext = false;
        return isOver ? undefined : send();
      });
    },
    end: () => void (isOver = true),
  };
};
