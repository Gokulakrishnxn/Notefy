import { z } from "zod";
import type { GoogleCalendarEvent } from "@shared/utils/GoogleCalendarUtils";
import { GoogleCalendarUtils } from "@shared/utils/GoogleCalendarUtils";
import { Second } from "@shared/utils/time";
import type { IntegrationAuthentication } from "@server/models";
import fetch from "@server/utils/fetch";
import env from "./env";

const tokenUrl = "https://oauth2.googleapis.com/token";
const revokeUrl = "https://oauth2.googleapis.com/revoke";
const apiUrl = "https://www.googleapis.com/calendar/v3";

/** The most pages of results to read for one request. */
const maxPages = 10;

const TokenSchema = z.object({
  access_token: z.string(),
  refresh_token: z.string().optional(),
  expires_in: z.number(),
  scope: z.string().default(""),
});

const TimeSchema = z.object({
  date: z.string().optional(),
  dateTime: z.string().optional(),
});

const EventSchema = z.object({
  id: z.string(),
  status: z.string().optional(),
  summary: z.string().optional(),
  description: z.string().optional(),
  htmlLink: z.string().optional(),
  eventType: z.string().optional(),
  start: TimeSchema.optional(),
  end: TimeSchema.optional(),
  attendees: z
    .array(
      z.object({
        self: z.boolean().optional(),
        responseStatus: z.string().optional(),
      })
    )
    .optional(),
});

const EventsSchema = z.object({
  summary: z.string().optional(),
  items: z.array(EventSchema).default([]),
  nextPageToken: z.string().optional(),
});

type Event = z.infer<typeof EventSchema>;

/** A page as it is written to the calendar that Notefy created. */
export interface PageEvent {
  /** The ID of the event, made from the ID of the document. */
  id: string;
  title: string;
  /** The day as an ISO date. */
  date: string;
  /** The URL of the page. */
  url: string;
}

/** An error response from Google. */
export class GoogleCalendarError extends Error {
  constructor(public status: number) {
    super(`Google Calendar responded with status ${status}`);
  }

  /** Whether the user has to connect the account again. */
  public get isAuthentication() {
    return this.status === 401;
  }

  /** Whether the calendar or event does not exist. */
  public get isMissing() {
    return this.status === 404 || this.status === 410;
  }
}

/** A client for the calendar of one user. */
export class GoogleCalendar {
  /**
   * Exchanges the code from a sign-in for tokens.
   *
   * @param code the code from Google.
   * @returns the tokens.
   */
  public static oauthAccess(code: string) {
    return this.requestToken({
      code,
      redirect_uri: GoogleCalendarUtils.callbackUrl(),
      grant_type: "authorization_code",
    });
  }

  /**
   * Creates a client, with a new access token if the current one expires soon.
   *
   * @param authentication the tokens of the user.
   * @returns the client.
   */
  public static async forAuthentication(
    authentication: IntegrationAuthentication
  ) {
    return new GoogleCalendar(
      await authentication.refreshTokenIfNeeded((refreshToken) =>
        this.requestToken({
          refresh_token: refreshToken,
          grant_type: "refresh_token",
        })
      )
    );
  }

  /**
   * Withdraws the access that the user gave.
   *
   * @param token the refresh or access token.
   */
  public static async revoke(token: string) {
    await fetch(revokeUrl, {
      method: "POST",
      body: new URLSearchParams({ token }),
      timeout: 10 * Second.ms,
    });
  }

  constructor(private accessToken: string) {}

  /**
   * Returns the name of the main calendar, which is the email address of the
   * user unless they changed it.
   *
   * @returns the name.
   */
  public async accountName(): Promise<string> {
    const res = await this.request("GET", "/calendars/primary/events", {
      maxResults: "1",
      fields: "summary",
    });
    return EventsSchema.parse(res).summary ?? "Google Calendar";
  }

  /**
   * Returns the events in the main calendar of the user.
   *
   * @param from the start of the period.
   * @param to the end of the period.
   * @returns the events by start time, without those the user declined.
   */
  public async events(from: Date, to: Date): Promise<GoogleCalendarEvent[]> {
    const items = await this.list("primary", {
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      singleEvents: "true",
      orderBy: "startTime",
      fields:
        "nextPageToken,items(id,status,summary,htmlLink,eventType,start,end,attendees(self,responseStatus))",
    });

    return items.flatMap((item) => {
      const start = item.start?.date ?? item.start?.dateTime;
      const isDeclined = item.attendees?.some(
        (attendee) => attendee.self && attendee.responseStatus === "declined"
      );
      if (
        !start ||
        isDeclined ||
        item.status === "cancelled" ||
        item.eventType === "workingLocation" ||
        !item.htmlLink?.startsWith("https://")
      ) {
        return [];
      }
      return {
        id: item.id,
        title: item.summary ?? "",
        start,
        end: item.end?.date ?? item.end?.dateTime ?? start,
        isAllDay: !!item.start?.date,
        url: item.htmlLink,
      };
    });
  }

  /**
   * Creates a calendar for pages, beside the ones the user has.
   *
   * @param name the name of the calendar.
   * @returns the ID of the calendar.
   */
  public async createCalendar(name: string): Promise<string> {
    const res = await this.request("POST", "/calendars", {}, { summary: name });
    return z.object({ id: z.string() }).parse(res).id;
  }

  /**
   * Deletes a calendar that Notefy created.
   *
   * @param calendarId the ID of the calendar.
   */
  public async deleteCalendar(calendarId: string) {
    await this.request(
      "DELETE",
      `/calendars/${encodeURIComponent(calendarId)}`
    );
  }

  /**
   * Returns the events in a calendar that Notefy created.
   *
   * @param calendarId the ID of the calendar.
   * @param onlyPages whether to leave out events that the user added.
   * @returns the events.
   */
  public pageEvents(calendarId: string, onlyPages = true): Promise<Event[]> {
    return this.list(calendarId, {
      ...(onlyPages ? { privateExtendedProperty: "notefy=page" } : {}),
      fields: "nextPageToken,items(id,summary,description,start,end)",
    });
  }

  /**
   * Adds or changes the event of a page. An event that was deleted before is
   * restored, because Google keeps its ID.
   *
   * @param calendarId the ID of the calendar.
   * @param event the event.
   */
  public async savePageEvent(calendarId: string, event: PageEvent) {
    const path = `/calendars/${encodeURIComponent(calendarId)}/events`;
    const next = new Date(`${event.date}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 1);

    const body = {
      id: event.id,
      status: "confirmed",
      summary: event.title,
      description: event.url,
      start: { date: event.date },
      end: { date: next.toISOString().slice(0, 10) },
      // A page on a day does not make the user busy, or remind them.
      transparency: "transparent",
      reminders: { useDefault: false },
      extendedProperties: { private: { notefy: "page" } },
    };

    try {
      await this.request("PUT", `${path}/${event.id}`, {}, body);
    } catch (err) {
      if (!(err instanceof GoogleCalendarError) || !err.isMissing) {
        throw err;
      }
      await this.request("POST", path, {}, body);
    }
  }

  /**
   * Removes an event from a calendar that Notefy created.
   *
   * @param calendarId the ID of the calendar.
   * @param eventId the ID of the event.
   */
  public async deletePageEvent(calendarId: string, eventId: string) {
    try {
      await this.request(
        "DELETE",
        `/calendars/${encodeURIComponent(calendarId)}/events/${encodeURIComponent(eventId)}`
      );
    } catch (err) {
      if (!(err instanceof GoogleCalendarError) || !err.isMissing) {
        throw err;
      }
    }
  }

  private static async requestToken(params: Record<string, string>) {
    const res = await fetch(tokenUrl, {
      method: "POST",
      headers: { Accept: "application/json" },
      body: new URLSearchParams({
        ...params,
        client_id: env.GOOGLE_CALENDAR_CLIENT_ID ?? "",
        client_secret: env.GOOGLE_CALENDAR_CLIENT_SECRET ?? "",
      }),
      timeout: 10 * Second.ms,
    });
    if (!res.ok) {
      throw new GoogleCalendarError(res.status);
    }
    return TokenSchema.parse(await res.json());
  }

  private async list(calendarId: string, params: Record<string, string>) {
    const items: Event[] = [];
    let pageToken: string | undefined;

    for (let page = 0; page < maxPages; page++) {
      const res = EventsSchema.parse(
        await this.request(
          "GET",
          `/calendars/${encodeURIComponent(calendarId)}/events`,
          { ...params, maxResults: "250", ...(pageToken ? { pageToken } : {}) }
        )
      );
      items.push(...res.items);
      pageToken = res.nextPageToken;
      if (!pageToken) {
        break;
      }
    }
    return items;
  }

  private async request(
    method: "GET" | "POST" | "PUT" | "DELETE",
    path: string,
    params: Record<string, string> = {},
    body?: object
  ): Promise<unknown> {
    const query = new URLSearchParams(params).toString();
    const res = await fetch(`${apiUrl}${path}${query ? `?${query}` : ""}`, {
      method,
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${this.accessToken}`,
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      timeout: 10 * Second.ms,
    });
    if (!res.ok) {
      throw new GoogleCalendarError(res.status);
    }
    return res.status === 204 ? undefined : res.json();
  }
}
