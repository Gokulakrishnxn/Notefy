import { observer } from "mobx-react";
import { DocumentIcon, PlusIcon, SearchIcon } from "outline-icons";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { useHistory } from "react-router-dom";
import { toast } from "sonner";
import styled from "styled-components";
import { hover, s } from "@shared/styles";
import type { PropertyValues } from "@shared/types";
import { ProsemirrorDataHelper } from "@shared/utils/ProsemirrorDataHelper";
import { toISODate } from "@shared/utils/date";
import type Collection from "~/models/Collection";
import Button from "~/components/Button";
import PlaceholderList from "~/components/List/Placeholder";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { preloadEditor } from "~/routes/scenes";
import { documentPath } from "~/utils/routeHelpers";
import { EmptyView } from "../EmptyView";
import { CollectionTab } from "../Navigation";
import { COMPACT_VIEW_WIDTH } from "../ViewControls";
import { BoardLayout } from "./BoardLayout";
import { CalendarLayout } from "./CalendarLayout";
import { GalleryLayout } from "./GalleryLayout";
import { TableLayout } from "./TableLayout";
import { Toolbar } from "./Toolbar";
import { useDatabaseView } from "./useDatabaseView";

/** The collection tabs that show documents with their properties. */
export const databaseTabs = [
  CollectionTab.Table,
  CollectionTab.Board,
  CollectionTab.Gallery,
  CollectionTab.Calendar,
];

type Props = {
  /** The collection to show the documents of. */
  collection: Collection;
  /** The way to lay out the documents. */
  layout: CollectionTab;
  /** The element beside the tabs that holds the controls. */
  toolbar: HTMLElement | null;
};

/** Shows the top level documents of a collection as a database. */
export const Database = observer(function Database({
  collection,
  layout,
  toolbar,
}: Props) {
  const { t } = useTranslation();
  const history = useHistory();
  const { documents, users } = useStores();
  const can = usePolicy(collection);
  const database = useDatabaseView(collection);
  const [query, setQuery] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      try {
        await Promise.all([
          collection.fetchDocuments(),
          documents.fetchAll({
            collectionId: collection.id,
            parentDocumentId: null,
          }),
          users.fetchPage(),
        ]);
      } catch (_err) {
        toast.error(t("Couldn’t load the documents. Try again?"));
      } finally {
        if (isMounted) {
          setIsLoaded(true);
        }
      }
    }

    void fetchData();
    return () => {
      isMounted = false;
    };
  }, [collection, documents, users, t]);

  // The title of a new page only keeps focus when the editor is ready before it.
  useEffect(() => {
    if (can.createDocument) {
      preloadEditor();
    }
  }, [can.createDocument]);

  const handleCreate = useCallback(
    async (properties?: PropertyValues) => {
      try {
        const document = await documents.create(
          {
            collectionId: collection.id,
            title: "",
            data: ProsemirrorDataHelper.getEmpty(),
            properties,
          },
          { publish: true }
        );
        history.push(documentPath(document));
      } catch (_err) {
        toast.error(t("Couldn’t create the document. Try again?"));
      }
    },
    [collection.id, documents, history, t]
  );

  const all = documents.rootInCollection(collection.id);
  if (!isLoaded && !all.length) {
    return <PlaceholderList count={5} />;
  }

  const shown = database.apply(all, query);
  const onCreate = can.createDocument ? handleCreate : undefined;
  const props = { collection, database, documents: shown, onCreate };
  const { groupProperty, dateProperty, view } = database;
  const isBoard = layout === CollectionTab.Board;
  const isCalendar = layout === CollectionTab.Calendar;
  const isFiltered = !!query.trim() || !!view.filterOption;

  // These views explain what they need themselves.
  const needsSetup =
    (isBoard && !groupProperty) || (isCalendar && !dateProperty);

  // Columns and days still make sense without documents, unless a filter hides them.
  const isEmpty =
    !needsSetup && !shown.length && (isFiltered || (!isBoard && !isCalendar));

  // A new page would not show on the calendar without a date.
  const handleNew = () =>
    handleCreate(
      isCalendar && dateProperty
        ? { [dateProperty.id]: toISODate(new Date()) }
        : undefined
    );

  const handleClear = () => {
    setQuery("");
    database.update({ filterBy: undefined, filterOption: undefined });
  };

  return (
    <Wrapper>
      {toolbar &&
        createPortal(
          <Toolbar
            collection={collection}
            database={database}
            layout={layout}
            query={query}
            onQueryChange={setQuery}
            onCreate={can.createDocument ? handleNew : undefined}
          />,
          toolbar
        )}
      {isBoard ? (
        <BoardLayout {...props} />
      ) : layout === CollectionTab.Gallery ? (
        <GalleryLayout {...props} />
      ) : isCalendar ? (
        <CalendarLayout {...props} />
      ) : (
        <TableLayout {...props} />
      )}
      {isEmpty &&
        (isFiltered && all.length ? (
          <EmptyView icon={<SearchIcon />} title={t("No documents match")}>
            <Button onClick={handleClear} neutral>
              {t("Clear filters")}
            </Button>
          </EmptyView>
        ) : (
          <EmptyView
            icon={<DocumentIcon />}
            title={t("No pages yet")}
            description={t("Pages in this collection show up here.")}
          >
            {onCreate && (
              <Button icon={<PlusIcon />} onClick={handleNew} neutral>
                {t("New page")}
              </Button>
            )}
          </EmptyView>
        ))}
      {onCreate && layout === CollectionTab.Table && shown.length > 0 && (
        <NewRow type="button" onClick={handleNew}>
          <PlusIcon size={20} />
          {t("New page")}
        </NewRow>
      )}
    </Wrapper>
  );
});

const Wrapper = styled.div`
  padding: 4px 0 80px;
`;

const NewRow = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-height: 34px;
  padding: 0 7px;
  border: 0;
  border-radius: 6px;
  font-size: 14px;
  color: ${s("textTertiary")};
  background: none;
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("listItemHoverBackground")};
  }

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    min-height: 44px;
  }
`;
