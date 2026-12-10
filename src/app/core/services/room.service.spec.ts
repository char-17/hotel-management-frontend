import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { RoomService } from './room.service';
import { Room } from '../models/room.model';
import { environment } from '../../../environments/environment';
import { LIST_ALL_PARAMS } from '../constants/list-limit.constant';

describe('RoomService', () => {
  let service: RoomService;
  let httpMock: HttpTestingController;
  const apiUrl = `${environment.apiUrl}/rooms`;
  /* Lists ask for every record: the table pages, sorts and searches in the browser */
  const listUrl = `${apiUrl}?size=${LIST_ALL_PARAMS.size}`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    service = TestBed.inject(RoomService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should fetch all rooms and extract content from paginated response', () => {
    const mockRooms: Room[] = [
      { id: 1, roomNumber: '101', roomType: 'SINGLE', capacity: 1, roomPrice: 50, roomStatus: 'AVAILABLE' },
      { id: 2, roomNumber: '102', roomType: 'DOUBLE', capacity: 2, roomPrice: 80, roomStatus: 'OCCUPIED' },
    ];

    let result: Room[] = [];
    service.getAll().subscribe(rooms => { result = rooms; });

    const req = httpMock.expectOne(listUrl);
    expect(req.request.method).toBe('GET');
    /* Backend returns paginated response — service extracts content array */
    req.flush({ content: mockRooms, totalElements: 2, totalPages: 1 });

    expect(result.length).toBe(2);
    expect(result[0].roomNumber).toBe('101');
  });

  it('should create a room via POST', () => {
    const newRoom: Room = { roomNumber: '201', roomType: 'SUITE', capacity: 4, roomPrice: 200, roomStatus: 'AVAILABLE' };

    service.create(newRoom).subscribe();

    const req = httpMock.expectOne(apiUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(newRoom);
    req.flush({ ...newRoom, id: 3 });
  });

  it('should update a room via PUT', () => {
    const updated: Room = { id: 1, roomNumber: '101', roomType: 'DOUBLE', capacity: 2, roomPrice: 90, roomStatus: 'AVAILABLE' };

    service.update(1, updated).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(updated);
    req.flush(updated);
  });

  it('should delete a room via DELETE', () => {
    service.delete(1).subscribe();

    const req = httpMock.expectOne(`${apiUrl}/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);
  });

  it('should send GET request to the correct API URL', () => {
    service.getAll().subscribe();
    const req = httpMock.expectOne(listUrl);
    expect(req.request.url).toBe(apiUrl);
    expect(req.request.params.get('size')).toBe(String(LIST_ALL_PARAMS.size));
    req.flush({ content: [] });
  });

  it('should send DELETE to the correct URL with id', () => {
    service.delete(42).subscribe();
    const req = httpMock.expectOne(`${apiUrl}/42`);
    expect(req.request.url).toBe(`${apiUrl}/42`);
    req.flush(null);
  });

  /* Signal cache tests — verify pessimistic updates sync the items signal */

  it('should update items signal after refresh()', () => {
    const mockRooms: Room[] = [
      { id: 1, roomNumber: '101', roomType: 'SINGLE', capacity: 1, roomPrice: 50, roomStatus: 'AVAILABLE' },
    ];

    /* Initially empty */
    expect(service.items().length).toBe(0);
    expect(service.isLoading()).toBe(false);

    service.refresh();

    /* Loading should be true while request is pending */
    expect(service.isLoading()).toBe(true);

    const req = httpMock.expectOne(listUrl);
    req.flush({ content: mockRooms, totalElements: 1, totalPages: 1 });

    /* After response, items signal should be populated */
    expect(service.items().length).toBe(1);
    expect(service.items()[0].roomNumber).toBe('101');
    expect(service.isLoading()).toBe(false);
  });

  it('should add created room to items signal after create()', () => {
    const newRoom: Room = { roomNumber: '301', roomType: 'DELUXE', capacity: 3, roomPrice: 150, roomStatus: 'AVAILABLE' };
    const created: Room = { ...newRoom, id: 5 };

    service.create(newRoom).subscribe();

    const req = httpMock.expectOne(apiUrl);
    req.flush(created);

    /* Signal cache should include the new room */
    expect(service.items().length).toBe(1);
    expect(service.items()[0].id).toBe(5);
    expect(service.items()[0].roomNumber).toBe('301');
  });

  it('should update room in items signal after update()', () => {
    /* Seed the signal cache with initial data */
    service.refresh();
    const req1 = httpMock.expectOne(listUrl);
    req1.flush({ content: [
      { id: 1, roomNumber: '101', roomType: 'SINGLE', capacity: 1, roomPrice: 50, roomStatus: 'AVAILABLE' },
    ], totalElements: 1, totalPages: 1 });

    /* Update room 1 */
    const updated: Room = { id: 1, roomNumber: '101', roomType: 'DOUBLE', capacity: 2, roomPrice: 90, roomStatus: 'AVAILABLE' };
    service.update(1, updated).subscribe();

    const req2 = httpMock.expectOne(`${apiUrl}/1`);
    req2.flush(updated);

    /* Signal cache should reflect the update */
    expect(service.items().length).toBe(1);
    expect(service.items()[0].roomType).toBe('DOUBLE');
    expect(service.items()[0].roomPrice).toBe(90);
  });

  it('should remove room from items signal after delete()', () => {
    /* Seed the signal cache with initial data */
    service.refresh();
    const req1 = httpMock.expectOne(listUrl);
    req1.flush({ content: [
      { id: 1, roomNumber: '101', roomType: 'SINGLE', capacity: 1, roomPrice: 50, roomStatus: 'AVAILABLE' },
      { id: 2, roomNumber: '102', roomType: 'DOUBLE', capacity: 2, roomPrice: 80, roomStatus: 'OCCUPIED' },
    ], totalElements: 2, totalPages: 1 });

    expect(service.items().length).toBe(2);

    /* Delete room 1 */
    service.delete(1).subscribe();
    const req2 = httpMock.expectOne(`${apiUrl}/1`);
    req2.flush(null);

    /* Signal cache should only have room 2 */
    expect(service.items().length).toBe(1);
    expect(service.items()[0].id).toBe(2);
  });

  it('should set error signal on refresh failure', () => {
    service.refresh();

    const req = httpMock.expectOne(listUrl);
    req.flush('Server error', { status: 500, statusText: 'Internal Server Error' });

    /* Error signal should be set, items should be empty */
    expect(service.error()).toBe('Failed to load rooms');
    expect(service.items().length).toBe(0);
    expect(service.isLoading()).toBe(false);
  });
});
