// ADR-0046: each feature's api.ts (and the requests of domain/LinkedPhone, OrderAdd, ProductEdits and ProductRow) exports the
// same as its mocks/ twin, which mocks mode puts in its place: stores, previews and visual tests run on the mocks, the
// app on the backend. tsc fails on the line of a pair that differs. Nothing imports this file.
import type * as linkedPhoneApi from "@domain/LinkedPhone/linkedPhoneApi";
import type * as linkedPhoneMocks from "@domain/LinkedPhone/mocks/linkedPhoneApi";
import type * as orderAddApi from "@domain/OrderAdd/orderAddApi";
import type * as orderAddMocks from "@domain/OrderAdd/mocks/orderAddApi";
import type * as productEditsApi from "@domain/ProductEdits/productEditsApi";
import type * as productEditsMocks from "@domain/ProductEdits/mocks/productEditsApi";
import type * as productRowApi from "@domain/ProductRow/productRowApi";
import type * as productRowMocks from "@domain/ProductRow/mocks/productRowApi";
import type * as adminApi from "@features/admin/api";
import type * as adminMocks from "@features/admin/mocks/api";
import type * as anomaliesApi from "@features/anomalies/api";
import type * as anomaliesMocks from "@features/anomalies/mocks/api";
import type * as catalogApi from "@features/catalog/api";
import type * as catalogMocks from "@features/catalog/mocks/api";
import type * as countApi from "@features/count/api";
import type * as countMocks from "@features/count/mocks/api";
import type * as customersApi from "@features/customers/api";
import type * as customersMocks from "@features/customers/mocks/api";
import type * as expensesApi from "@features/expenses/api";
import type * as expensesMocks from "@features/expenses/mocks/api";
import type * as feedbackApi from "@features/feedback/api";
import type * as feedbackMocks from "@features/feedback/mocks/api";
import type * as invoicesApi from "@features/invoices/api";
import type * as invoicesMocks from "@features/invoices/mocks/api";
import type * as listsApi from "@features/lists/api";
import type * as listsMocks from "@features/lists/mocks/api";
import type * as loginApi from "@features/login/api";
import type * as loginMocks from "@features/login/mocks/api";
import type * as ordersApi from "@features/orders/api";
import type * as ordersMocks from "@features/orders/mocks/api";
import type * as privacyApi from "@features/privacy/api";
import type * as privacyMocks from "@features/privacy/mocks/api";
import type * as payslipsApi from "@features/payslips/api";
import type * as payslipsMocks from "@features/payslips/mocks/api";
import type * as receiptPageApi from "@features/receipt-page/api";
import type * as receiptPageMocks from "@features/receipt-page/mocks/api";
import type * as priceHistoryApi from "@features/price-history/api";
import type * as priceHistoryMocks from "@features/price-history/mocks/api";
import type * as productApi from "@features/product/api";
import type * as productMocks from "@features/product/mocks/api";
import type * as receiveApi from "@features/receive/api";
import type * as receiveMocks from "@features/receive/mocks/api";
import type * as reportsApi from "@features/reports/api";
import type * as reportsMocks from "@features/reports/mocks/api";
import type * as salesApi from "@features/sales/api";
import type * as salesMocks from "@features/sales/mocks/api";
import type * as secretsApi from "@features/secrets/api";
import type * as secretsMocks from "@features/secrets/mocks/api";
import type * as sellApi from "@features/sell/api";
import type * as sellMocks from "@features/sell/mocks/api";
import type * as settingsApi from "@features/settings/api";
import type * as settingsMocks from "@features/settings/mocks/api";
import type * as shortcutsApi from "@features/shortcuts/api";
import type * as shortcutsMocks from "@features/shortcuts/mocks/api";

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type Check<T extends true> = T;

export type ApiMocksMatch = [
  Check<Same<typeof adminApi, typeof adminMocks>>,
  Check<Same<typeof anomaliesApi, typeof anomaliesMocks>>,
  Check<Same<typeof catalogApi, typeof catalogMocks>>,
  Check<Same<typeof countApi, typeof countMocks>>,
  Check<Same<typeof customersApi, typeof customersMocks>>,
  Check<Same<typeof expensesApi, typeof expensesMocks>>,
  Check<Same<typeof feedbackApi, typeof feedbackMocks>>,
  Check<Same<typeof invoicesApi, typeof invoicesMocks>>,
  Check<Same<typeof listsApi, typeof listsMocks>>,
  Check<Same<typeof loginApi, typeof loginMocks>>,
  Check<Same<typeof ordersApi, typeof ordersMocks>>,
  Check<Same<typeof payslipsApi, typeof payslipsMocks>>,
  Check<Same<typeof priceHistoryApi, typeof priceHistoryMocks>>,
  Check<Same<typeof privacyApi, typeof privacyMocks>>,
  Check<Same<typeof productApi, typeof productMocks>>,
  Check<Same<typeof receiptPageApi, typeof receiptPageMocks>>,
  Check<Same<typeof receiveApi, typeof receiveMocks>>,
  Check<Same<typeof reportsApi, typeof reportsMocks>>,
  Check<Same<typeof salesApi, typeof salesMocks>>,
  Check<Same<typeof secretsApi, typeof secretsMocks>>,
  Check<Same<typeof sellApi, typeof sellMocks>>,
  Check<Same<typeof settingsApi, typeof settingsMocks>>,
  Check<Same<typeof shortcutsApi, typeof shortcutsMocks>>,
  Check<Same<typeof linkedPhoneApi, typeof linkedPhoneMocks>>,
  Check<Same<typeof orderAddApi, typeof orderAddMocks>>,
  Check<Same<typeof productEditsApi, typeof productEditsMocks>>,
  Check<Same<typeof productRowApi, typeof productRowMocks>>,
];
