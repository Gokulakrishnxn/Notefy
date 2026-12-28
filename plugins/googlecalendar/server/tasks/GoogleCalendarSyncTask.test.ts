import { http, HttpResponse } from "msw";
import {
  IntegrationService,
  IntegrationType,
  PropertyType,
} from "@shared/types";
import {
  Integration,
  IntegrationAuthentication,
  type Collection,
  type User,
} from "@server/models";
import {
  buildCollection,
  buildDocument,
  buildUser,
} from "@server/test/factories";
import { server } from "@server/test/msw";
import type { SyncedCollection } from "../../shared/types";
import { uninstall } from "../uninstall";
import GoogleCalendarSyncTask from "./GoogleCalendarSyncTask";

const api = "https://www.googleapis.com/calendar/v3";

interface StoredEvent {
  id: string;
  summary: string;
  description?: string;
  start: { date: string };
  end: { date: string };
  isOwn?: boolean;
}

/** Stands in for Google, and counts the changes that are made. */
function mockGoogle() {
  const calendars = new Map<string, Map<string, StoredEvent>>();
  const deleted = new Set<string>();
  const state = { calendars, writes: 0, revoked: 0, status: 200 };
  const missing = () => new HttpResponse(null, { status: 404 });

  server.use(
    http.post(`${api}/calendars`, () => {
      const id = `calendar-${calendars.size + 1}`;
      calendars.set(id, new Map());
      return HttpResponse.json({ id });
    }),
    http.delete(`${api}/calendars/:id`, ({ params }) => {
      calendars.delete(String(params.id));
      return new HttpResponse(null, { status: 204 });
    }),
    http.get(`${api}/calendars/:id/events`, ({ params, request }) => {
      if (state.status !== 200) {
        return new HttpResponse(null, { status: state.status });
      }
      const events = calendars.get(String(params.id));
      const onlyPages = new URL(request.url).searchParams.has(
        "privateExtendedProperty"
      );
      return events
        ? HttpResponse.json({
            items: [...events.values()].filter(
              (event) => !onlyPages || !event.isOwn
            ),
          })
        : missing();
    }),
    http.put<{ id: string; event: string }, StoredEvent>(
      `${api}/calendars/:id/events/:event`,
      async ({ params, request }) => {
        const events = calendars.get(params.id);
        if (!events?.has(params.event) && !deleted.has(params.event)) {
          return missing();
        }
        state.writes++;
        events?.set(params.event, await request.json());
        return HttpResponse.json({});
      }
    ),
    http.post<{ id: string }, StoredEvent>(
      `${api}/calendars/:id/events`,
      async ({ params, request }) => {
        const event = await request.json();
        if (deleted.has(event.id)) {
          return new HttpResponse(null, { status: 409 });
        }
        state.writes++;
        calendars.get(params.id)?.set(event.id, event);
        return HttpResponse.json({});
      }
    ),
    http.delete(`${api}/calendars/:id/events/:event`, ({ params }) => {
      state.writes++;
      calendars.get(String(params.id))?.delete(String(params.event));
      deleted.add(String(params.event));
      return new HttpResponse(null, { status: 204 });
    }),
    http.post("https://oauth2.googleapis.com/revoke", () => {
      state.revoked++;
      return HttpResponse.json({});
    })
  );
  return state;
}

function buildDatabase(user: User, permission = undefined as null | undefined) {
  return buildCollection({
    userId: user.id,
    teamId: user.teamId,
    ...(permission === null ? { permission } : {}),
    propertySchema: [
      { id: "due", name: "Due", type: PropertyType.Date },
      { id: "release", name: "Release", type: PropertyType.Date },
    ],
  });
}

function buildPage(collection: Collection, user: User, date?: string) {
  return buildDocument({
    title: "Launch",
    teamId: user.teamId,
    userId: user.id,
    collectionId: collection.id,
    properties: date ? { due: date } : {},
  });
}

async function buildLinkedAccount(user: User, collections: SyncedCollection[]) {
  const authentication = await IntegrationAuthentication.create({
    service: IntegrationService.GoogleCalendar,
    userId: user.id,
    teamId: user.teamId,
    token: "token",
    refreshToken: "refresh",
  });
  return Integration.create<Integration<IntegrationType.LinkedAccount>>({
    service: IntegrationService.GoogleCalendar,
    type: IntegrationType.LinkedAccount,
    userId: user.id,
    teamId: user.teamId,
    authenticationId: authentication.id,
    settings: { googleCalendar: { account: "Work", collections } },
  });
}

const sync = (integration: Integration<IntegrationType.LinkedAccount>) =>
  new GoogleCalendarSyncTask().perform({ integrationId: integration.id });

describe("GoogleCalendarSyncTask", () => {
  it("adds pages with a date to a calendar of its own, once", async () => {
    const google = mockGoogle();
    const user = await buildUser();
    const collection = await buildDatabase(user);
    const page = await buildPage(collection, user, "2026-02-28");
    await buildPage(collection, user);
    const integration = await buildLinkedAccount(user, [{ id: collection.id }]);

    await sync(integration);
    await sync(integration);
    await integration.reload();

    const events = google.calendars.get("calendar-1");
    expect(integration.settings.googleCalendar?.calendarId).toEqual(
      "calendar-1"
    );
    expect(google.calendars.size).toEqual(1);
    expect(google.writes).toEqual(1);
    expect([...(events?.values() ?? [])]).toEqual([
      expect.objectContaining({
        id: page.id.replace(/-/g, ""),
        summary: "Launch",
        description: expect.stringContaining(page.path),
        start: { date: "2026-02-28" },
        end: { date: "2026-03-01" },
      }),
    ]);
  });

  it("follows changes, and restores a page that comes back", async () => {
    const google = mockGoogle();
    const user = await buildUser();
    const collection = await buildDatabase(user);
    const page = await buildPage(collection, user, "2026-02-01");
    const integration = await buildLinkedAccount(user, [{ id: collection.id }]);
    await sync(integration);

    const events = google.calendars.get("calendar-1");
    const id = page.id.replace(/-/g, "");
    page.title = "Release";
    page.properties = { due: "2026-02-05" };
    await page.save();
    await sync(integration);
    expect(events?.get(id)).toMatchObject({
      summary: "Release",
      start: { date: "2026-02-05" },
    });

    page.properties = {};
    await page.save();
    await sync(integration);
    expect(events?.size).toEqual(0);

    page.properties = { due: "2026-02-06" };
    await page.save();
    await sync(integration);
    expect(events?.get(id)?.start.date).toEqual("2026-02-06");
  });

  it("uses the date property that was chosen", async () => {
    const google = mockGoogle();
    const user = await buildUser();
    const collection = await buildDatabase(user);
    const page = await buildPage(collection, user, "2026-02-01");
    page.properties = { due: "2026-02-01", release: "2026-03-01" };
    await page.save();
    await sync(
      await buildLinkedAccount(user, [
        { id: collection.id, propertyId: "release" },
      ])
    );

    const [event] = [...(google.calendars.get("calendar-1")?.values() ?? [])];
    expect(event.start.date).toEqual("2026-03-01");
  });

  it("does not add pages from a private collection of someone else", async () => {
    const google = mockGoogle();
    const user = await buildUser();
    const owner = await buildUser({ teamId: user.teamId });
    const collection = await buildDatabase(owner, null);
    await buildPage(collection, owner, "2026-02-01");
    await sync(await buildLinkedAccount(user, [{ id: collection.id }]));

    expect(google.calendars.size).toEqual(0);
  });

  it("makes a new calendar when the user deleted it in Google", async () => {
    const google = mockGoogle();
    const user = await buildUser();
    const collection = await buildDatabase(user);
    await buildPage(collection, user, "2026-02-01");
    const integration = await buildLinkedAccount(user, [{ id: collection.id }]);
    integration.settings = {
      googleCalendar: {
        account: "Work",
        calendarId: "gone",
        collections: [{ id: collection.id }],
      },
    };
    await integration.save();
    await sync(integration);
    await integration.reload();

    expect(integration.settings.googleCalendar?.calendarId).toEqual(
      "calendar-1"
    );
    expect(google.calendars.get("calendar-1")?.size).toEqual(1);
  });

  it("stops without an error when access was withdrawn", async () => {
    const google = mockGoogle();
    const user = await buildUser();
    const collection = await buildDatabase(user);
    await buildPage(collection, user, "2026-02-01");
    const integration = await buildLinkedAccount(user, [{ id: collection.id }]);
    await sync(integration);

    google.status = 401;
    await expect(sync(integration)).resolves.toBeUndefined();
    google.status = 500;
    await expect(sync(integration)).rejects.toThrow("500");
  });

  it("only deletes the calendar on disconnect if the user added nothing", async () => {
    for (const hasOwnEvent of [true, false]) {
      const google = mockGoogle();
      const user = await buildUser();
      const collection = await buildDatabase(user);
      await buildPage(collection, user, "2026-02-01");
      const integration = await buildLinkedAccount(user, [
        { id: collection.id },
      ]);
      await sync(integration);
      await integration.reload();
      if (hasOwnEvent) {
        google.calendars.get("calendar-1")?.set("own", {
          id: "own",
          summary: "Mine",
          start: { date: "2026-02-01" },
          end: { date: "2026-02-02" },
          isOwn: true,
        });
      }
      await uninstall(integration);

      expect([...(google.calendars.get("calendar-1")?.keys() ?? [])]).toEqual(
        hasOwnEvent ? ["own"] : []
      );
      expect(google.calendars.has("calendar-1")).toEqual(hasOwnEvent);
      expect(google.revoked).toEqual(1);
    }
  });
});
