# Notefy

A calm workspace for notes, documents and tasks. Notefy is a modified version of [Outline](https://github.com/outline/outline) with a new interface, page properties with colored statuses, and table, board, gallery and calendar views of a collection. It is made for documenting apps: name an app and Notefy creates pages for its requirements, architecture, API, decisions, guides, runbook and release notes.

# Run it on your computer

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker with the Compose plugin, and about 8 GB of memory for the first build. From this folder:

```shell
docker compose -f docker-compose.local.yml up --build
```

Then open <http://localhost:3000> and create your workspace. The first build takes a while, later starts are quick.

- **Sign in again** with your email address. No email is sent, it shows up on <http://localhost:8025>.
- **Stop** with `Ctrl+C`. Your notes are kept.
- **Use another port** if 3000 is taken, with `NOTEFY_PORT=3005` before the command.

This setup is for your computer only. To host Notefy for a team, follow the [hosting documentation](https://docs.getoutline.com/s/hosting/) of Outline and set your own secrets.

# Development

Notefy keeps the development setup of Outline, which has a short guide for [setting up a development environment](https://docs.getoutline.com/s/hosting/doc/local-development-5hEhFRXow7).

## Architecture

If you're interested in learning more about the codebase
please refer to the [architecture document](docs/ARCHITECTURE.md) first for a high level overview of how the application is put together.

## Debugging

In development Notefy outputs simple logging to the console, prefixed by categories. In production it outputs JSON logs, these can be easily parsed by your preferred log ingestion pipeline.

HTTP logging is disabled by default, but can be enabled by setting the `DEBUG=http` environment variable. logging
can be enabled for all categories by setting `DEBUG=*` or for specific categories such as `DEBUG=database` and `LOG_LEVEL=debug`, or `LOG_LEVEL=silly` for very verbose logging.

## Tests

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

## Migrations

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

# License

Notefy changes © 2026 Gokulakrishnan.

Notefy is based on Outline, copyright General Outline, Inc., and is [BSL 1.1 licensed](LICENSE) like it. You can use it for yourself or your own team. The license does not allow offering it to others as a commercial document service.
