import { observer } from "mobx-react";
import {
  ClockIcon,
  EditIcon,
  EyeIcon,
  ImportIcon,
  TextWrapIcon,
  UserIcon,
} from "outline-icons";
import type { ReactNode } from "react";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { ellipsis, s } from "@shared/styles";
import { stringToColor } from "@shared/utils/color";
import { toError } from "@shared/utils/error";
import { sanitizeUrl } from "@shared/utils/urls";
import type Document from "~/models/Document";
import { ProsemirrorHelper } from "~/models/helpers/ProsemirrorHelper";
import type { IAvatar } from "~/components/Avatar";
import { Avatar, AvatarSize } from "~/components/Avatar";
import Time from "~/components/Time";
import useStores from "~/hooks/useStores";
import { useTextStats } from "~/hooks/useTextStats";
import Logger from "~/utils/Logger";

type Props = {
  document: Document;
};

interface Person {
  id: string;
  name: string;
  role: string;
  avatar: IAvatar;
}

function Insights({ document }: Props) {
  const { t } = useTranslation();
  const { views } = useStores();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const { id, data, createdBy, updatedBy, sourceMetadata, insightsEnabled } =
    document;
  const sourceUrl = sanitizeUrl(sourceMetadata?.externalUrl);
  const source =
    document.sourceName ??
    (sourceMetadata?.fileName ? `“${sourceMetadata.fileName}”` : undefined);
  const importedCreator = sourceMetadata?.createdByName;
  const { words, readingTime } = useTextStats(
    useMemo(() => ProsemirrorHelper.toPlainText({ data }), [data])
  );
  const viewers = insightsEnabled ? views.inDocument(id).length : 0;

  // Move focus into the modal to account for lazy-loading
  useLayoutEffect(() => {
    wrapperRef.current?.focus();
  }, []);

  useEffect(() => {
    if (insightsEnabled) {
      views.fetchPage
        .ifNeeded({ documentId: id })
        .catch((err) => Logger.error("Failed to load views", toError(err)));
    }
  }, [views, id, insightsEnabled]);

  const people: Person[] = document.collaborators.map((user) => ({
    id: user.id,
    name: user.name,
    avatar: user,
    role:
      user.id === createdBy?.id
        ? importedCreator
          ? t("Imported")
          : t("Creator")
        : user.id === updatedBy?.id
          ? t("Last edited")
          : t("Previously edited"),
  }));
  if (importedCreator) {
    people.unshift({
      id: "imported",
      name: importedCreator,
      role: t("Creator"),
      avatar: {
        color: stringToColor(importedCreator),
        avatarUrl: null,
        initial: importedCreator[0],
      },
    });
  }

  const creatorName = importedCreator ?? createdBy?.name;

  return (
    <Wrapper ref={wrapperRef} tabIndex={-1}>
      <Properties>
        {creatorName && (
          <Property icon={<UserIcon size={20} />} label={t("Created by")}>
            {creatorName}
          </Property>
        )}
        <Property icon={<ClockIcon size={20} />} label={t("Created")}>
          <Time dateTime={document.createdAt} addSuffix />
        </Property>
        <Property icon={<EditIcon size={20} />} label={t("Last edited")}>
          <Time dateTime={document.updatedAt} addSuffix />
        </Property>
        {viewers > 0 && (
          <Property icon={<EyeIcon size={20} />} label={t("Viewed by")}>
            {viewers} {viewers === 1 ? t("person") : t("people")}
          </Property>
        )}
        <Property icon={<TextWrapIcon size={20} />} label={t("Length")}>
          {t("{{ number }} words", {
            count: words,
            number: words.toLocaleString(),
          })}
          {readingTime > 0 && (
            <Secondary>
              {t("{{ minutes }}m read", { minutes: readingTime })}
            </Secondary>
          )}
        </Property>
        {(source || sourceUrl) && (
          <Property
            icon={<ImportIcon size={20} />}
            label={source ? t("Imported from") : t("Source")}
          >
            {source}
            {sourceUrl && (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                {t("View original")}
              </a>
            )}
          </Property>
        )}
      </Properties>

      {people.length > 0 && (
        <section aria-labelledby="insights-contributors">
          <Heading id="insights-contributors">
            {t("Contributors")} <span>{people.length}</span>
          </Heading>
          <People>
            {people.map((person) => (
              <li key={person.id}>
                <Avatar model={person.avatar} size={AvatarSize.Medium} />
                <Name>{person.name}</Name>
                <Role>{person.role}</Role>
              </li>
            ))}
          </People>
        </section>
      )}
    </Wrapper>
  );
}

type PropertyProps = {
  icon: ReactNode;
  label: string;
  children: ReactNode;
};

function Property({ icon, label, children }: PropertyProps) {
  return (
    <PropertyRow>
      <dt>
        {icon}
        <span>{label}</span>
      </dt>
      <dd>{children}</dd>
    </PropertyRow>
  );
}

const Wrapper = styled.div`
  outline: none;
  font-size: 14px;
  line-height: 20px;
`;

const Properties = styled.dl`
  margin: 0;
`;

const PropertyRow = styled.div`
  display: grid;
  grid-template-columns: 140px minmax(0, 1fr);
  gap: 8px;
  padding: 6px 0;

  dt {
    display: flex;
    gap: 6px;
    min-width: 0;
    margin-inline-start: -2px;
    color: ${s("textTertiary")};

    svg {
      flex-shrink: 0;
    }
  }

  dd {
    display: flex;
    flex-wrap: wrap;
    column-gap: 8px;
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
    color: ${s("text")};
  }

  a {
    color: ${s("textSecondary")};
    text-decoration: underline;
    text-underline-offset: 2px;
  }
`;

const Secondary = styled.span`
  color: ${s("textTertiary")};
`;

const Heading = styled.h3`
  margin: 12px 0 4px;
  padding-top: 16px;
  border-top: 1px solid ${s("divider")};
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: ${s("textTertiary")};

  span {
    margin-inline-start: 4px;
    font-weight: 400;
  }
`;

const People = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 36px;
  }
`;

const Name = styled.span`
  ${ellipsis()}
  min-width: 0;
  color: ${s("text")};
`;

const Role = styled.span`
  flex-shrink: 0;
  margin-inline-start: auto;
  font-size: 13px;
  color: ${s("textTertiary")};
`;

export default observer(Insights);
