# وناسة بلاي (Wanasa Play)

A social game app for phones: games, voice rooms, chat, gifts and events. It has a separate web panel for the staff.
The app has its own brand and design. `../SAWA_PLAY_COMPLETE_RESEARCH` is only a reference for functions.

## Run

Install the packages from the lock file first. Then:

```bash
npm run build
npm run staff:owner -- boss                      # makes the owner of the panel, and shows the password one time
ALLOWED_ORIGINS=http://127.0.0.1:2567 npm start  # app on port 2567, panel on port 2568
npm run check                                    # types, tests and build
```

To develop, run `npm run dev:server`, `npm run dev:client` (port 5173) and `npm run dev:admin` (port 5174).

## Parts

| Folder | Content |
| --- | --- |
| `shared/` | Jackaroo rules, prices and rewards, message formats |
| `server/` | Accounts, money, chat, game tables, voice rooms, staff panel API. SQLite is the database |
| `src/` | The app |
| `art/` | The live gift shows (`show.js`), and the 3D models of the icon and the board. `node art/render.mjs [name ...]` draws the models with three.js and Playwright. `CREDITS.md` lists the source of each other picture |
| `admin/` | The staff panel. It asks the server for new numbers each 3 to 5 seconds. Its charts use Recharts |
| `tests/` | Rules (600 full games) and server tests |

## Settings

| Variable | Use |
| --- | --- |
| `ALLOWED_ORIGINS` | Addresses of the pages that can connect, with commas between them |
| `HOST`, `PORT` | Address of the app. The default is this machine only, port 2567 |
| `ADMIN_HOST`, `ADMIN_PORT` | Address of the panel. Keep it on a private network or behind a VPN |
| `DB_PATH` | Database file. The default is `data/wanasa.db`. Make a backup of it |
| `ICE_SERVERS` | JSON list of STUN and TURN servers. Without it, voice works only on one local network |
| `ICE_RELAY_ONLY` | `1` sends all voice through TURN, so that users do not see the IP address of others |
| `VOICE_ROOM_SIZE` | People in one voice room. The default is 16 |
| `VITE_SERVER_URL` | Address of the server, when you build the phone app |
| `ADDRESS_HEADER` | Header with the real address of the user, when the host only adds to `x-forwarded-for` |
| `STAFF_PATH` | Puts the panel in a folder of the app, for example `/staff`. For a trial only |
| `OWNER_NAME`, `OWNER_PASSWORD` | Make the first owner at the start, on a host without a command line |

## Free trial on Render

`../render.yaml` describes the trial. Open <https://render.com/deploy?repo=https://github.com/sadun3lsubaie/tvtcgreen/tree/claude/sweet-tesla-12rrfw> and approve it. The panel is at `/staff`. The name is `boss`, and the password is the value of `OWNER_PASSWORD` in the Environment page of the service.

The free service sleeps after 15 minutes without a visitor, and then all accounts are gone. A real launch needs a paid disk, a TURN server and a private panel.

## Limits of this version

- The server is one process. Rooms, rate limits and online states are in its memory.
- Voice is a direct connection between phones. A room for hundreds of people needs a media server.
- `node:sqlite` is still experimental in Node 22. Move to PostgreSQL before a large launch.
- There is no real payment, no phone or email check, no password recovery and no push notification.
- The proxy of the host must use HTTPS and must overwrite `x-forwarded-for`. The microphone needs HTTPS.
- The rules follow the common version of Jackaroo. Compare them with your local rules before a launch.

## The second step of the staff sign-in

Each member of the staff can turn on a code from an authenticator app, on the page "أمان حسابي". An owner can remove the code of another member who lost the phone. An owner who lost the phone runs `npm run staff:owner -- <name>`, which gives a new password and removes the code.
