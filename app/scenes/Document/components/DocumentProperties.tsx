import { observer } from "mobx-react";
import { PlusIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { hover, s } from "@shared/styles";
import { breakpoint } from "@shared/styles/breakpoint";
import type Document from "~/models/Document";
import { PropertyField } from "~/components/Properties/PropertyField";
import {
  AddProperty,
  PropertyName,
} from "~/components/Properties/PropertySettings";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";

type Props = {
  /** The document to show the properties of. */
  document: Document;
};

/** The properties that a collection defines, with the values of a document. */
export const DocumentProperties = observer(function DocumentProperties({
  document,
}: Props) {
  const { t } = useTranslation();
  const { collections } = useStores();
  const collection = document.collectionId
    ? collections.get(document.collectionId)
    : undefined;
  const can = usePolicy(collection);
  const canDocument = usePolicy(document);

  // Only top level documents are part of the database of a collection.
  if (!collection || collection.isPersonal || document.parentDocumentId) {
    return null;
  }

  const properties = collection.propertySchema;
  const canAdd = !!can.update && !!canDocument.update;
  if (!properties.length && !canAdd) {
    return null;
  }

  return (
    <Wrapper>
      {properties.map((property) => (
        <Row key={property.id}>
          <PropertyName collection={collection} property={property} />
          <PropertyField document={document} property={property} />
        </Row>
      ))}
      {canAdd && (
        <AddProperty collection={collection}>
          <AddButton type="button" $isQuiet={!properties.length}>
            <PlusIcon size={18} />
            {t("Add a property")}
          </AddButton>
        </AddProperty>
      )}
    </Wrapper>
  );
});

const AddButton = styled.button<{ $isQuiet: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 30px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-size: 14px;
  color: ${s("textTertiary")};
  opacity: ${(props) => (props.$isQuiet ? 0.6 : 1)};
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible,
  &[aria-expanded="true"] {
    outline: none;
    opacity: 1;
    background: ${s("listItemHoverBackground")};
  }
`;

const Wrapper = styled.div`
  margin: -12px 0 24px;
  padding: 8px;
  border: 1px solid ${s("divider")};
  border-radius: 14px;

  @media print {
    ${AddButton} {
      display: none;
    }
  }
`;

const Row = styled.div`
  display: grid;
  grid-template-columns: 160px minmax(0, 1fr);
  align-items: start;
  gap: 4px;
  margin-bottom: 2px;

  ${breakpoint("mobile", "tablet")`
    grid-template-columns: 104px minmax(0, 1fr);
  `};
`;
