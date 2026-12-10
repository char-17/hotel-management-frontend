# Hotel Management — Angular client

Web client for a small hotel: role-based dashboards and editable tables for rooms, guests,
reservations, housekeeping, staff, employees, invoices and payments.

It talks to the Spring Boot REST API in
[hotel-management](https://github.com/char-17/hotel-management).

## Stack

- Angular 20: standalone components, signals, `OnPush`, built-in control flow, lazy-loaded routes
- Angular Material and Tailwind CSS
- Unit tests with Karma/Jasmine, end-to-end tests with Playwright
- GitHub Actions: production build and unit tests on every push

## Where to look

| Path | What it shows |
|---|---|
| `src/app/shared/components/base-crud` | One generic class drives all the inline-editable tables: search, sorting, paging, refusals shown with the server's reason |
| `src/app/core/services` | Signal-based state per resource behind a common interface |
| `src/app/core/guards`, `src/app/core/interceptor` | Role-based route protection, JWT on every request, central error handling |
| `e2e` | Each test creates its own data through the API and removes it afterwards (a stay that was checked in keeps its records, as the API requires) |

## Run it

You need Node.js 22. Start the [backend](https://github.com/char-17/hotel-management) first
(port 8081), then:

```bash
npm ci
npm start
```

Open http://localhost:4200 and sign in with one of the demo accounts that the backend creates in
its development profile: `admin` / `admin123` or `manager` / `manager123`.

## Tests

```bash
npm run test:ci
```

The end-to-end tests drive the real application, so the backend has to be running. Use a
development database.

```bash
npx playwright install chromium
```

```bash
npm run e2e
```

The first command is needed only once. Playwright starts the Angular dev server itself.

## Production build

Put the real API address into `src/environments/environment.prod.ts` (it holds a placeholder),
then:

```bash
npm run build
```

## Known limitations

- Each table loads up to 1000 records and pages, sorts and searches them in the browser. A hotel
  stays below that for years; beyond it the tables need server-side paging.
- Accounts made through the public sign-up page are clients and have no screens; an administrator
  creates staff and managers on the user or staff screen.
