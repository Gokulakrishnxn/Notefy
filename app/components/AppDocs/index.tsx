import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import type Collection from "~/models/Collection";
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

/**
 * Get a function that opens the form to document an app.
 *
 * @returns a function that opens the form.
 */
export function useNewAppSpace() {
  const { t } = useTranslation();
  const { dialogs } = useStores();

  return useCallback(() => {
    dialogs.openModal({
      title: t("Document an app"),
      content: <AppSpaceNew onSubmit={dialogs.closeAllModals} />,
    });
  }, [dialogs, t]);
}
