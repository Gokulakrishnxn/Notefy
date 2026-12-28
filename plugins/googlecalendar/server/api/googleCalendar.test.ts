import { http, HttpResponse } from "msw";
import {
  IntegrationService,
  IntegrationType,
  PropertyType,
} from "@shared/types";
import { GoogleCalendarUtils } from "@shared/utils/GoogleCalendarUtils";
import {
  Integration,
  IntegrationAuthentication,
  type User,
} from "@server/models";
import {
  buildCollection,
  buildUser,
  buildViewer,
} from "@server/test/factories";
import { server as google } from "@server/test/msw";
import { getTestServer, mockTaskSchedule } from "@server/test/support";

const server = getTestServer();
const schedule = mockTaskSchedule();
const api = "https://www.googleapis.com/calendar/v3";

function mockSignIn(scope = GoogleCalendarUtils.oauthScopes.join(" ")) {
  google.use(
    http.post("https://oauth2.googleapis.com/token", () =>
      HttpResponse.json({
        access_token: "access",
        refresh_token: "refresh",
        expires_in: 3600,
        scope,
      })
    ),
    http.get(`${api}/calendars/primary/events`, () =>
      HttpResponse.json({ summary: "me@example.com" })
    )
  );
}

function callback(user: User, state: object, query = "code=123") {
  return server.get(
    `/api/googleCalendar.callback?state=${encodeURIComponent(
      JSON.stringify({ teamId: user.teamId, nonce: "nonce", ...state })
    )}&${query}`,
    user,
    {
      redirect: "manual",
      headers: { Cookie: "googleCalendarOAuthNonce=nonce" },
    }
  );
}

const find = (user: User) =>
  Integration.scope("withAuthentication").findOne<
    Integration<IntegrationType.LinkedAccount>
  >({
    where: { userId: user.id, service: IntegrationService.GoogleCalendar },
  });

async function buildLinkedAccount(user: User) {
  const authentication = await IntegrationAuthentication.create({
    service: IntegrationService.GoogleCalendar,
    userId: user.id,
    teamId: user.teamId,
    token: "token",
  });
  return Integration.create<Integration<IntegrationType.LinkedAccount>>({
    service: IntegrationService.GoogleCalendar,
    type: IntegrationType.LinkedAccount,
    userId: user.id,
    teamId: user.teamId,
    authenticationId: authentication.id,
    settings: { googleCalendar: { account: "me", collections: [] } },
  });
}

describe("#googleCalendar.callback", () => {
  it("rejects a sign-in that another browser started", async () => {
    const user = await buildUser();
    const res = await callback(user, { nonce: "other" });
    expect(res.status).toEqual(400);
    expect(await find(user)).toBeNull();
  });

  it("connects, returns to the collection and adds its pages", async () => {
    mockSignIn();
    const user = await buildUser();
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
    });
    const res = await callback(user, { collectionId: collection.id });
    const integration = await find(user);

    expect(res.status).toEqual(302);
    expect(res.headers.get("location")).toContain(
      `${collection.path}/calendar`
    );
    expect(integration?.authentication.token).toEqual("access");
    expect(integration?.settings.googleCalendar).toEqual({
      account: "me@example.com",
      collections: [{ id: collection.id }],
    });
    expect(schedule).toHaveBeenCalledTimes(1);
  });

  it("does not add a collection that the user cannot read", async () => {
    mockSignIn();
    const user = await buildUser();
    const owner = await buildUser({ teamId: user.teamId });
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: owner.id,
      permission: null,
    });
    const res = await callback(user, { collectionId: collection.id });

    expect(res.headers.get("location")).toContain("/settings/integrations");
    expect((await find(user))?.settings.googleCalendar?.collections).toEqual(
      []
    );
  });

  it("replaces the tokens when the user connects again", async () => {
    mockSignIn();
    const user = await buildUser();
    const before = await buildLinkedAccount(user);
    await callback(user, {});
    const after = await find(user);

    expect(after?.id).toEqual(before.id);
    expect(after?.authentication.token).toEqual("access");
    expect(after?.authentication.refreshToken).toEqual("refresh");
  });

  it("needs every permission", async () => {
    mockSignIn(GoogleCalendarUtils.oauthScopes[0]);
    const user = await buildUser();
    const res = await callback(user, {});
    expect(res.headers.get("location")).toContain("error=access_denied");
    expect(await find(user)).toBeNull();
  });

  it("does not connect viewers", async () => {
    mockSignIn();
    const user = await buildViewer();
    await callback(user, {});
    expect(await find(user)).toBeNull();
  });
});

describe("#googleCalendar.events", () => {
  const body = {
    from: "2026-02-01T00:00:00.000Z",
    to: "2026-03-15T00:00:00.000Z",
  };

  it("returns the events of the user", async () => {
    const user = await buildUser();
    await buildLinkedAccount(user);
    const htmlLink = "https://www.google.com/calendar/event?eid=1";
    google.use(
      http.get(`${api}/calendars/primary/events`, () =>
        HttpResponse.json({
          items: [
            {
              id: "1",
              summary: "Call",
              htmlLink,
              start: { dateTime: "2026-02-02T09:00:00+01:00" },
              end: { dateTime: "2026-02-02T10:00:00+01:00" },
            },
            {
              id: "2",
              htmlLink,
              start: { date: "2026-02-03" },
              end: { date: "2026-02-05" },
            },
            {
              id: "3",
              summary: "Declined",
              htmlLink,
              start: { date: "2026-02-03" },
              attendees: [{ self: true, responseStatus: "declined" }],
            },
            {
              id: "4",
              summary: "Bad link",
              htmlLink: "javascript:alert(1)",
              start: { date: "2026-02-03" },
            },
          ],
        })
      )
    );
    const res = await server.post("/api/googleCalendar.events", user, { body });
    const { data } = await res.json();

    expect(res.status).toEqual(200);
    expect(data.isExpired).toEqual(false);
    expect(data.events).toEqual([
      expect.objectContaining({ id: "1", title: "Call", isAllDay: false }),
      expect.objectContaining({
        id: "2",
        title: "",
        start: "2026-02-03",
        end: "2026-02-05",
        isAllDay: true,
      }),
    ]);
  });

  it("does not return the events of someone else", async () => {
    const owner = await buildUser();
    await buildLinkedAccount(owner);
    const user = await buildUser({ teamId: owner.teamId });
    const res = await server.post("/api/googleCalendar.events", user, { body });
    expect(res.status).toEqual(404);
  });

  it("tells when the user has to connect again", async () => {
    const user = await buildUser();
    await buildLinkedAccount(user);
    google.use(
      http.get(
        `${api}/calendars/primary/events`,
        () => new HttpResponse(null, { status: 401 })
      )
    );
    const res = await server.post("/api/googleCalendar.events", user, { body });
    expect((await res.json()).data).toEqual({ events: [], isExpired: true });
  });

  it("limits the period", async () => {
    const user = await buildUser();
    const res = await server.post("/api/googleCalendar.events", user, {
      body: { ...body, to: "2027-01-01T00:00:00.000Z" },
    });
    expect(res.status).toEqual(400);
  });
});

describe("#googleCalendar.update", () => {
  it("starts and stops adding the pages of a collection", async () => {
    const user = await buildUser();
    await buildLinkedAccount(user);
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: user.id,
      propertySchema: [{ id: "due", name: "Due", type: PropertyType.Date }],
    });
    const change = (enabled: boolean) =>
      server.post("/api/googleCalendar.update", user, {
        body: { collectionId: collection.id, enabled, propertyId: "due" },
      });

    const res = await change(true);
    const { data } = await res.json();
    expect(data.settings.googleCalendar.collections).toEqual([
      { id: collection.id, propertyId: "due" },
    ]);
    expect(schedule).toHaveBeenCalledTimes(1);

    await change(false);
    expect((await find(user))?.settings.googleCalendar?.collections).toEqual(
      []
    );
  });

  it("needs access to the collection", async () => {
    const user = await buildUser();
    await buildLinkedAccount(user);
    const owner = await buildUser({ teamId: user.teamId });
    const collection = await buildCollection({
      teamId: user.teamId,
      userId: owner.id,
      permission: null,
    });
    const res = await server.post("/api/googleCalendar.update", user, {
      body: { collectionId: collection.id, enabled: true },
    });
    expect(res.status).toEqual(403);
  });
});
