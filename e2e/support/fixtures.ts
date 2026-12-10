import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { LoginPage } from '../pages/login.page';

export { expect };

/* Same address the development build of the frontend calls */
const API_URL = 'http://localhost:8081/api';

/* Demo account the backend seeds in its dev profile only — never exists in production */
export const DEV_ADMIN = { username: 'admin', password: 'admin123' };

/* Large enough to see every record a test run creates (the backend default is 20) */
const ALL_RECORDS = 'size=1000';

interface Room {
  id: number;
  roomNumber: string;
  roomStatus: string;
}

interface Reservation {
  reservationId: number;
  room?: Room;
}

interface Task {
  housekeepingId: number;
  taskDescription: string;
}

interface Guest {
  guestID: number;
  lastName: string;
}

interface User {
  id: number;
  username: string;
  role: number;
  dateOfBirth: string;
}

/**
 * Talks to the backend directly, so every test prepares its own records and removes
 * them afterwards — no test depends on what is already in the database.
 */
export class HotelApi {
  private constructor(
    private readonly request: APIRequestContext,
    private readonly headers: Record<string, string>,
  ) {}

  static async asAdmin(request: APIRequestContext): Promise<HotelApi> {
    const response = await request.post(`${API_URL}/auth/login`, { data: DEV_ADMIN });
    expect(response.ok(), 'the backend must be running with the dev profile').toBeTruthy();
    const { token } = await response.json();
    return new HotelApi(request, { Authorization: `Bearer ${token}` });
  }

  async createRoom(roomNumber: string, roomStatus = 'AVAILABLE'): Promise<Room> {
    return this.create<Room>('rooms', {
      roomNumber, roomType: 'DOUBLE', capacity: 2, roomPrice: 90, roomStatus,
    });
  }

  /* Dated far ahead, so it never collides with anything else */
  async createReservation(room: Room): Promise<Reservation> {
    return this.create<Reservation>('reservations', {
      checkInDate: '2030-01-10', checkOutDate: '2030-01-12', numberOfGuests: 1, room: { id: room.id },
    });
  }

  async createTask(taskDescription: string, room: Room): Promise<Task> {
    return this.create<Task>('housekeeping', {
      taskDate: '2030-01-10', taskDescription, status: 'PENDING', room: { id: room.id },
    });
  }

  async taskDescriptions(tag: string): Promise<string[]> {
    const tasks = await this.list<Task>('housekeeping');
    return tasks.map((t) => t.taskDescription).filter((text) => text?.startsWith(tag)).sort();
  }

  async roomStatus(room: Room): Promise<string> {
    return (await this.list<Room>('rooms')).find((r) => r.id === room.id)!.roomStatus;
  }

  /* Numbered 1..count, created one after another so the table lists them in that order */
  async createRooms(tag: string, count: number): Promise<Room[]> {
    const rooms: Room[] = [];
    for (let n = 1; n <= count; n++) {
      rooms.push(await this.createRoom(`${tag}-${n}`));
    }
    return rooms;
  }

  async createGuest(lastName: string): Promise<Guest> {
    return this.create<Guest>('guests', {
      firstName: 'Test', lastName, email: 'guest@example.test', phone: '2100000000',
    });
  }

  /* What the database really holds for this test, whatever the table currently shows */
  async roomNumbers(tag: string): Promise<string[]> {
    const rooms = await this.list<Room>('rooms');
    return rooms.map((r) => r.roomNumber).filter((number) => number?.startsWith(tag)).sort();
  }

  async findUser(username: string): Promise<User | undefined> {
    return (await this.list<User>('users')).find((user) => user.username === username);
  }

  /* The backend's own answer to a login attempt: whether the account really works */
  async signIn(username: string, password: string): Promise<{ loginStatus: boolean; role: string }> {
    const response = await this.request.post(`${API_URL}/auth/login`, { data: { username, password } });
    return response.json();
  }

  /* Removes everything carrying the test's tag, including records created through the UI */
  async removeTagged(tag: string): Promise<void> {
    /* Reservations and tasks point at a room, so they go first or the room cannot be deleted */
    const reservations = await this.list<Reservation>('reservations');
    for (const reservation of reservations.filter((r) => r.room?.roomNumber?.startsWith(tag))) {
      await this.request.delete(`${API_URL}/reservations/${reservation.reservationId}`, { headers: this.headers });
    }
    const tasks = await this.list<Task>('housekeeping');
    for (const task of tasks.filter((t) => t.taskDescription?.startsWith(tag))) {
      await this.request.delete(`${API_URL}/housekeeping/${task.housekeepingId}`, { headers: this.headers });
    }
    const rooms = await this.list<Room>('rooms');
    for (const room of rooms.filter((r) => r.roomNumber?.startsWith(tag))) {
      await this.request.delete(`${API_URL}/rooms/${room.id}`, { headers: this.headers });
    }
    const guests = await this.list<Guest>('guests');
    for (const guest of guests.filter((g) => g.lastName?.startsWith(tag))) {
      await this.request.delete(`${API_URL}/guests/${guest.guestID}`, { headers: this.headers });
    }
    const users = await this.list<User>('users');
    for (const user of users.filter((u) => u.username?.startsWith(tag))) {
      await this.request.delete(`${API_URL}/users/${user.id}`, { headers: this.headers });
    }
  }

  private async create<T>(resource: string, data: object): Promise<T> {
    const response = await this.request.post(`${API_URL}/${resource}`, { data, headers: this.headers });
    expect(response.ok(), `creating test data in /${resource}`).toBeTruthy();
    return response.json();
  }

  private async list<T>(resource: string): Promise<T[]> {
    const response = await this.request.get(`${API_URL}/${resource}?${ALL_RECORDS}`, { headers: this.headers });
    return (await response.json()).content;
  }
}

/* A date as yyyy-MM-dd on this computer's calendar, which the backend on the same computer shares;
   check-in is only allowed during the stay, so tests that check in book from today */
export function localDate(daysFromToday = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/* Signs in through the login form and waits for the dashboard */
export async function loginAsAdmin(page: Page): Promise<void> {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(DEV_ADMIN.username, DEV_ADMIN.password);
  await expect(page).toHaveURL(/dashboard/, { timeout: 10_000 });
}

/* `api` prepares records; `tag` marks one test's records and removes them when the test ends */
export const test = base.extend<{ api: HotelApi; tag: string }>({
  api: async ({ request }, use) => {
    await use(await HotelApi.asAdmin(request));
  },
  tag: async ({ api }, use) => {
    const tag = `E2E${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
    await use(tag);
    await api.removeTagged(tag);
  },
});
