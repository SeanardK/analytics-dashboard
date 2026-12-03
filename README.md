# Tallyboard: analytics dashboard

Send events, then watch them as counts, time series, and breakdowns on dashboards you arrange yourself.

## Features

- Event ingest with validation: one event or a batch of up to 500, each with a type, a value, and up to 10 dimensions
- Three widget kinds: count with change against the previous period, time series by hour, day, week, or month, and breakdown by any dimension
- Date range (7, 30, 90 days, or custom up to 366 days), interval, and up to 5 dimension filters, all kept in the URL so a view can be shared and survives a reload
- Click a breakdown row to filter by it
- Up to 10 dashboards per user, up to 20 widgets each; add, remove, retitle, and move widgets in edit mode, with a guard against leaving unsaved changes
- Every chart has a text summary and a "View as table" switch
- Registration, sign in, and sign out; each user only sees their own data

## Tech stack

| Layer | Choice |
|---|---|
| Web | React 19, TypeScript, Vite, React Router, Tailwind CSS 4, Recharts |
| API | Node.js 24, Express, TypeScript, official MongoDB driver, zod |
| Database | MongoDB 8 |
| Auth | Short lived access token held in memory, rotating refresh token in an HttpOnly cookie |
| Tests | Vitest against a real MongoDB, Vitest with Testing Library and msw, Storybook with axe |

## Layout

```
be/src/features    auth, events, metrics, dashboards, health
be/src/shared      config, db, http, testing
fe/src/features    auth, dashboards (widgets, controls, edit mode)
fe/src/components  shared pieces
fe/src/lib         API client, token store, errors
fe/src/pages       route pages
```

## How metrics are computed

All numbers come from MongoDB aggregation pipelines. The frontend only draws.

- Count and sum: `$match` on owner, type, date range, and dimension filters, then `$group`. The previous period is the equal span right before `from`.
- Time series: `$dateTrunc` by interval in the requested IANA timezone, so day, week, and month buckets follow daylight saving. Empty buckets are filled with 0.
- Breakdown: `$group` by a dimension, sorted, cut at `limit`; the rest is merged into "Other". Events without the dimension are counted as "(none)".
- Hourly series is limited to 7 days of range.

Events are indexed by owner, type, and time.

## Auth

The access token lives in memory only and expires after 15 minutes. The refresh token is an HttpOnly, SameSite=Strict cookie scoped to `/api/auth`, stored as a hash, and rotated on every use. Reusing an old refresh token revokes the whole token family. Refresh requests with a foreign `Origin` are refused. Login, register, and refresh are rate limited.

## Run everything locally

You need Docker.

```
docker compose --env-file .env.example up -d --build
```

| What | Address |
|---|---|
| Site | http://localhost:4700 |
| API | http://localhost:3700/api |

`.env.example` holds fake values for a local try. Copy it to `.env` and replace the passwords and `JWT_ACCESS_SECRET` for anything else.

With `RUN_SEED=true` there is one demo account with about 60 days of synthetic events, labelled demo and meant for local use only:

| Account | Password |
|---|---|
| `demo@example.test` | the value of `SEED_PASSWORD` (`demo-password-123` in `.env.example`) |

The seed refuses to run without an explicit `SEED_PASSWORD`.

## Use your own MongoDB

```
cp .env.external.example .env.external
docker compose -f docker-compose.external.yml --env-file .env.external up -d --build
```

`.env.external` is ignored by git.

1. Set `MONGO_URL` and `MONGO_DB` to a database you own. The compose file maps `host.docker.internal` to the host, so a database on the same machine works.
2. Back up the database first, then start once with `RUN_MIGRATIONS=true` to create the collections and indexes.
3. Leave `RUN_SEED=false`. Demo data needs `RUN_SEED=true` and an explicit `SEED_PASSWORD`.

Both switches default to `false`, so an empty database stays empty until you turn them on.

### Reverse proxy

Serve the site over HTTPS and set `APP_URL` to the public address. Keep `COOKIE_SECURE=true`; set it to `false` only to try the stack over plain http.

By default the web container overwrites `X-Forwarded-For` with the real peer address, so rate limits cannot be dodged by forging it. Behind your own reverse proxy that sets this header from the real client address, set `TRUST_PROXY_HEADERS=true` and `TRUST_PROXY_HOPS` to the number of proxies in front of the backend (the example file uses `true` and `2`; the compose default is `false` and `1`). Do that only if the proxy overwrites the header and the web container is not reachable any other way.

## Development

Run the database and the API in Docker, then the site with Vite:

```
docker compose --env-file .env.example up -d mongo backend
cd fe
npm install
npm run dev
```

The site runs on http://localhost:4700 and sends `/api` to `API_PROXY_TARGET` (default http://127.0.0.1:3700). The dev port must match `APP_URL` of the backend, or the refresh origin check refuses the request.

## Tests

The API tests need a disposable MongoDB:

```
docker run -d --rm --name p09-test-db -p 127.0.0.1:27117:27017 mongo:8
cd be
npm install
npm test
npm run typecheck
npm run lint
```

Each test run uses its own database name. Node 22 is the safest runtime for the API tests: on one Windows host Node 24 crashed Vitest workers in about one run of three.

```
cd fe
npm test
npm run typecheck
npm run lint
npm run build
npm run build-storybook
```

On Windows, run the frontend tests from a path with an uppercase drive letter (`D:\...`); a lowercase one breaks Vitest.

## Known limitations

- Signing in from two tabs and refreshing in both at the same moment can sign you out, because the second tab presents an already rotated token.
- The filter picker offers at most 50 values per dimension.
- Ingest needs a signed-in user's bearer token; there are no API keys for other systems.
- Rate limits are kept per API container, so run one API container.
- No password reset, email, or shared dashboards between users.
