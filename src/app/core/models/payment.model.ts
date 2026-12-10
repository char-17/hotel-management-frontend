/* Payment model matching the backend Payment entity */
export interface Payment {
  paymentId?: number;
  paymentDate: string;
  amount: number;
  paymentMethod: string;
  /* null when the payment is not linked to an invoice: the API sends null, not a missing field */
  invoice?: { invoiceId: number; amount?: number } | null;
}

/* Offered while typing the method; the API takes any text, so other methods remain possible */
export const PAYMENT_METHODS = ['CASH', 'CARD', 'BANK_TRANSFER'] as const;
