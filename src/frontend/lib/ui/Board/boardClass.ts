import styles from "./Board.module.css";

// A class of Board.module.css for the parts handled outside Preact (lifted, flying and gap elements);
// never empty, so classList does not throw.
export const boardClass = (name: string): string => styles[name] ?? name;
