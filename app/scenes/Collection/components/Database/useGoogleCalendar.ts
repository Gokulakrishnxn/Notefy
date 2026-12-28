import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { IntegrationService, IntegrationType } from "@shared/types";
import {
  type GoogleCalendarEvent,
  GoogleCalendarOAuthNonceCookie,
  GoogleCalendarUtils,
} from "@shared/utils/GoogleCalendarUtils";
import type Collection from "~/models/Collection";
import type Integration from "~/models/Integration";
import env from "~/env";
import useCurrentTeam from "~/hooks/useCurrentTeam";
import useCurrentUser from "~/hooks/useCurrentUser";
import usePersistedState from "~/hooks/usePersistedState";
import useStores from "~/hooks/useStores";
import { client } from "~/utils/ApiClient";
import { generateOAuthStateNonce } from "~/utils/oauth";
import { redirectTo } from "~/utils/urls";

const noEvents: GoogleCalendarEvent[] = [];

/**
 * The Google Calendar of the current user, on the calendar of a collection.
 *
 * @param collection the collection.
 * @param from the start of the period to load events for, as a timestamp.
 * @param to the end of the period to load events for, as a timestamp.
 * @returns the events, the state of the connection and functions to change it.
 */
export function useGoogleCalendar(
  collection: Collection,
  from: number,
  to: number
) {
  const { t } = useTranslation();
  const { integrations } = useStores();
  const user = useCurrentUser();
  const team = useCurrentTeam();
  const [isShown, setIsShown] = usePersistedState<boolean>(
    "google-calendar-events",
    true
  );
  const [events, setEvents] = useState(noEvents);
  const [isExpired, setIsExpired] = useState(false);

  const isConfigured = !!env.GOOGLE_CALENDAR_CLIENT_ID;
  const integration = integrations.find({
    type: IntegrationType.LinkedAccount,
    service: IntegrationService.GoogleCalendar,
    userId: user.id,
  }) as Integration<IntegrationType.LinkedAccount> | undefined;
  const settings = isConfigured
    ? integration?.settings?.googleCalendar
    : undefined;
  const isConnected = !!settings;

  useEffect(() => {
    void integrations.fetchAll.ifNeeded();
  }, [integrations]);

  useEffect(() => {
    if (!isConnected) {
      return;
    }
    let isCurrent = true;

    async function fetchEvents() {
      try {
        const res = await client.post("/googleCalendar.events", {
          from: new Date(from).toISOString(),
          to: new Date(to).toISOString(),
        });
        if (isCurrent) {
          setEvents(res.data.events);
          setIsExpired(res.data.isExpired);
        }
      } catch (_err) {
        if (isCurrent) {
          setEvents(noEvents);
          toast.error(t("Couldn’t load your Google Calendar. Try again?"));
        }
      }
    }

    void fetchEvents();
    return () => {
      isCurrent = false;
    };
  }, [isConnected, from, to, t]);

  const connect = useCallback(() => {
    redirectTo(
      GoogleCalendarUtils.authUrl({
        teamId: team.id,
        nonce: generateOAuthStateNonce(GoogleCalendarOAuthNonceCookie),
        collectionId: collection.id,
      })
    );
  }, [collection.id, team.id]);

  const setSynced = useCallback(
    async (enabled: boolean, propertyId?: string) => {
      try {
        const res = await client.post("/googleCalendar.update", {
          collectionId: collection.id,
          enabled,
          propertyId,
        });
        integrations.add(res.data);
      } catch (_err) {
        toast.error(t("Couldn’t save the change. Try again?"));
      }
    },
    [collection.id, integrations, t]
  );

  return {
    /** Whether the user can connect, or see how to set the connection up. */
    isAvailable:
      !user.isGuest && !user.isViewer && (isConfigured || user.isAdmin),
    /** Whether the server has the keys that the connection needs. */
    isConfigured,
    isConnected,
    /** Whether Google no longer accepts the connection. */
    isExpired,
    /** The name of the account that is connected. */
    account: settings?.account,
    /** Whether pages in the collection are added to Google Calendar. */
    isSynced: !!settings?.collections.some(({ id }) => id === collection.id),
    /** Whether events are shown on this device. */
    isShown,
    events: isConnected && isShown ? events : noEvents,
    connect,
    setSynced,
    setIsShown,
  };
}

export type GoogleCalendarState = ReturnType<typeof useGoogleCalendar>;
