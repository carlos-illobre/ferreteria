import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import { useFlash } from "../useFlash/useFlash";
import styles from "./Thumb.module.css";

export interface ThumbProps {
  src: string | null;
  size?: "lg" | "md" | "sm";
  // With onClick it is a button (take a photo); its label and tip say what it does.
  label?: string;
  tip?: string;
  class?: string | undefined;
  // Gets the thumbnail, so what it opens can grow out of it.
  onClick?: (thumb: HTMLElement) => void;
}

const actionOf = ({ label, tip, onClick }: ThumbProps) =>
  onClick
    ? {
        role: "button" as const,
        tabIndex: 0,
        "aria-label": label,
        "data-tip": tip,
        onClick: (event: MouseEvent) => onClick(event.currentTarget as HTMLElement),
        class: styles.isAction,
      }
    : { class: "" };

// A photo in a rounded square; without one, a camera on a dashed square that invites to take it
// (docs/ux/maqueta/fb.js FB.thumb).
const Photo = ({ src }: { src: string }): JSX.Element => <img src={src} alt="" class={styles.photo} />;

export const Thumb = (props: ThumbProps): JSX.Element => {
  const { src, size = "md", class: className = "" } = props;
  const action = actionOf(props);
  // A new photo pops in place (T3: added to the mockup's motion).
  const flash = useFlash<HTMLSpanElement>(src, "center");
  // The photo also paints the background: the rounded edge blends with it, not with the grey.
  const look = src
    ? { class: styles.hasPhoto, style: { backgroundImage: `url("${src}")` }, content: <Photo src={src} /> }
    : {
        class: styles.noPhoto,
        style: undefined,
        content: <Icon name="camera" size={size === "lg" ? "m" : "s"} />,
      };
  return (
    <span
      ref={flash}
      // A ListItem tilts it on hover.
      data-thumb
      {...action}
      class={`${styles.thumb} ${styles[size]} ${look.class} ${action.class} ${className}`}
      style={look.style}
    >
      {look.content}
    </span>
  );
};
