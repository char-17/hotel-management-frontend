/* Invoice model matching the backend Invoice entity */
export interface Invoice {
  invoiceId?: number;
  amount: number;
  date: string;
  paymentStatus: string;
  /* The API sends the whole reservation; the screen shows its room and guest. null when not linked */
  reservation?: {
    reservationId: number;
    room?: { roomNumber?: string } | null;
    guest?: { lastName?: string } | null;
  } | null;
}
