import { observer } from "mobx-react";
import { useTranslation } from "react-i18next";
import { ProsemirrorDataHelper } from "@shared/utils/ProsemirrorDataHelper";
import type Collection from "~/models/Collection";
import { ProsemirrorHelper } from "~/models/helpers/ProsemirrorHelper";
import Empty from "~/components/Empty";
import CollectionIcon from "~/components/Icons/CollectionIcon";
import useStores from "~/hooks/useStores";
import { collectionPath } from "~/utils/routeHelpers";
import { HomeRow, RowMeta, RowTitle, SectionHeader } from "./HomeRow";

/** The number of collections shown, the sidebar has all of them. */
const Limit = 4;

/** The first collections of the workspace, on the home page. */
export const HomeCollections = observer(function HomeCollections() {
  const { t } = useTranslation();
  const { collections } = useStores();
  const items = collections.orderedData.filter(
    (collection) => !collection.isPersonal && collection.isActive
  );

  return (
    <section aria-labelledby="home-collections">
      <SectionHeader>
        <h2 id="home-collections">{t("Collections")}</h2>
      </SectionHeader>
      {items.slice(0, Limit).map((collection) => (
        <CollectionRow key={collection.id} collection={collection} />
      ))}
      {!items.length && <Empty>{t("No collections yet")}</Empty>}
    </section>
  );
});

const CollectionRow = observer(function CollectionRow({
  collection,
}: {
  collection: Collection;
}) {
  const { t } = useTranslation();
  const { data } = collection;
  const description =
    data && !ProsemirrorDataHelper.isEmpty(data)
      ? ProsemirrorHelper.toPlainText({ data }).trim()
      : undefined;

  return (
    <HomeRow
      to={collectionPath(collection)}
      picture={<CollectionIcon collection={collection} size={32} />}
      large
    >
      <RowTitle>{collection.displayName}</RowTitle>
      <RowMeta>
        {description ||
          (collection.isPrivate
            ? t("Only invited people have access")
            : t("Shared with the workspace"))}
      </RowMeta>
    </HomeRow>
  );
});
