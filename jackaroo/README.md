# جاكارو (Jackaroo)

This folder is the base of a card and marble game for the phone browser. It has no game rules yet.
It has a table with 4 seats, 2 teams, and a private code to join.

## Run

```bash
npm ci --ignore-scripts
npm run dev:server   # game server, port 2567
npm run dev:client   # page, port 5173
npm run check        # types, tests and build
npm run audit        # known security problems in the packages
```

After `npm run build`, `npm start` serves the page and the game from one address.
Set `ALLOWED_ORIGINS` to that address first.

## Tools

| Part | Tools |
| --- | --- |
| Page | React, Vite, TypeScript, Tailwind CSS, Motion, Lucide, Zustand, Howler (sounds, not used yet) |
| Server | Colyseus. The server owns the state, and the page only sends requests |
| Security | Zod, Helmet, rate-limiter-flexible |
| Tests | Vitest |

## Settings

| Variable | Use |
| --- | --- |
| `ALLOWED_ORIGINS` | Addresses of the pages that can connect, with commas between them |
| `HOST`, `PORT` | Address of the server. The default is this machine only |
| `JOINS_PER_MINUTE` | Join limit for each address. The default is 30 |
| `VITE_SERVER_URL` | Address of the server, if the page is on a different host |

On a real host, the proxy must overwrite `x-forwarded-for`. If not, a player can avoid the join limit.
The limit is in memory, so it works for one server process only.
