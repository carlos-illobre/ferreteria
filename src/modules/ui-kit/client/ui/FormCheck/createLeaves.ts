// RF-GE-14: when a box counts as left. With a finger or the mouse down it waits for the tap to end: the text that comes up would move
// what is being tapped, and the tap would be lost.
export interface Leaves {
  press: () => void;
  // The tap ended.
  release: () => void;
  leave: (id: string) => void;
}

export const createLeaves = (onLeft: (id: string) => void): Leaves => {
  let isPressed = false;
  let waiting: string | null = null;
  return {
    press: () => void (isPressed = true),
    release: () => {
      isPressed = false;
      if (waiting !== null) onLeft(waiting);
      waiting = null;
    },
    leave: (id) => {
      if (isPressed) waiting = id;
      else onLeft(id);
    },
  };
};
