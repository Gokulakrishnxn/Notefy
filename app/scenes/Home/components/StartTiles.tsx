import { observer } from "mobx-react";
import {
  BrowserIcon,
  CollectionIcon,
  ImportIcon,
  PadlockIcon,
  PlusIcon,
  ShapesIcon,
} from "outline-icons";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { useNewAppSpace, useTemplateGallery } from "~/components/AppDocs";
import { CollectionNew } from "~/components/Collection/CollectionNew";
import useCurrentTeam from "~/hooks/useCurrentTeam";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { preloadEditor } from "~/routes/scenes";
import { newDocumentPath, settingsPath } from "~/utils/routeHelpers";
import { StartTile } from "./StartTile";

/** The tiles on the home page that start something new. */
export const StartTiles = observer(function StartTiles() {
  const { t } = useTranslation();
  const { collections, dialogs } = useStores();
  const can = usePolicy(useCurrentTeam());
  const openGallery = useTemplateGallery();
  const openNewApp = useNewAppSpace();
  const { personal } = collections;

  if (!can.createDocument) {
    return null;
  }

  const handleNewCollection = () =>
    dialogs.openModal({
      title: t("Create a collection"),
      content: <CollectionNew onSubmit={dialogs.closeAllModals} />,
    });

  return (
    <Tiles>
      <li>
        <StartTile
          label={t("New doc")}
          icon={<PlusIcon size={20} />}
          color="#4C6FE0"
          accent="#C7D3FA"
          to={newDocumentPath()}
          onIntent={preloadEditor}
        />
      </li>
      {can.createCollection && (
        <li>
          <StartTile
            label={t("App docs")}
            icon={<BrowserIcon size={20} />}
            color="#E5484D"
            accent="#F8C4C6"
            flip
            onClick={openNewApp}
          />
        </li>
      )}
      <li>
        <StartTile
          label={t("Template")}
          icon={<ShapesIcon size={20} />}
          color="#8E4EC6"
          accent="#F2C94C"
          onClick={openGallery}
        />
      </li>
      {can.createCollection && (
        <li>
          <StartTile
            label={t("Collection")}
            icon={<CollectionIcon size={20} />}
            color="#E8720C"
            accent="#FBD0AC"
            flip
            onClick={handleNewCollection}
          />
        </li>
      )}
      {personal && (
        <li>
          <StartTile
            label={t("Personal doc")}
            icon={<PadlockIcon size={20} />}
            color="#0C8CE9"
            accent="#B7DFF9"
            to={newDocumentPath(personal.id)}
            onIntent={preloadEditor}
          />
        </li>
      )}
      {can.createImport && (
        <li>
          <StartTile
            label={t("Import")}
            icon={<ImportIcon size={20} />}
            color="#12A66A"
            accent="#A9E5CB"
            flip
            to={settingsPath("import")}
          />
        </li>
      )}
    </Tiles>
  );
});

const Tiles = styled.ul`
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 8px;
  margin: 0 0 40px;
  padding: 0;
  list-style: none;

  @container (max-width: 760px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    row-gap: 16px;
    margin-bottom: 32px;
  }
`;
