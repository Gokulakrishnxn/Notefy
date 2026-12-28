import { useCallback, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useHistory } from "react-router-dom";
import styled from "styled-components";
import { ellipsis, s } from "@shared/styles";
import { GoogleCalendarUtils } from "@shared/utils/GoogleCalendarUtils";
import Button from "~/components/Button";
import Switch from "~/components/Switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/primitives/Popover";
import env from "~/env";
import { COMPACT_VIEW_WIDTH } from "../ViewControls";
import type { GoogleCalendarState } from "./useGoogleCalendar";

type Props = {
  google: GoogleCalendarState;
  /** The property that places pages on the calendar, if there is one. */
  propertyId?: string;
};

/** Connects Google Calendar, or changes what is shared with it. */
export function GoogleCalendarButton({ google, propertyId }: Props) {
  const { t } = useTranslation();
  const history = useHistory();
  const [isSaving, setIsSaving] = useState(false);
  const { isConfigured, isConnected, isExpired, connect, setSynced } = google;

  const handleConnect = useCallback(() => {
    if (isConfigured) {
      connect();
      return;
    }
    history.push(GoogleCalendarUtils.settingsUrl);
  }, [connect, history, isConfigured]);

  const handleSyncedChange = useCallback(
    async (enabled: boolean) => {
      setIsSaving(true);
      await setSynced(enabled, propertyId);
      setIsSaving(false);
    },
    [propertyId, setSynced]
  );

  if (!google.isAvailable) {
    return null;
  }

  if (!isConnected) {
    return (
      <Button onClick={handleConnect} neutral borderOnHover>
        <LongLabel>{t("Connect Google Calendar")}</LongLabel>
        <ShortLabel aria-hidden>Google</ShortLabel>
      </Button>
    );
  }

  return (
    <Popover>
      <PopoverTrigger>
        <Button neutral borderOnHover aria-label="Google Calendar">
          <Status $isExpired={isExpired} aria-hidden />
          <LongLabel>Google Calendar</LongLabel>
          <ShortLabel aria-hidden>Google</ShortLabel>
        </Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Google Calendar" width={320} align="end">
        <Account>{google.account}</Account>
        {isExpired ? (
          <>
            <Hint>
              {t(
                "Google ended the connection. Connect again to see your events."
              )}
            </Hint>
            <Button onClick={connect}>{t("Connect again")}</Button>
          </>
        ) : (
          <>
            <Switch
              label={t("Show my events")}
              note={t("Only you can see them.")}
              checked={google.isShown}
              onChange={google.setIsShown}
            />
            <Switch
              label={t("Add pages to Google Calendar")}
              note={t(
                "Pages with a date in this collection show up in a calendar named {{ appName }}.",
                { appName: env.APP_NAME }
              )}
              checked={google.isSynced}
              disabled={isSaving}
              onChange={handleSyncedChange}
            />
          </>
        )}
        <Manage to={GoogleCalendarUtils.settingsUrl}>
          {t("Manage connection")}
        </Manage>
      </PopoverContent>
    </Popover>
  );
}

const LongLabel = styled.span`
  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    /* still read by screen readers */
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;

const ShortLabel = styled.span`
  display: none;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    display: inline;
  }
`;

const Status = styled.span<{ $isExpired: boolean }>`
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-inline-end: 6px;
  border-radius: 50%;
  background: ${(props) =>
    props.$isExpired ? props.theme.warning : props.theme.success};
`;

const Account = styled.div`
  ${ellipsis()}
  margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  color: ${s("text")};
`;

const Hint = styled.p`
  margin: 0 0 12px;
  font-size: 14px;
  color: ${s("textSecondary")};
`;

const Manage = styled(Link)`
  display: block;
  width: fit-content;
  margin-top: 8px;
  font-size: 13px;
  color: ${s("textTertiary")};

  &:hover {
    text-decoration: underline;
  }
`;
