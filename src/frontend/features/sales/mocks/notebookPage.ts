import type { PaymentMethodId } from "@shared/sell/types";

export interface NotebookLine {
  // How it was written on the page; «?» marks what could not be read.
  written: string;
  product: string;
  quantity: string;
  // null: the price could not be read.
  price: number | null;
  paymentMethod: PaymentMethodId;
  customerId: string | null;
}

export interface NotebookPage {
  head: string;
  lines: NotebookLine[];
}

// The notebook page of the mockup (sales.html NB): three paper sales of 10/12, one price unreadable.
export const notebookPage: NotebookPage = {
  head: "10/12   (sin internet)",
  lines: [
    {
      written: 'Pinceleta 2" Atlas ......... 2 x 3500 · efect.',
      ...{
        product: 'Pinceleta 2" Atlas',
        quantity: "2",
        price: 3500,
        paymentMethod: "cash",
        customerId: null,
      },
    },
    {
      written: "Cable 2,5 celeste .... 10 m x 3200 · cta. Los Álamos",
      ...{ product: "Cable unipolar 2,5 mm² celeste", quantity: "10", price: 3200 },
      ...{ paymentMethod: "account", customerId: "la" },
    },
    {
      written: "Lija agua 120 ......... 4 x 1?00 · efect.",
      ...{
        product: "Lija al agua N° 120",
        quantity: "4",
        price: null,
        paymentMethod: "cash",
        customerId: null,
      },
    },
  ],
};
