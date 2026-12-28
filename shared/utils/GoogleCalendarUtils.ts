import queryString from "query-string";
import env from "../env";
import { integrationSettingsPath } from "./routeHelpers";

/** The cookie that ties a Google sign-in to the browser that started it. */
export const GoogleCalendarOAuthNonceCookie = "googleCalendarOAuthNonce";

export interface GoogleCalendarOAuthState {
  teamId: string;
  nonce: string;
  /** The collection to return to, its pages are added to Google Calendar. */
  collectionId?: string;
}

/** An event from the Google calendar of the current user. */
export interface GoogleCalendarEvent {
  id: string;
  /** The title, empty when the event has none. */
  title: string;
  /** An ISO date for an all-day event, otherwise a date with a time. */
  start: string;
  /** When the event ends. For all-day events this is the day after. */
  end: string;
  isAllDay: boolean;
  /** The page of the event in Google Calendar. */
  url: string;
}

export class GoogleCalendarUtils {
  /**
   * Reading events and managing only calendars that Notefy made itself, so that
   * the events of the user can never be changed.
   */
  public static oauthScopes = [
    "https://www.googleapis.com/auth/calendar.events.readonly",
    "https://www.googleapis.com/auth/calendar.app.created",
  ];

  private static authBaseUrl = "https://accounts.google.com/o/oauth2/v2/auth";

  /** The path of the settings page. */
  public static settingsUrl = integrationSettingsPath("google-calendar");

  /**
   * Reads the state that Google passes back.
   *
   * @param state the state from the URL.
   * @returns the state, or undefined if it is not valid.
   */
  public static parseState(
    state: string
  ): GoogleCalendarOAuthState | undefined {
    try {
      return JSON.parse(state);
    } catch {
      return undefined;
    }
  }

  /**
   * Returns the settings page with an error message.
   *
   * @param error the error code.
   * @returns the path.
   */
  public static errorUrl(error: string): string {
    return `${this.settingsUrl}?error=${encodeURIComponent(error)}`;
  }

  /**
   * Returns the address that Google sends the user back to.
   *
   * @param baseUrl the URL of the workspace.
   * @param params the query string to add, if any.
   * @returns the URL.
   */
  public static callbackUrl(baseUrl: string = env.URL, params?: string) {
    const url = `${baseUrl}/api/googleCalendar.callback`;
    return params ? `${url}?${params}` : url;
  }

  /**
   * Returns the Google page where the user gives access.
   *
   * @param state the state that Google passes back.
   * @returns the URL.
   */
  public static authUrl(state: GoogleCalendarOAuthState): string {
    return `${this.authBaseUrl}?${queryString.stringify({
      client_id: env.GOOGLE_CALENDAR_CLIENT_ID,
      redirect_uri: this.callbackUrl(),
      state: JSON.stringify(state),
      scope: this.oauthScopes.join(" "),
      response_type: "code",
      // Both are needed for Google to return a refresh token every time.
      access_type: "offline",
      prompt: "consent",
    })}`;
  }
}
