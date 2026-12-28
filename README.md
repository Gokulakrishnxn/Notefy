<div align="center">

<img src="public/images/icon-192.png" alt="" width="72" />

# Notefy

**A calm workspace for documenting your apps.**

Name an app, and Notefy creates its documentation space. Host it yourself.

[Quick start](#quick-start) · [Features](#features) · [Screenshots](#screenshots) · [Development](#development) · [License](#license)

<img src="docs/images/demo.gif" alt="Creating the documentation for an app, then moving through its table, board, gallery, calendar and env files" width="900" />

</div>

## Features

| | |
| --- | --- |
| **App docs** | One click creates pages for the overview, requirements, architecture, API, decisions, guides, runbook and release notes. |
| **Six views** | See a collection as an overview, documents, table, board, gallery or calendar. |
| **Properties** | Give pages a status, type, owner and review date. Drag cards between statuses, and move table columns. |
| **Env files** | Keep the env variables of each app beside its docs. Values are stored encrypted and hidden until you show them. |
| **Company and personal space** | Share collections with the team, and keep your own pages private. |
| **Email and password sign-in** | With password reset by email, and passkeys. |
| **Google Calendar** | Optional. See your events on a collection calendar, and copy pages with a date to Google. |
| **Works on phones** | The layout adapts to small screens, in light and dark. |

Notefy also has everything from [Outline](https://github.com/outline/outline), which it is based on: a real-time editor, comments, search, version history, permissions, imports and an API.

## Screenshots

| Home | Table |
| :---: | :---: |
| <img src="docs/images/home.png" alt="Home page with shortcuts, latest docs and collections" /> | <img src="docs/images/table.png" alt="Table of pages with status, type, owner and review date" /> |
| **Calendar** | **Env files** |
| <img src="docs/images/calendar.png" alt="Calendar of pages by review date" /> | <img src="docs/images/envs.png" alt="Env files grouped by environment, with hidden values" /> |

## Quick start

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker with the Compose plugin, and about 8 GB of memory for the first build.

```shell
git clone https://github.com/Gokulakrishnxn/Notefy.git
cd Notefy
docker compose -f docker-compose.local.yml up -d --build
```

Open <http://localhost:3000>, create your workspace and choose a password. The first build takes a while, later starts are quick.

| To do this | Use this |
| --- | --- |
| Stop Notefy, and keep your pages | `docker compose -f docker-compose.local.yml stop` |
| Update to the latest version | `git pull`, then the last command above |
| Read the emails it sends | Open <http://localhost:8025>. They never leave your computer. |
| Use another port | Put `NOTEFY_PORT=3005` before the command |

### Forgot your password?

Choose **Forgot password?** on the login page, then open the email on <http://localhost:8025>. You can also set a password from the terminal:

```shell
docker compose -f docker-compose.local.yml exec notefy node build/server/scripts/set-password.js
```

### Connect Google Calendar

1. In the [Google Cloud console](https://console.cloud.google.com), enable the Google Calendar API and create an OAuth client for a web application, with the redirect address `http://localhost:3000/api/googleCalendar.callback`.
2. Create a file named `.env` beside `docker-compose.local.yml` with the keys, and start Notefy again:

```shell
GOOGLE_CALENDAR_CLIENT_ID=
GOOGLE_CALENDAR_CLIENT_SECRET=
```

## Host it for a team

> [!WARNING]
> `docker-compose.local.yml` is for your own computer only. Its secret keys are public, so do not use it on a server.

Follow the [hosting documentation](https://docs.getoutline.com/s/hosting/) of Outline, with your own secrets, HTTPS, an email service and backups. The settings are listed in [.env.sample](.env.sample).

## Development

Built with React, TypeScript, MobX, Koa, PostgreSQL, Redis and Prosemirror. Notefy keeps the development setup of Outline, which has a short guide for [setting up a development environment](https://docs.getoutline.com/s/hosting/doc/local-development-5hEhFRXow7).

<details>
<summary>Architecture, debugging, tests and migrations</summary>

### Architecture

If you're interested in learning more about the codebase
please refer to the [architecture document](docs/ARCHITECTURE.md) first for a high level overview of how the application is put together.

### Debugging

In development Notefy outputs simple logging to the console, prefixed by categories. In production it outputs JSON logs, these can be easily parsed by your preferred log ingestion pipeline.

HTTP logging is disabled by default, but can be enabled by setting the `DEBUG=http` environment variable. logging
can be enabled for all categories by setting `DEBUG=*` or for specific categories such as `DEBUG=database` and `LOG_LEVEL=debug`, or `LOG_LEVEL=silly` for very verbose logging.

### Tests

We aim to have sufficient test coverage for critical parts of the application and aren't aiming for 100% unit test coverage. All API endpoints and anything authentication related should be thoroughly tested.

To add new tests, write your tests with [Vitest](https://vitest.dev/) and add a file with `.test.ts` extension next to the tested code.

```shell
# To run all tests
make test

# To run backend tests in watch mode
make watch
```

Once the test database is created with `make test` you may individually run
frontend and backend tests directly with vitest:

```shell
# To run backend tests
yarn test:server

# To run a specific backend test in watch mode
yarn test path/to/file.test.ts --watch

# To run frontend tests
yarn test:app
```

### Migrations

Sequelize is used to create and run migrations, for example:

```shell
yarn db:create-migration --name my-migration
yarn db:migrate
yarn db:rollback
```

Or, to run migrations on test database:

```shell
yarn db:migrate --env test
```

</details>

## License

Notefy changes © 2026 Gokulakrishnan.

Notefy is based on Outline, copyright General Outline, Inc., and is [BSL 1.1 licensed](LICENSE) like it. You can use it for yourself or your own team. The license does not allow offering it to others as a commercial document service.
