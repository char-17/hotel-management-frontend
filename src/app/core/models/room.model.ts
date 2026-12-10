/* Room entity — id is optional because new rooms don't have one yet */
export interface Room {
  id?: number;
  roomNumber: string;
  roomType: string;
  capacity: number;
  roomPrice: number;
  roomStatus: string;
}

/* The room statuses the API accepts */
export const ROOM_STATUSES = ['AVAILABLE', 'OCCUPIED', 'DIRTY', 'OUT_OF_ORDER'] as const;

/* Offered while typing the type; the API takes any text, so a hotel can use its own names */
export const ROOM_TYPES = ['SINGLE', 'DOUBLE', 'TWIN', 'TRIPLE', 'SUITE', 'FAMILY'] as const;
