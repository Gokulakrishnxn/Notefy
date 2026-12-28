import type * as React from "react";
import { observer } from "mobx-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHistory, useParams } from "react-router-dom";
import styled from "styled-components";
import Icon from "@shared/components/Icon";
import { toError } from "@shared/utils/error";
import type Document from "~/models/Document";
import Button from "~/components/Button";
import Empty from "~/components/Empty";
import { DocumentIcon } from "~/components/Icons/DocumentIcon";
import PlaceholderList from "~/components/List/Placeholder";
import PaginatedList from "~/components/PaginatedList";
import Time from "~/components/Time";
import useCurrentUser from "~/hooks/useCurrentUser";
import usePersistedState from "~/hooks/usePersistedState";
import useStores from "~/hooks/useStores";
import { ViewSelect } from "~/scenes/Collection/components/ViewControls";
import Logger from "~/utils/Logger";
import { documentPath, homePath } from "~/utils/routeHelpers";
import { HomeRow, RowMeta, RowTitle, SectionHeader } from "./HomeRow";

/** The number of documents shown at first. */
const Limit = 5;

enum HomeTab {
  Updated = "",
  Viewed = "viewed",
  Popular = "popular",
  Edited = "edited",
}

const homeTabs = Object.values(HomeTab);

/** The latest documents on the home page, in an order that the user chooses. */
export const LatestDocuments = observer(function LatestDocuments() {
  const { t } = useTranslation();
  const { documents } = useStores();
  const history = useHistory();
  const { tab } = useParams<{ tab?: string }>();
  const { id: userId } = useCurrentUser();
  const [savedTab, setSavedTab] = usePersistedState<HomeTab>(
    "home-tab",
    HomeTab.Updated,
    { listen: false }
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [loadedTab, setLoadedTab] = useState<HomeTab>();
  const current = tab
    ? (homeTabs.find((value) => value === tab) ?? HomeTab.Updated)
    : homeTabs.includes(savedTab)
      ? savedTab
      : HomeTab.Updated;

  // The same request is used for the short and the full list.
  useEffect(() => {
    let isCurrent = true;
    const request =
      current === HomeTab.Viewed
        ? documents.fetchRecentlyViewed()
        : current === HomeTab.Popular
          ? documents.fetchPopular()
          : current === HomeTab.Edited
            ? documents.fetchOwned(ownedBy(userId))
            : documents.fetchRecentlyUpdated();
    request
      .catch((err) => Logger.error("Failed to load documents", toError(err)))
      .finally(() => {
        if (isCurrent) {
          setLoadedTab(current);
        }
      });
    return () => {
      isCurrent = false;
    };
  }, [documents, current, userId]);

  const items =
    current === HomeTab.Viewed
      ? documents.recentlyViewed
      : current === HomeTab.Popular
        ? documents.popular
        : current === HomeTab.Edited
          ? documents.editedByUser(userId)
          : documents.recentlyUpdated;

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const next =
      homeTabs.find((value) => value === event.target.value) ?? HomeTab.Updated;
    setSavedTab(next);
    setIsExpanded(false);
    history.push(next ? `${homePath()}/${next}` : homePath());
  };

  const empty = (
    <Empty>
      {current === HomeTab.Edited
        ? t("You haven’t edited any documents yet")
        : t("Documents with recent activity will appear here")}
    </Empty>
  );

  return (
    <section aria-labelledby="home-latest">
      <SectionHeader>
        <h2 id="home-latest">{t("Latest docs")}</h2>
        <ViewSelect
          aria-label={t("Show")}
          value={current}
          onChange={handleChange}
        >
          <option value={HomeTab.Updated}>{t("Recently updated")}</option>
          <option value={HomeTab.Viewed}>{t("Recently viewed")}</option>
          <option value={HomeTab.Popular}>{t("Popular")}</option>
          <option value={HomeTab.Edited}>{t("Edited by me")}</option>
        </ViewSelect>
      </SectionHeader>
      {isExpanded ? (
        <PaginatedList<Document>
          key={current}
          aria-label={t("Documents")}
          items={items}
          fetch={
            current === HomeTab.Viewed
              ? documents.fetchRecentlyViewed
              : current === HomeTab.Popular
                ? documents.fetchPopular
                : current === HomeTab.Edited
                  ? documents.fetchOwned
                  : documents.fetchRecentlyUpdated
          }
          options={current === HomeTab.Edited ? ownedBy(userId) : undefined}
          empty={empty}
          renderItem={renderDocument}
        />
      ) : items.length ? (
        <>
          {items.slice(0, Limit).map(renderDocument)}
          {items.length > Limit && (
            <ShowAll onClick={() => setIsExpanded(true)} neutral>
              {t("Show all")}
            </ShowAll>
          )}
        </>
      ) : loadedTab === current ? (
        empty
      ) : (
        <PlaceholderList count={Limit} />
      )}
    </section>
  );
});

const renderDocument = (document: Document) => (
  <DocumentRow key={document.id} document={document} />
);

const DocumentRow = observer(function DocumentRow({
  document,
}: {
  document: Document;
}) {
  const { t } = useTranslation();
  const { collection } = document;

  return (
    <HomeRow
      to={{
        pathname: documentPath(document),
        state: { title: document.displayTitle },
      }}
      picture={
        document.icon ? (
          <Icon
            value={document.icon}
            color={document.color ?? undefined}
            initial={document.initial}
            size={20}
          />
        ) : (
          <DocumentIcon empty={document.isEmpty} size={20} />
        )
      }
    >
      <RowTitle dir={document.dir}>{document.displayTitle}</RowTitle>
      <RowMeta>
        {t("Updated")} <Time dateTime={document.updatedAt} addSuffix />
        {collection && ` · ${collection.displayName}`}
      </RowMeta>
    </HomeRow>
  );
});

function ownedBy(userId: string) {
  return { filters: [{ field: "userId", operator: "eq", value: userId }] };
}

const ShowAll = styled(Button)`
  margin-top: 12px;
`;
