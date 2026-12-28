import { observer } from "mobx-react";
import styled from "styled-components";
import { s } from "@shared/styles";
import { PropertyType } from "@shared/types";
import type Collection from "~/models/Collection";
import type Document from "~/models/Document";
import { PropertyField } from "~/components/Properties/PropertyField";

type Props = {
  /** The collection that defines the properties. */
  collection: Collection;
  /** The document to show the values of. */
  document: Document;
  /** The id of a property to leave out. */
  hiddenId?: string;
};

/** The values that a document has, for a card that links to it. */
export const CardProperties = observer(function CardProperties({
  collection,
  document,
  hiddenId,
}: Props) {
  return (
    <>
      {collection.propertySchema.map((property) => {
        const value = document.properties[property.id];
        if (
          property.id === hiddenId ||
          value === undefined ||
          value === null ||
          value === false
        ) {
          return null;
        }

        // These values do not explain themselves without the property name.
        const isLabeled =
          property.type === PropertyType.Number ||
          property.type === PropertyType.Checkbox;

        return (
          <Row key={property.id}>
            {isLabeled && <Label>{property.name}</Label>}
            <PropertyField
              document={document}
              property={property}
              hideEmpty
              readOnly
            />
          </Row>
        );
      })}
    </>
  );
});

const Row = styled.div`
  display: flex;
  align-items: center;
`;

const Label = styled.span`
  flex-shrink: 0;
  padding-inline-start: 8px;
  font-size: 13px;
  color: ${s("textTertiary")};
`;
