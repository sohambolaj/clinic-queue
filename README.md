# Clinic Queue

Appointment registration and notification system. The front desk registers and calls patients. A display screen shows the current call live, with a chime and a voice announcement.

- Live app: https://clinic-queue-t28z.onrender.com/
- Display screen: https://clinic-queue-t28z.onrender.com/display
- Repository: https://github.com/sohambolaj/clinic-queue

The live app runs on a free host. If it was idle, the first load can take about a minute. Data resets when it restarts.

## Screenshots

Front desk (doctor interface)

![Front desk](screenshots/doctor-interface.png)

Display screen

![Display](screenshots/display-interface.png)

## Installation and execution

Needs Node.js 20 or newer.

```bash
git clone https://github.com/sohambolaj/clinic-queue.git
cd clinic-queue
npm install
npm start
```

- Front desk: http://localhost:3000
- Display screen: http://localhost:3000/display (open on a second tab or screen)

Click once on the display page to allow sound.
Appointments are saved in `data/appointments.json`.

## Features

Front desk
- Register a patient with name and mobile number, an appointment number is issued
- List of appointments with Waiting / Called / Completed filters
- Call, Call again, Complete, Reopen and Remove buttons
- Input validation

Display screen
- Shows the called appointment: number, patient name, latest status
- Updates instantly when the doctor presses Call (WebSocket)
- Chime and voice announcement on every new call
- Recovers the current appointment after a browser refresh
- Works with multiple display screens open at once

## KeshavSoft repositories, libraries and packages used

| Package | Used for |
| --- | --- |
| [json-api-builder-create-endpoints](https://github.com/keshavsoft/json-api-builder-create-endpoints) | Generates the JSON file CRUD endpoints (`api/v1/appointments`) from `input/api.json`. All create, read, update and delete work goes through this generated code. |
| [@keshavsoft/json-to-dom](https://github.com/keshavsoft/json-to-dom) | Renders all lists, tabs and cards in the browser from JSON specs. |
| [dom-primitive-bindings](https://github.com/keshavsoft/dom-primitive-bindings) | Delegated click and submit event handling on the front desk page. |

The two browser packages are bundled into `public/vendor/keshavsoft.js` with `npm run vendor`, so the app does not depend on a CDN.

## Additional dependencies and why

| Package | Why it was required |
| --- | --- |
| hono, @hono/node-server | The generated KeshavSoft endpoints are Hono routers, so Hono is the server. |
| ws | WebSocket server for live updates (bonus). Node has no built-in one. |
| esbuild (dev only) | Bundles the browser packages into one file. |

## Architecture

```
Front desk  --- REST --->+
                         v
                   server.js (Hono)
Display     --- REST --->|-- /api/v1/appointments/*     generated CRUD (KeshavSoft)
   ^                     |-- /api/register              validate, issue number
   |                     |-- /api/appointments/:id/call
   |                     |-- /api/display               current + up next
   +--- WebSocket /ws <--+
                         v
                data/appointments.json
```

- `api/` is generated code. `input/api.json` is the spec it comes from. Rerun with `npm run generate`.
- `src/queue-routes.js` holds the clinic rules. It writes through the generated router, not directly to the file.
- Registrations run through a small lock, so two patients never get the same number.
- Any successful write under `/api` makes the server send a `changed` message over WebSocket. Screens then refetch, so the JSON file is the only source of truth.
- The current appointment is the Called one with the latest `calledAt`. Pressing Call again updates `calledAt`, which repeats the announcement.
- After a refresh, the display loads the current appointment from `/api/display`.

### Record shape

```json
{
  "id": 1,
  "appointmentNo": 1,
  "patientName": "Meera Iyer",
  "mobile": "9820011223",
  "status": "Waiting",
  "registeredAt": "2026-12-11T19:58:12.000Z",
  "calledAt": null
}
```

## Debugging note

`json-api-builder-orchestrator` fails to start from npm: it imports a named `createFiles` export that `json-api-builder-create-files@1.3.1` does not provide. Only the endpoints stage is needed for CRUD, so `scripts/generate-crud.js` calls `json-api-builder-create-endpoints` directly.
