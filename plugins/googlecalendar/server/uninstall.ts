import { toError } from "@shared/utils/error";
import type { IntegrationType } from "@shared/types";
import { IntegrationService } from "@shared/types";
import Logger from "@server/logging/Logger";
import type { Integration } from "@server/models";
import { GoogleCalendar } from "./googleCalendar";

/**
 * Takes the pages out of Google Calendar and withdraws access when a user
 * disconnects.
 *
 * @param integration the linked account that was deleted.
 */
export async function uninstall(
  integration: Integration<IntegrationType.LinkedAccount>
) {
  if (integration.service !== IntegrationService.GoogleCalendar) {
    return;
  }

  const authentication = await integration.$get("authentication");
  if (!authentication) {
    return;
  }

  const calendarId = integration.settings.googleCalendar?.calendarId;
  try {
    if (calendarId) {
      const google = await GoogleCalendar.forAuthentication(authentication);
      for (const event of await google.pageEvents(calendarId)) {
        await google.deletePageEvent(calendarId, event.id);
      }

      // The user may have added events of their own, those are kept.
      if (!(await google.pageEvents(calendarId, false)).length) {
        await google.deleteCalendar(calendarId);
      }
    }
  } catch (err) {
    Logger.warn("Failed to remove pages from Google Calendar", toError(err));
  }

  try {
    await GoogleCalendar.revoke(
      authentication.refreshToken || authentication.token
    );
  } catch (err) {
    Logger.warn("Failed to revoke Google Calendar access", toError(err));
  }
}
