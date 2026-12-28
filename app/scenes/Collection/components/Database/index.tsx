import { observer } from "mobx-react";
import { PlusIcon } from "outline-icons";
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHistory } from "react-router-dom";
import { toast } from "sonner";
import styled from "styled-components";
import type { PropertyValues } from "@shared/types";
import { ProsemirrorDataHelper } from "@shared/utils/ProsemirrorDataHelper";
import type Collection from "~/models/Collection";
import Button from "~/components/Button";
import Empty from "~/components/Empty";
import PlaceholderList from "~/components/List/Placeholder";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { preloadEditor } from "~/routes/scenes";
import { documentPath } from "~/utils/routeHelpers";
import { CollectionTab } from "../Navigation";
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
};

/** Shows the top level documents of a collection as a database. */
export const Database = observer(function Database({
  collection,
  layout,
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

  return (
    <Wrapper>
      <Toolbar
        collection={collection}
        database={database}
        layout={layout}
        query={query}
        onQueryChange={setQuery}
      />
      {layout === CollectionTab.Board ? (
        <BoardLayout {...props} />
      ) : layout === CollectionTab.Gallery ? (
        <GalleryLayout {...props} />
      ) : layout === CollectionTab.Calendar ? (
        <CalendarLayout {...props} />
      ) : (
        <TableLayout {...props} />
      )}
      {!shown.length && layout !== CollectionTab.Calendar && (
        <Empty>
          {all.length
            ? t("No documents match")
            : t("This collection has no documents yet")}
        </Empty>
      )}
      {onCreate && layout !== CollectionTab.Board && (
        <NewButton
          icon={<PlusIcon />}
          onClick={() => handleCreate()}
          neutral
          borderOnHover
        >
          {t("New page")}
        </NewButton>
      )}
    </Wrapper>
  );
});

const Wrapper = styled.div`
  padding-bottom: 80px;
`;

const NewButton = styled(Button)`
  margin-top: 4px;
`;
