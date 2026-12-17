// CU-10
// The sample notebook page: three paper sales of 10/12, one price unreadable; its products are linked.
import type { NotebookPage } from "@shared/sales/types";

export const notebookPage: NotebookPage = {
  head: "10/12   (sin internet)",
  day: "2026-12-10",
  lines: [
    {
      written: 'Pinceleta 2" Atlas ......... 2 x 3500 · efect.',
      ...{
        productId: "pinceleta",
        product: 'Pinceleta 2" Atlas',
        quantity: "2",
        price: 3500,
        paymentMethod: "cash",
        customerId: null,
      },
    },
    {
      written: "Cable 2,5 celeste .... 10 m x 3200 · cta. Los Álamos",
      ...{ productId: "p7", product: "Cable unipolar 2,5 mm² celeste", quantity: "10", price: 3200 },
      ...{ paymentMethod: "account", customerId: "la" },
    },
    {
      written: "Lija agua 120 ......... 4 x 1?00 · efect.",
      ...{
        productId: "lija",
        product: "Lija al agua N° 120",
        quantity: "4",
        price: null,
        paymentMethod: "cash",
        customerId: null,
      },
    },
  ],
};
