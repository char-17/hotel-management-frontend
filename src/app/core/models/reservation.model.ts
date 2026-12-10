/* Reservation model matching the backend Reservation entity */
export interface Reservation {
  reservationId?: number;
  checkInDate: string;
  checkOutDate: string;
  numberOfGuests: number;
  status: string;
  /* null when the booking has no guest or room yet: the API sends null, not a missing field */
  guest?: { guestID: number; firstName?: string; lastName?: string } | null;
  room?: { id: number; roomNumber?: string } | null;
}

/* Front-desk steps; each is an address under /api/front-desk */
export type DeskAction = 'confirm' | 'check-in' | 'check-out' | 'cancel';
