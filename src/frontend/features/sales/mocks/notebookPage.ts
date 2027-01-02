// CU-10
// The sample notebook page: three paper sales of 10/12: a product like what was written, one picked last time (RF-VE-17) and one to
// pick among several alike (RF-VE-16), whose price is unreadable.
import type { NotebookOption, NotebookPage } from "@shared/sales/types";

const sandpaper = (id: string, name: string, price: number | null): NotebookOption => ({
  ...{ id, name, brand: "Raspex", supplier: "IXNOVA", price, isDiscontinued: false },
});

export const notebookPage: NotebookPage = {
  head: "10/12   (sin internet)",
  day: "2026-12-10",
  lines: [
    {
      written: 'Pinceleta 2" Atlas ......... 2 x 3500 · efect.',
      ...{ productId: "pinceleta", product: 'Pinceleta 2" Atlas cerda blanca', quantity: "2", price: 3500 },
      ...{ match: "likely", options: [], noted: 'Pinceleta 2" Atlas' },
      ...{ paymentMethod: "cash", customerId: null },
    },
    {
      written: "Cable 2,5 celeste .... 10 m x 3200 · cta. Los Álamos",
      ...{
        productId: "p7",
        product: "Cable unipolar 2,5 mm² celeste",
        quantity: "10",
        price: 3200,
        unit: "m",
      },
      ...{ match: "remembered", options: [], noted: "Cable 2,5 celeste" },
      ...{ paymentMethod: "account", customerId: "la" },
    },
    {
      written: "Lija 120 ......... 4 x 1?00 · efect.",
      ...{ productId: null, product: "Lija 120", quantity: "4", price: null, match: null },
      options: [
        sandpaper("lija", "Lija al agua N° 120", 1100),
        sandpaper("esmeril", "Tela esmeril N° 120", 1900),
        sandpaper("lija-madera", "Lija para madera grano 120", null),
      ],
      ...{ noted: "Lija 120", paymentMethod: "cash", customerId: null },
    },
  ],
};
