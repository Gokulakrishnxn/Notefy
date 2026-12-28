import type { IntegrationType } from "@shared/types";
import { IntegrationService } from "@shared/types";
import { Integration } from "@server/models";
import BaseProcessor from "@server/queues/processors/BaseProcessor";
import type { Event } from "@server/types";
import GoogleCalendarSyncTask from "../tasks/GoogleCalendarSyncTask";

/**
 * Sends pages to Google Calendar again when something changes that decides
 * which pages are there, their title or their date.
 */
export default class GoogleCalendarProcessor extends BaseProcessor {
  static applicableEvents: Event["name"][] = [
    "documents.create",
    "documents.publish",
    "documents.unpublish",
    "documents.update",
    "documents.title_change",
    "documents.move",
    "documents.archive",
    "documents.unarchive",
    "documents.delete",
    "documents.restore",
    "collections.update",
    "collections.archive",
    "collections.restore",
    "collections.delete",
    "collections.permission_changed",
    "collections.add_user",
    "collections.remove_user",
    "collections.add_group",
    "collections.remove_group",
    "groups.add_user",
    "groups.remove_user",
    "groups.delete",
    "users.demote",
  ];

  /**
   * Only queue events that can change a calendar, in workspaces where someone
   * connected one.
   *
   * @param event the event about to be queued.
   * @returns true if the event should be queued.
   */
  static async shouldQueue(event: Event): Promise<boolean> {
    // Editing the text of a page is by far the most common event.
    if (
      event.name === "documents.update" &&
      event.changes &&
      !("title" in event.changes.attributes) &&
      !("properties" in event.changes.attributes)
    ) {
      return false;
    }
    if (!event.teamId) {
      return false;
    }
    const integrations = await Integration.findEnabledByTeamIdAndService(
      event.teamId,
      IntegrationService.GoogleCalendar
    );
    return integrations.length > 0;
  }

  public async perform(event: Event) {
    const integrations = await Integration.findAll<
      Integration<IntegrationType.LinkedAccount>
    >({
      where: {
        teamId: event.teamId,
        service: IntegrationService.GoogleCalendar,
      },
    });
    const affected = this.affectedCollections(event);

    for (const integration of integrations) {
      const synced = integration.settings.googleCalendar?.collections ?? [];
      if (
        affected
          ? synced.some(({ id }) => affected.includes(id))
          : synced.length > 0
      ) {
        await new GoogleCalendarSyncTask().scheduleSoon(integration.id);
      }
    }
  }

  /**
   * Finds the collections that an event is about.
   *
   * @param event the event.
   * @returns the collection IDs, or undefined if it could be any.
   */
  private affectedCollections(event: Event): string[] | undefined {
    if (event.name === "documents.move") {
      return [event.collectionId, ...event.data.collectionIds];
    }

    // Unpublishing can take a page out of its collection.
    if (event.name === "documents.unpublish") {
      return undefined;
    }
    return "collectionId" in event && event.collectionId
      ? [event.collectionId]
      : undefined;
  }
}
