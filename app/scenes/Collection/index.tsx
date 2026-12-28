import { observer } from "mobx-react";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import {
  useParams,
  Switch,
  Route,
  useHistory,
  useRouteMatch,
  useLocation,
  Redirect,
} from "react-router-dom";
import styled from "styled-components";
import { toError } from "@shared/utils/error";
import { s } from "@shared/styles";
import { StatusFilter } from "@shared/types";
import type Collection from "~/models/Collection";
import type DocumentsStore from "~/stores/DocumentsStore";
import CenteredContent from "~/components/CenteredContent";
import { CollectionBreadcrumb } from "~/components/CollectionBreadcrumb";
import Heading from "~/components/Heading";
import PlaceholderList from "~/components/List/Placeholder";
import PaginatedDocumentList from "~/components/PaginatedDocumentList";
import PinnedDocuments from "~/components/PinnedDocuments";
import PlaceholderText from "~/components/PlaceholderText";
import Scene from "~/components/Scene";
import { TabsActions } from "~/components/Tabs";
import { editCollection } from "~/actions/definitions/collections";
import useCommandBarActions from "~/hooks/useCommandBarActions";
import { useTrackLastVisitedPath } from "~/hooks/useLastVisitedPath";
import { useLocationSidebarContext } from "~/hooks/useLocationSidebarContext";
import { usePinnedDocuments } from "~/hooks/usePinnedDocuments";
import { useComputed } from "~/hooks/useComputed";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import Logger from "~/utils/Logger";
import { NotFoundError } from "~/utils/errors";
import {
  collectionEditPath,
  collectionPath,
  matchCollectionEdit,
  updateCollectionPath,
} from "~/utils/routeHelpers";
import Error404 from "../Errors/Error404";
import Actions from "./components/Actions";
import DropToImport from "./components/DropToImport";
import Empty from "./components/Empty";
import MembershipPreview from "./components/MembershipPreview";
import { Database, databaseTabs } from "./components/Database";
import { EnvFiles } from "./components/EnvFiles";
import { EnvFileForm } from "./components/EnvFiles/EnvFileForm";
import { ListToolbar } from "./components/ListToolbar";
import Navigation, { CollectionTab, listTabs } from "./components/Navigation";
import Notices from "./components/Notices";
import Overview from "./components/Overview";
import { CollectionMeta } from "./components/CollectionMeta";
import { Header } from "./components/Header";
import { COLLECTION_WIDTH } from "./constants";
import usePersistedState from "~/hooks/usePersistedState";
import useCurrentUser from "~/hooks/useCurrentUser";
import { ProsemirrorDataHelper } from "@shared/utils/ProsemirrorDataHelper";

const CollectionScene = observer(function CollectionScene_() {
  const params = useParams<{ collectionSlug?: string }>();
  const history = useHistory();
  const match = useRouteMatch();
  const location = useLocation();
  const user = useCurrentUser();
  const { t } = useTranslation();
  const { dialogs, documents, collections, envFiles, shares, ui } = useStores();
  const [error, setError] = useState<Error | undefined>();
  const [toolbar, setToolbar] = useState<HTMLElement | null>(null);
  const currentPath = location.pathname;
  useTrackLastVisitedPath(currentPath);
  const sidebarContext = useLocationSidebarContext();
  const isEditRoute = match.path === matchCollectionEdit;

  const id = params.collectionSlug || "";
  const urlId = id.split("-").pop() ?? "";

  const collection = collections.get(id);
  const can = usePolicy(collection);
  const hasDescription = collection?.data
    ? !ProsemirrorDataHelper.isEmpty(collection.data)
    : false;

  const { pins, count } = usePinnedDocuments(urlId, collection?.id);

  const [collectionTab, setCollectionTab] = usePersistedState<CollectionTab>(
    `collection-tab:${collection?.id}`,
    hasDescription ? CollectionTab.Overview : CollectionTab.Recent,
    {
      listen: false,
    }
  );

  useEffect(() => {
    if (collection?.name) {
      const canonicalUrl = updateCollectionPath(match.url, collection);

      if (match.url !== canonicalUrl) {
        history.replace(canonicalUrl, history.location.state);
      }
    }
  }, [collection, collection?.name, history, id, match.url]);

  useEffect(() => {
    if (collection && !collection.isPersonal) {
      ui.setActiveCollection(collection.id);
    }

    return () => ui.setActiveCollection(undefined);
  }, [ui, collection]);

  useEffect(() => {
    async function fetchData() {
      try {
        setError(undefined);
        await collections.fetch(id);
      } catch (err) {
        setError(toError(err));
      }
    }

    void fetchData();
    // Fetched once on mount, the slug in `id` also changes when the collection
    // is renamed which must not trigger a refetch.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (collection) {
      shares.fetchOne({ collectionId: collection.id }).catch((err) => {
        if (!(err instanceof NotFoundError)) {
          throw err;
        }
      });
    }
  }, [shares, collection]);

  const collectionId = collection?.id;
  const canManageEnvs = can.manageEnvFiles;
  useEffect(() => {
    if (collectionId && canManageEnvs) {
      envFiles
        .fetchInCollection(collectionId)
        .catch((err) => Logger.error("Failed to load env files", toError(err)));
    }
  }, [envFiles, collectionId, canManageEnvs]);

  const hasEnvs = useComputed(
    () => !!collectionId && envFiles.inCollection(collectionId).length > 0,
    [envFiles, collectionId]
  );

  useCommandBarActions([editCollection], [ui.activeCollectionId ?? "none"]);

  if (!collection && error) {
    return <Error404 />;
  }
  if (!collection) {
    return <Loading />;
  }

  // A personal collection is only shown in the sidebar, it has no page.
  if (collection.isPersonal) {
    return <Error404 />;
  }

  const tabParam = currentPath.split("/").pop();
  const layout =
    databaseTabs.find((tab) => tab === tabParam) ?? CollectionTab.Table;
  const listTab = listTabs.find((tab) => tab === tabParam);

  const showOverview = can.update || hasDescription;

  const handleAddEnv = () => {
    setCollectionTab(CollectionTab.Envs);
    if (tabParam !== CollectionTab.Envs) {
      history.push({
        pathname: collectionPath(collection, CollectionTab.Envs),
        state: { sidebarContext },
      });
    }
    dialogs.openModal({
      title: t("Add env file"),
      content: <EnvFileForm collection={collection} />,
    });
  };

  return (
    <Scene
      centered={false}
      textTitle={collection.displayName}
      left={<CollectionBreadcrumb collection={collection} />}
      title={null}
      actions={
        <>
          {!collection.isPersonal && (
            <MembershipPreview collection={collection} />
          )}
          <Actions
            collection={collection}
            isEditing={isEditRoute}
            sidebarContext={sidebarContext}
          />
        </>
      }
    >
      <DropToImport
        accept={documents.importFileTypesAccept}
        disabled={!can.createDocument}
        collectionId={collection.id}
      >
        <CenteredContent maxWidth={COLLECTION_WIDTH} withStickyHeader>
          <Notices collection={collection} />
          <Header
            collection={collection}
            isEditing={isEditRoute || !user?.separateEditMode}
          />
          <CollectionMeta collection={collection} />

          <PinnedDocuments
            pins={pins}
            placeholderCount={count}
            collapseKey={collection.id}
          />

          <Content>
            <Navigation
              collection={collection}
              onChangeTab={setCollectionTab}
              showOverview={showOverview}
              sidebarContext={sidebarContext}
              listTab={listTab}
              showEnvs={
                canManageEnvs && (hasEnvs || tabParam === CollectionTab.Envs)
              }
              onAddEnv={canManageEnvs ? handleAddEnv : undefined}
              actions={<TabsActions ref={setToolbar} />}
            />
            {toolbar &&
              listTab &&
              !collection.isArchived &&
              createPortal(
                <ListToolbar
                  collection={collection}
                  tab={listTab}
                  onChangeTab={setCollectionTab}
                  sidebarContext={sidebarContext}
                />,
                toolbar
              )}
            <Switch>
              <Route path={collectionPath(collection)} exact>
                <Redirect
                  to={{
                    pathname: collectionPath(collection!, collectionTab),
                    state: { sidebarContext },
                  }}
                />
              </Route>
              <Route
                path={[
                  collectionPath(collection, CollectionTab.Overview),
                  collectionEditPath(collection),
                ]}
              >
                {showOverview ? (
                  <Overview
                    collection={collection}
                    readOnly={
                      !can.update || (!isEditRoute && !!user?.separateEditMode)
                    }
                  />
                ) : (
                  <Redirect
                    to={{
                      pathname: collectionPath(
                        collection,
                        CollectionTab.Recent
                      ),
                      state: { sidebarContext },
                    }}
                  />
                )}
              </Route>
              {!collection.isArchived && (
                <Route
                  path={databaseTabs.map((tab) =>
                    collectionPath(collection, tab)
                  )}
                >
                  <Database
                    collection={collection}
                    layout={layout}
                    toolbar={toolbar}
                  />
                </Route>
              )}
              <Route path={collectionPath(collection, CollectionTab.Envs)}>
                {canManageEnvs ? (
                  <EnvFiles collection={collection} onAdd={handleAddEnv} />
                ) : canManageEnvs === false ? (
                  <Redirect
                    to={{
                      pathname: collectionPath(
                        collection,
                        CollectionTab.Recent
                      ),
                      state: { sidebarContext },
                    }}
                  />
                ) : null}
              </Route>
              {collection.isEmpty ? (
                <Empty collection={collection} />
              ) : !collection.isArchived ? (
                <>
                  <Route
                    path={collectionPath(
                      collection,
                      CollectionTab.Alphabetical
                    )}
                  >
                    <PaginatedDocumentList
                      key="alphabetical"
                      documents={documents.alphabeticalInCollection(
                        collection.id
                      )}
                      fetch={documents.fetchAlphabetical}
                      options={{
                        collectionId: collection.id,
                      }}
                    />
                  </Route>
                  <Route path={collectionPath(collection, CollectionTab.Old)}>
                    <PaginatedDocumentList
                      key="old"
                      documents={documents.leastRecentlyUpdatedInCollection(
                        collection.id
                      )}
                      fetch={documents.fetchLeastRecentlyUpdated}
                      options={{
                        collectionId: collection.id,
                      }}
                    />
                  </Route>
                  <Route
                    path={collectionPath(collection, CollectionTab.Published)}
                  >
                    <PaginatedDocumentList
                      key="published"
                      documents={documents.recentlyPublishedInCollection(
                        collection.id
                      )}
                      fetch={documents.fetchRecentlyPublished}
                      options={{
                        collectionId: collection.id,
                      }}
                      showPublished
                    />
                  </Route>
                  <Route
                    path={collectionPath(collection, CollectionTab.Updated)}
                  >
                    <PaginatedDocumentList
                      key="updated"
                      documents={documents.recentlyUpdatedInCollection(
                        collection.id
                      )}
                      fetch={documents.fetchRecentlyUpdated}
                      options={{
                        collectionId: collection.id,
                      }}
                    />
                  </Route>
                  <Route
                    path={collectionPath(collection, CollectionTab.Popular)}
                  >
                    <PaginatedDocumentList
                      key="popular"
                      documents={documents.popularInCollection(collection.id)}
                      fetch={documents.fetchPopular}
                      options={{
                        collectionId: collection.id,
                      }}
                    />
                  </Route>
                  <Route
                    path={collectionPath(collection, CollectionTab.Recent)}
                    exact
                  >
                    <RecentDocuments
                      collection={collection}
                      documents={documents}
                    />
                  </Route>
                </>
              ) : (
                <Route
                  path={collectionPath(collection, CollectionTab.Recent)}
                  exact
                >
                  <PaginatedDocumentList
                    documents={documents.archivedInCollection(collection.id)}
                    fetch={documents.fetchPage}
                    options={{
                      collectionId: collection.id,
                      parentDocumentId: null,
                      sort: collection.sort.field,
                      direction: collection.sort.direction,
                      statusFilter: [StatusFilter.Archived],
                    }}
                    showParentDocuments
                  />
                </Route>
              )}
            </Switch>
          </Content>
        </CenteredContent>
      </DropToImport>
    </Scene>
  );
});

const Loading = () => (
  <CenteredContent maxWidth={COLLECTION_WIDTH}>
    <Heading>
      <PlaceholderText height={35} />
    </Heading>
    <PlaceholderList count={5} />
  </CenteredContent>
);

const KeyedCollection = () => {
  const params = useParams<{ id?: string }>();

  // Forced mount prevents animation of pinned documents when navigating
  // _between_ collections, speeds up perceived performance.
  return <CollectionScene key={params.id} />;
};

const Content = styled.div`
  position: relative;
  background: ${s("background")};
`;

const RecentDocuments = observer(
  ({
    collection,
    documents,
  }: {
    collection: Collection;
    documents: DocumentsStore;
  }) => {
    useEffect(() => {
      void collection.fetchDocuments();
    }, [collection]);

    return (
      <PaginatedDocumentList
        documents={documents.rootInCollection(collection.id)}
        fetch={documents.fetchPage}
        options={{
          collectionId: collection.id,
          parentDocumentId: null,
          sort: collection.sort.field,
          direction: collection.sort.direction.toUpperCase(),
        }}
        showParentDocuments
      />
    );
  }
);

export default KeyedCollection;
