import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { RoomService } from './room.service';
import { Room } from '../models/room.model';
import { environment } from '../../../environments/environment';

describe('RoomService', () => {
  let service: RoomService;
  let httpMock: HttpTestingController;
  const apiUrl = `${environment.apiUrl}/rooms`;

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

    const req = httpMock.expectOne(apiUrl);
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
    const req = httpMock.expectOne(apiUrl);
    expect(req.request.url).toBe(apiUrl);
    req.flush({ content: [] });
  });

  it('should send DELETE to the correct URL with id', () => {
    service.delete(42).subscribe();
    const req = httpMock.expectOne(`${apiUrl}/42`);
    expect(req.request.url).toBe(`${apiUrl}/42`);
    req.flush(null);
  });
});
