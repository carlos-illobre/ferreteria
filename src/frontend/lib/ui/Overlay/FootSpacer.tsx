// Pushes what follows it to the end of a dialog's foot; nothing in a phone sheet. Replaces the `.spacer`
// of StockPlaceDialog, CustomerForm, ProductDetail, BarcodeScanner, ProductPhoto, WriteOff and the
// features' SalesDialog, PaperDialog, InvoiceDetail, BoardLayers, AddCostDialog and SellDialog modules.
import type { JSX } from "preact";
import styles from "./FootSpacer.module.css";

export const FootSpacer = (): JSX.Element => <span class={styles.spacer} />;
