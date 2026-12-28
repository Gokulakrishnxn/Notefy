import type * as React from "react";
import { observer } from "mobx-react";
import { PlusIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import { Link, useHistory } from "react-router-dom";
import type Collection from "~/models/Collection";
import Button from "~/components/Button";
import type { SidebarContextType } from "~/components/Sidebar/components/SidebarContext";
import usePolicy from "~/hooks/usePolicy";
import { preloadEditor } from "~/routes/scenes";
import { collectionPath, newDocumentPath } from "~/utils/routeHelpers";
import { CollectionTab, listTabs } from "./Navigation";
import { ViewSelect } from "./ViewControls";

type Props = {
  collection: Collection;
  /** The order that the documents are listed in. */
  tab: CollectionTab;
  onChangeTab: (tab: CollectionTab) => void;
  sidebarContext: SidebarContextType;
};

/** Controls that order the list of documents in a collection. */
export const ListToolbar = observer(function ListToolbar({
  collection,
  tab,
  onChangeTab,
  sidebarContext,
}: Props) {
  const { t } = useTranslation();
  const history = useHistory();
  const can = usePolicy(collection);

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const next = listTabs.find((order) => order === event.target.value);
    if (next) {
      onChangeTab(next);
      history.push({
        pathname: collectionPath(collection, next),
        state: { sidebarContext },
      });
    }
  };

  return (
    <>
      <ViewSelect
        aria-label={t("Sort")}
        value={tab}
        $active={tab !== CollectionTab.Recent}
        onChange={handleChange}
      >
        <option value={CollectionTab.Recent}>{t("Default order")}</option>
        <option value={CollectionTab.Popular}>{t("Popular")}</option>
        <option value={CollectionTab.Updated}>{t("Recently updated")}</option>
        <option value={CollectionTab.Published}>
          {t("Recently published")}
        </option>
        <option value={CollectionTab.Old}>{t("Least recently updated")}</option>
        <option value={CollectionTab.Alphabetical}>{t("A–Z")}</option>
      </ViewSelect>
      {can.createDocument && (
        <Button
          as={Link}
          to={newDocumentPath(collection.id)}
          icon={<PlusIcon />}
          onPointerEnter={preloadEditor}
          onFocus={preloadEditor}
        >
          {t("New")}
        </Button>
      )}
    </>
  );
});
