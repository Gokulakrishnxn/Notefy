import { IntegrationService, PropertyType } from "@shared/types";
import type { IntegrationType } from "@shared/types";
import { Minute, Second } from "@shared/utils/time";
import env from "@server/env";
import Logger from "@server/logging/Logger";
import { Collection, Document, Integration, User } from "@server/models";
import { BaseTask, TaskPriority } from "@server/queues/tasks/base/BaseTask";
import { sequelize } from "@server/storage/database";
import { MutexLock } from "@server/utils/MutexLock";
import type { PageEvent } from "../googleCalendar";
import { GoogleCalendar, GoogleCalendarError } from "../googleCalendar";
import type { SyncedCollection } from "../../shared/types";

interface Props {
  /** The ID of the linked account. */
  integrationId: string;
}

/** The most pages that are added to the calendar of one user. */
const maxPages = 2000;

/** How long changes are gathered before they are sent to Google. */
const gatherTime = 10 * Second.ms;

/**
 * Makes the Notefy calendar of a user in Google the same as the pages in the
 * collections they chose. Comparing everything also covers pages that moved, and
 * collections that the user lost access to.
 */
export default class GoogleCalendarSyncTask extends BaseTask<Props> {
  /**
   * Schedules a sync shortly after now, once for all changes in the meantime.
   *
   * @param integrationId the ID of the linked account.
   */
  public async scheduleSoon(integrationId: string) {
    const slot = Math.floor(Date.now() / gatherTime);
    await this.scheduleOptional(
      { integrationId },
      {
        jobId: `google-calendar-sync-${integrationId}-${slot}`,
        delay: (slot + 1) * gatherTime - Date.now(),
      }
    );
  }

  public async perform({ integrationId }: Props) {
    await MutexLock.using(
      `google-calendar-sync:${integrationId}`,
      5 * Minute.ms,
      async () => {
        try {
          await this.sync(integrationId);
        } catch (err) {
          if (err instanceof GoogleCalendarError && err.isAuthentication) {
            // Trying again does not help until the user connects again.
            Logger.info("plugins", "Google Calendar access was withdrawn", {
              integrationId,
            });
            return;
          }
          throw err;
        }
      }
    );
  }

  private async sync(integrationId: string) {
    const integration = await Integration.scope("withAuthentication").findOne<
      Integration<IntegrationType.LinkedAccount>
    >({
      where: { id: integrationId, service: IntegrationService.GoogleCalendar },
    });
    const settings = integration?.settings.googleCalendar;
    if (!integration || !settings) {
      return;
    }

    const user = await User.findByPk(integration.userId);
    if (!user || user.isSuspended) {
      return;
    }

    const pages = await this.pages(user, settings.collections);
    if (!pages.length && !settings.calendarId) {
      return;
    }

    const google = await GoogleCalendar.forAuthentication(
      integration.authentication
    );
    let calendarId = settings.calendarId;
    let existing: Awaited<ReturnType<GoogleCalendar["pageEvents"]>> = [];

    if (calendarId) {
      try {
        existing = await google.pageEvents(calendarId);
      } catch (err) {
        if (!(err instanceof GoogleCalendarError) || !err.isMissing) {
          throw err;
        }

        // The user deleted the calendar in Google.
        calendarId = undefined;
      }
    }

    if (!calendarId) {
      if (!pages.length) {
        return;
      }
      calendarId = await google.createCalendar(env.APP_NAME);
      await this.saveCalendarId(integrationId, calendarId);
    }

    const current = new Map(existing.map((event) => [event.id, event]));
    for (const page of pages) {
      const event = current.get(page.id);
      current.delete(page.id);
      if (
        event?.summary !== page.title ||
        event.description !== page.url ||
        event.start?.date !== page.date
      ) {
        await google.savePageEvent(calendarId, page);
      }
    }
    for (const id of current.keys()) {
      await google.deletePageEvent(calendarId, id);
    }
  }

  /**
   * Finds the pages with a date, in the collections the user can still read.
   *
   * @param user the user.
   * @param synced the collections they chose.
   * @returns the pages as events.
   */
  private async pages(
    user: User,
    synced: SyncedCollection[]
  ): Promise<PageEvent[]> {
    // oxlint-disable-next-line access/no-direct-collection-ids -- The ids limit the chosen collections, whose pages the user can read.
    const readable = await user.collectionIds({ skipCache: true });
    const chosen = synced.filter(({ id }) => readable.includes(id));
    if (!chosen.length) {
      return [];
    }

    const collections = await Collection.unscoped().unsafeFindAll({
      attributes: ["id", "propertySchema"],
      where: {
        id: chosen.map(({ id }) => id),
        teamId: user.teamId,
        archivedAt: null,
      },
    });
    const propertyIds = new Map(
      collections.map(({ id, propertySchema }) => {
        const dates = (propertySchema ?? []).filter(
          ({ type }) => type === PropertyType.Date
        );
        const propertyId = chosen.find((item) => item.id === id)?.propertyId;
        return [
          id,
          (dates.find((property) => property.id === propertyId) ?? dates[0])
            ?.id,
        ];
      })
    );

    // Only top level documents are part of the database of a collection.
    const documents = await Document.unscoped().unsafeFindAll({
      attributes: [
        "id",
        "urlId",
        "title",
        "collectionId",
        "properties",
        "publishedAt",
        "archivedAt",
        "createdAt",
      ],
      where: {
        teamId: user.teamId,
        collectionId: collections.map(({ id }) => id),
        parentDocumentId: null,
        archivedAt: null,
      },
      order: [["createdAt", "DESC"]],
    });

    return documents
      .flatMap((document) => {
        const propertyId = propertyIds.get(document.collectionId ?? "");
        const date = propertyId ? document.properties?.[propertyId] : undefined;
        if (
          !document.publishedAt ||
          typeof date !== "string" ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date)
        ) {
          return [];
        }
        return {
          // Google allows the letters and digits that a UUID is made of.
          id: document.id.replace(/-/g, ""),
          title: document.title || "Untitled",
          date,
          url: `${env.URL}${document.path}`,
        };
      })
      .slice(0, maxPages);
  }

  private async saveCalendarId(integrationId: string, calendarId: string) {
    await sequelize.transaction(async (transaction) => {
      const integration = await Integration.findByPk<
        Integration<IntegrationType.LinkedAccount>
      >(integrationId, {
        transaction,
        lock: transaction.LOCK.NO_KEY_UPDATE,
      });
      const settings = integration?.settings.googleCalendar;
      if (!integration || !settings) {
        return;
      }
      integration.settings = {
        ...integration.settings,
        googleCalendar: { ...settings, calendarId },
      };
      await integration.save({ transaction });
    });
  }

  public get options() {
    return {
      ...super.options,
      attempts: 3,
      priority: TaskPriority.Background,
    };
  }
}
