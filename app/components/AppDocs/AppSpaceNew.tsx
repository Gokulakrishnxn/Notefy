import { observer } from "mobx-react";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { useHistory } from "react-router-dom";
import { toast } from "sonner";
import styled from "styled-components";
import { s } from "@shared/styles";
import { CollectionPermission } from "@shared/types";
import { CollectionValidation } from "@shared/validations";
import Button from "~/components/Button";
import Input from "~/components/Input";
import Text from "~/components/Text";
import { CollectionTab } from "~/scenes/Collection/components/Navigation";
import useStores from "~/hooks/useStores";
import { collectionPath } from "~/utils/routeHelpers";
import {
  appSpaceSchema,
  appSpaceTemplates,
  initialProperties,
} from "./templates";

type Props = {
  /** Called when the space was created. */
  onSubmit: () => void;
};

/** Creates a collection with the pages that document an app. */
export const AppSpaceNew = observer(function AppSpaceNew({ onSubmit }: Props) {
  const { t } = useTranslation();
  const history = useHistory();
  const { collections, documents } = useStores();
  const [name, setName] = React.useState("");
  const [isSaving, setIsSaving] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);

    let collection;
    try {
      collection = await collections.create({
        name: name.trim(),
        icon: "📱",
        permission: CollectionPermission.ReadWrite,
      });
    } catch (_err) {
      toast.error(t("Couldn’t create the app. Try again?"));
      setIsSaving(false);
      return;
    }

    try {
      await collection.save({ propertySchema: appSpaceSchema });

      // New documents go to the top, so the last page is created first.
      for (const template of [...appSpaceTemplates].reverse()) {
        await documents.create(
          {
            collectionId: collection.id,
            title: template.title,
            icon: template.icon,
            properties: initialProperties(template, appSpaceSchema),
          },
          { publish: true, text: template.text }
        );
      }
    } catch (_err) {
      toast.error(
        t("Some pages are missing. Add them with “New from template”.")
      );
    }

    onSubmit();
    history.push(collectionPath(collection, CollectionTab.Table));
  };

  return (
    <form onSubmit={handleSubmit}>
      <Text as="p" type="secondary">
        {t(
          "Creates a collection for the app with a page for each part of its documentation. You can change or delete any of them."
        )}
      </Text>
      <Input
        type="text"
        label={t("App name")}
        value={name}
        maxLength={CollectionValidation.maxNameLength}
        onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
          setName(event.target.value)
        }
        required
        autoFocus
      />
      <Pages aria-label={t("Pages")}>
        {appSpaceTemplates.map((template) => (
          <li key={template.id}>
            <span aria-hidden>{template.icon}</span> {template.title}
          </li>
        ))}
      </Pages>
      <Button type="submit" disabled={isSaving || !name.trim()}>
        {isSaving ? `${t("Creating")}…` : t("Create app")}
      </Button>
    </form>
  );
});

const Pages = styled.ul`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 6px 16px;
  margin: 4px 0 20px;
  padding: 12px 14px;
  border-radius: 8px;
  list-style: none;
  font-size: 14px;
  color: ${s("textSecondary")};
  background: ${s("backgroundSecondary")};
`;
