import { observer } from "mobx-react";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useHistory } from "react-router-dom";
import { toast } from "sonner";
import styled from "styled-components";
import { borderRadius, hover, s } from "@shared/styles";
import type Collection from "~/models/Collection";
import Empty from "~/components/Empty";
import CollectionIcon from "~/components/Icons/CollectionIcon";
import { InputSelect } from "~/components/InputSelect";
import useStores from "~/hooks/useStores";
import { preloadEditor } from "~/routes/scenes";
import { documentPath } from "~/utils/routeHelpers";
import {
  appDocTemplates,
  initialProperties,
  type AppDocTemplate,
} from "./templates";

type Props = {
  /** The collection to create the page in, a choice is offered when unset. */
  collection?: Collection;
  /** Called when a page was created. */
  onSubmit: () => void;
};

/** Ready-made pages for app documentation, creates the one that is chosen. */
export const TemplateGallery = observer(function TemplateGallery({
  collection: fixedCollection,
  onSubmit,
}: Props) {
  const { t } = useTranslation();
  const history = useHistory();
  const { collections, documents, policies } = useStores();
  const [selectedId, setSelectedId] = useState<string>();
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    preloadEditor();
    if (!fixedCollection) {
      void collections.fetchAll();
    }
  }, [collections, fixedCollection]);

  const choices = collections.orderedData.filter(
    (choice) => policies.abilities(choice.id).createDocument
  );
  const collection =
    fixedCollection ??
    choices.find((choice) => choice.id === selectedId) ??
    choices[0];

  const handleCreate = async (template: AppDocTemplate) => {
    setIsCreating(true);
    try {
      const document = await documents.create(
        {
          collectionId: collection.id,
          title: template.title,
          icon: template.icon,
          properties: initialProperties(template, collection.propertySchema),
        },
        { publish: true, text: template.text }
      );
      onSubmit();
      history.push(documentPath(document));
    } catch (_err) {
      toast.error(t("Couldn’t create the document. Try again?"));
      setIsCreating(false);
    }
  };

  if (!collection) {
    return <Empty>{t("Create a collection first to add pages to it")}</Empty>;
  }

  return (
    <>
      {!fixedCollection && (
        <InputSelect
          label={t("Create in")}
          value={collection.id}
          onChange={setSelectedId}
          options={choices.map((choice) => ({
            type: "item",
            label: choice.displayName,
            value: choice.id,
            icon: <CollectionIcon collection={choice} />,
          }))}
        />
      )}
      <Grid>
        {appDocTemplates.map((template) => (
          <li key={template.id}>
            <TemplateButton
              type="button"
              disabled={isCreating}
              onClick={() => handleCreate(template)}
            >
              <Emoji aria-hidden>{template.icon}</Emoji>
              <span>
                <Name>{template.title}</Name>
                <Description>{template.description}</Description>
              </span>
            </TemplateButton>
          </li>
        ))}
      </Grid>
    </>
  );
});

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 10px;
  margin: 12px 0;
  padding: 0;
  list-style: none;
`;

const TemplateButton = styled.button`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  height: 100%;
  padding: 12px;
  border: 0;
  ${borderRadius(10)}
  text-align: start;
  color: ${s("text")};
  background: ${s("background")};
  box-shadow: 0 0 0 1px ${s("divider")};
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("listItemHoverBackground")};
  }

  &:disabled {
    opacity: 0.6;
  }
`;

const Emoji = styled.span`
  font-size: 22px;
  line-height: 26px;
`;

const Name = styled.span`
  display: block;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
`;

const Description = styled.span`
  display: block;
  font-size: 13px;
  line-height: 18px;
  color: ${s("textTertiary")};
`;
