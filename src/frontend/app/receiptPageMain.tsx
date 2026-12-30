// CU-26 ADR-0063: the start of the page an employee opens their receipt with (recibo.html). It is not the app: no session, no menu, no service worker, no error reports, and nothing kept.
import "@modules/ui-kit/client/theme/theme";
import { render } from "preact";
import { ReceiptPageScreen } from "@features/receipt-page/ReceiptPageScreen";
import { pageAddress } from "@features/receipt-page/pageAddress";

const root = document.getElementById("app");
if (root) {
  root.replaceChildren();
  render(<ReceiptPageScreen asked={pageAddress.take()} />, root);
}
