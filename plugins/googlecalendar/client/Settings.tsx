import { observer } from "mobx-react";
import { useCallback, useEffect } from "react";
import { Trans, useTranslation } from "react-i18next";
import { IntegrationService, IntegrationType } from "@shared/types";
import {
  GoogleCalendarOAuthNonceCookie,
  GoogleCalendarUtils,
} from "@shared/utils/GoogleCalendarUtils";
import type Integration from "~/models/Integration";
import { ConnectedButton } from "~/scenes/Settings/components/ConnectedButton";
import { IntegrationScene } from "~/scenes/Settings/components/IntegrationScene";
import Button from "~/components/Button";
import Heading from "~/components/Heading";
import List from "~/components/List";
import ListItem from "~/components/List/Item";
import Notice from "~/components/Notice";
import Text from "~/components/Text";
import Time from "~/components/Time";
import env from "~/env";
import useCurrentTeam from "~/hooks/useCurrentTeam";
import useCurrentUser from "~/hooks/useCurrentUser";
import useQuery from "~/hooks/useQuery";
import useStores from "~/hooks/useStores";
import { generateOAuthStateNonce } from "~/utils/oauth";
import { redirectTo } from "~/utils/urls";
import GoogleCalendarIcon from "./Icon";

function GoogleCalendar() {
  const { t } = useTranslation();
  const { integrations } = useStores();
  const user = useCurrentUser();
  const team = useCurrentTeam();
  const error = useQuery().get("error");
  const appName = env.APP_NAME;

  const integration = integrations.find({
    type: IntegrationType.LinkedAccount,
    service: IntegrationService.GoogleCalendar,
    userId: user.id,
  }) as Integration<IntegrationType.LinkedAccount> | undefined;

  useEffect(() => {
    void integrations.fetchAll.ifNeeded();
  }, [integrations]);

  const handleConnect = useCallback(() => {
    redirectTo(
      GoogleCalendarUtils.authUrl({
        teamId: team.id,
        nonce: generateOAuthStateNonce(GoogleCalendarOAuthNonceCookie),
      })
    );
  }, [team.id]);

  return (
    <IntegrationScene title="Google Calendar" icon={<GoogleCalendarIcon />}>
      <Heading>Google Calendar</Heading>

      {error === "access_denied" ? (
        <Notice>
          <Trans>
            Google Calendar was not connected because a permission is missing.
            Try again, and allow everything that Google asks.
          </Trans>
        </Notice>
      ) : error ? (
        <Notice>
          <Trans>
            Something went wrong while processing your request. Please try
            again.
          </Trans>
        </Notice>
      ) : null}

      <Text as="p">
        <Trans>
          See your events on the calendar of a collection, and add its pages
          with a date to Google Calendar. Everyone connects their own account,
          and only you can see your events. {{ appName }} cannot change events
          that are already in your calendar.
        </Trans>
      </Text>

      {!env.GOOGLE_CALENDAR_CLIENT_ID ? (
        <SetupSteps />
      ) : integration ? (
        <List>
          <ListItem
            small
            title={integration.settings?.googleCalendar?.account}
            subtitle={
              <>
                <Trans>Enabled on</Trans>{" "}
                <Time
                  dateTime={integration.createdAt}
                  relative={false}
                  format={{ en_US: "MMMM d, y" }}
                />
              </>
            }
            actions={
              <ConnectedButton
                onClick={integration.delete}
                confirmationMessage={t(
                  "Disconnecting will remove the pages that were added to your Google Calendar. Your own events are not changed. Are you sure?"
                )}
              />
            }
          />
        </List>
      ) : (
        <p>
          <Button onClick={handleConnect} icon={<GoogleCalendarIcon />} neutral>
            {t("Connect")}
          </Button>
        </p>
      )}
    </IntegrationScene>
  );
}

/** Explains how to get the keys that the server needs. */
function SetupSteps() {
  const { t } = useTranslation();
  const redirectUrl = GoogleCalendarUtils.callbackUrl();

  return (
    <>
      <Heading as="h2">{t("Set up")}</Heading>
      <Text as="p" type="secondary">
        <Trans>
          The connection needs a key from Google first. This is done once for
          the workspace.
        </Trans>
      </Text>
      <ol>
        <li>
          <Trans>
            In the Google Cloud console, create a project and enable the Google
            Calendar API.
          </Trans>
        </li>
        <li>
          <Trans>
            Create an OAuth client of the type Web application, with this
            redirect URL:
          </Trans>{" "}
          <Text as="span" selectable>
            <code>{redirectUrl}</code>
          </Text>
        </li>
        <li>
          <Trans>
            Set the client ID and secret on the server and restart it:
          </Trans>{" "}
          <Text as="span" selectable>
            <code>GOOGLE_CALENDAR_CLIENT_ID</code>,{" "}
            <code>GOOGLE_CALENDAR_CLIENT_SECRET</code>
          </Text>
        </li>
      </ol>
    </>
  );
}

export default observer(GoogleCalendar);
