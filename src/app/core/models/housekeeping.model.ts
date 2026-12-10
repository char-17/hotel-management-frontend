/* Housekeeping model matching the backend Housekeeping entity */
export interface Housekeeping {
  /* Spelled exactly as the API sends it; the old misspelling left every task without an id */
  housekeepingId?: number;
  taskDate: string;
  taskDescription: string;
  status: string;
  /* null when the task names no room or no employee: the API sends null, not a missing field */
  room?: { id: number; roomNumber?: string } | null;
  employee?: { employeeId: number; firstName?: string; lastName?: string } | null;
}

/* The task statuses the API accepts */
export const HOUSEKEEPING_STATUSES = ['PENDING', 'IN_PROGRESS', 'COMPLETED'] as const;
