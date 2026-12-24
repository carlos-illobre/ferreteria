// A class of Board.module.css for the parts handled outside Preact (lifted, flying and gap elements); every name
// asked for is in that stylesheet.
import styles from "./Board.module.css";

export const boardClass = (name: string): string => styles[name] as string;
