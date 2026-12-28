import { observer } from "mobx-react";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { borderRadius, hover, s } from "@shared/styles";
import type Collection from "~/models/Collection";
import useCurrentTeam from "~/hooks/useCurrentTeam";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { AppSpaceNew } from "./AppSpaceNew";
import { TemplateGallery } from "./TemplateGallery";

/**
 * Get a function that opens the gallery of ready-made pages.
 *
 * @param collection the collection to create in, the user chooses when unset.
 * @returns a function that opens the gallery.
 */
export function useTemplateGallery(collection?: Collection) {
  const { t } = useTranslation();
  const { dialogs } = useStores();

  return useCallback(() => {
    dialogs.openModal({
      title: t("New from template"),
      width: "720px",
      content: (
        <TemplateGallery
          collection={collection}
          onSubmit={dialogs.closeAllModals}
        />
      ),
    });
  }, [collection, dialogs, t]);
}

/** Two large buttons that start the documentation of an app. */
export const AppDocsStart = observer(function AppDocsStart() {
  const { t } = useTranslation();
  const { dialogs } = useStores();
  const can = usePolicy(useCurrentTeam());
  const openGallery = useTemplateGallery();

  const handleNewApp = () => {
    dialogs.openModal({
      title: t("Document an app"),
      content: <AppSpaceNew onSubmit={dialogs.closeAllModals} />,
    });
  };

  if (!can.createDocument) {
    return null;
  }

  return (
    <Row>
      {can.createCollection && (
        <Start type="button" onClick={handleNewApp}>
          <Emoji aria-hidden>📱</Emoji>
          <span>
            <Name>{t("Document an app")}</Name>
            <Description>
              {t("Requirements, API, runbook and more")}
            </Description>
          </span>
        </Start>
      )}
      <Start type="button" onClick={openGallery}>
        <Emoji aria-hidden>🧩</Emoji>
        <span>
          <Name>{t("New from template")}</Name>
          <Description>{t("Add one ready-made page")}</Description>
        </span>
      </Start>
    </Row>
  );
});

const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
  margin-bottom: 28px;
`;

const Start = styled.button`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 0;
  ${borderRadius(12)}
  text-align: start;
  color: ${s("text")};
  background: ${s("backgroundSecondary")};
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("listItemHoverBackground")};
    box-shadow: 0 0 0 1px ${s("divider")};
  }
`;

const Emoji = styled.span`
  font-size: 24px;
`;

const Name = styled.span`
  display: block;
  font-size: 14px;
  font-weight: 600;
`;

const Description = styled.span`
  display: block;
  font-size: 13px;
  color: ${s("textTertiary")};
`;
