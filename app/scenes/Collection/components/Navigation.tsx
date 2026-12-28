import { observer } from "mobx-react";
import {
  BulletedListIcon,
  CalendarIcon,
  HomeIcon,
  ImageIcon,
  TableColumnsDistributeIcon,
  TableIcon,
} from "outline-icons";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import type Collection from "~/models/Collection";
import { Tab, Tabs } from "~/components/Tabs";
import { collectionPath } from "~/utils/routeHelpers";
import { type SidebarContextType } from "~/components/Sidebar/components/SidebarContext";

export enum CollectionTab {
  Overview = "overview",
  Recent = "recent",
  Table = "table",
  Board = "board",
  Gallery = "gallery",
  Calendar = "calendar",
  Popular = "popular",
  Updated = "updated",
  Published = "published",
  Old = "old",
  Alphabetical = "alphabetical",
}

/** The tabs that list all documents, each in another order. */
export const listTabs = [
  CollectionTab.Recent,
  CollectionTab.Popular,
  CollectionTab.Updated,
  CollectionTab.Published,
  CollectionTab.Old,
  CollectionTab.Alphabetical,
];

type Props = {
  /** The collection for which to render navigation tabs */
  collection: Collection;
  /** Callback when the tab is changed */
  onChangeTab: (tab: CollectionTab) => void;
  /** Whether to show the overview tab */
  showOverview?: boolean;
  /** Contextual information for the sidebar */
  sidebarContext: SidebarContextType;
  /** The order of the document list when it is shown, the tab for it links there. */
  listTab?: CollectionTab;
  /** Controls for the view, shown beside the tabs. */
  actions?: ReactNode;
};

/**
 * Navigation component for collection tabs, providing navigation between
 * different views of collection documents.
 */
const Navigation = observer(function Navigation({
  collection,
  onChangeTab,
  showOverview,
  sidebarContext,
  listTab = CollectionTab.Recent,
  actions,
}: Props) {
  const { t } = useTranslation();

  const tabProps = (path: CollectionTab) => ({
    exact: true,
    onClick: () => onChangeTab(path),
    to: {
      pathname: collectionPath(collection, path),
      state: { sidebarContext },
    },
  });

  return (
    <Tabs actions={actions}>
      {showOverview && (
        <Tab {...tabProps(CollectionTab.Overview)} exact={false}>
          <Label>
            <HomeIcon size={20} />
            {t("Overview")}
          </Label>
        </Tab>
      )}
      <Tab {...tabProps(listTab)}>
        <Label>
          <BulletedListIcon size={20} />
          {t("Documents")}
        </Label>
      </Tab>
      {!collection.isArchived && (
        <>
          <Tab {...tabProps(CollectionTab.Table)}>
            <Label>
              <TableIcon size={20} />
              {t("Table")}
            </Label>
          </Tab>
          <Tab {...tabProps(CollectionTab.Board)}>
            <Label>
              <TableColumnsDistributeIcon size={20} />
              {t("Board")}
            </Label>
          </Tab>
          <Tab {...tabProps(CollectionTab.Gallery)}>
            <Label>
              <ImageIcon size={20} />
              {t("Gallery")}
            </Label>
          </Tab>
          <Tab {...tabProps(CollectionTab.Calendar)}>
            <Label>
              <CalendarIcon size={20} />
              {t("Calendar")}
            </Label>
          </Tab>
        </>
      )}
    </Tabs>
  );
});

const Label = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  margin-inline-start: -4px;
`;

export default Navigation;
