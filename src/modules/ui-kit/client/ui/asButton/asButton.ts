// What makes a button of an element that cannot be one (it holds other controls, or it is a step of a list): Tab
// reaches it, and Enter and the space press it, once however long they are held (RF-TE-02, RF-TE-13).
export interface AsButton {
  role: "button";
  tabIndex: 0;
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent) => void;
}

const isPress = ({ key }: KeyboardEvent): boolean => key === "Enter" || key === " ";

export const asButton = (onClick: () => void): AsButton => ({
  role: "button",
  tabIndex: 0,
  onClick,
  onKeyDown: (event) => {
    // A key pressed on a control inside it is that control's.
    if (!isPress(event) || event.target !== event.currentTarget) return;
    event.preventDefault();
    if (!event.repeat) onClick();
  },
});
