import { observer } from "mobx-react";
import { PlusIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import styled from "styled-components";
import Icon from "@shared/components/Icon";
import { ellipsis, hover, s } from "@shared/styles";
import { PropertyType, type PropertyDefinition } from "@shared/types";
import type Collection from "~/models/Collection";
import {
  useDragLayer,
  useDragRef,
  useDropRef,
  type DragItem,
} from "~/components/DragAndDrop";
import { DocumentIcon } from "~/components/Icons/DocumentIcon";
import NudeButton from "~/components/NudeButton";
import { PropertyField } from "~/components/Properties/PropertyField";
import {
  AddProperty,
  PropertyName,
} from "~/components/Properties/PropertySettings";
import { PropertyIcon } from "~/components/Properties/PropertyIcon";
import { usePropertySchema } from "~/components/Properties/usePropertySchema";
import usePolicy from "~/hooks/usePolicy";
import { documentPath } from "~/utils/routeHelpers";
import { bleedStyles, COMPACT_VIEW_WIDTH } from "../ViewControls";
import type { LayoutProps } from "./types";

/** Shows one document on each row, with a column for each property. */
export const TableLayout = observer(function TableLayout({
  collection,
  documents,
}: LayoutProps) {
  const { t } = useTranslation();
  const can = usePolicy(collection);

  return (
    <Scroller tabIndex={0} role="region" aria-label={t("Table")}>
      <Table>
        <thead>
          <tr>
            <TitleHeading scope="col">{t("Title")}</TitleHeading>
            {collection.propertySchema.map((property) => (
              <PropertyHeading
                key={property.id}
                collection={collection}
                property={property}
              />
            ))}
            {can.update && (
              <AddHeading>
                <AddProperty collection={collection}>
                  <NudeButton aria-label={t("Add a property")}>
                    <PlusIcon />
                  </NudeButton>
                </AddProperty>
              </AddHeading>
            )}
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => (
            <Row key={document.id}>
              <TitleCell>
                <TitleLink to={documentPath(document)}>
                  {document.icon ? (
                    <Icon
                      value={document.icon}
                      color={document.color ?? undefined}
                      initial={document.initial}
                      size={22}
                    />
                  ) : (
                    <DocumentIcon empty={document.isEmpty} size={22} />
                  )}
                  <TitleText>{document.displayTitle}</TitleText>
                </TitleLink>
              </TitleCell>
              {collection.propertySchema.map((property) => (
                <Cell
                  key={property.id}
                  $isNumber={property.type === PropertyType.Number}
                >
                  <PropertyField
                    document={document}
                    property={property}
                    hideEmpty
                  />
                </Cell>
              ))}
              {can.update && <Cell />}
            </Row>
          ))}
        </tbody>
      </Table>
    </Scroller>
  );
});

interface PropertyHeadingProps {
  collection: Collection;
  property: PropertyDefinition;
}

interface PropertyDragItem extends DragItem {
  collectionId: string;
}

/** The heading of a property's column, which can be dragged to move the column. */
const PropertyHeading = observer(function PropertyHeading({
  collection,
  property,
}: PropertyHeadingProps) {
  const can = usePolicy(collection);
  const { move } = usePropertySchema(collection);
  const indexOf = (id: string) =>
    collection.propertySchema.findIndex((existing) => existing.id === id);

  const [isDragging, dragRef] = useDragRef<PropertyDragItem>({
    type: "property",
    item: () => ({
      id: property.id,
      title: property.name,
      icon: <PropertyIcon type={property.type} />,
      collectionId: collection.id,
    }),
    canDrag: () => !!can.update,
  });

  const [{ isDropTarget, isOver }, dropRef] = useDropRef<
    PropertyDragItem,
    { isDropTarget: boolean; isOver: boolean }
  >({
    accept: "property",
    canDrop: (item) =>
      item.collectionId === collection.id && item.id !== property.id,
    drop: (item) => move(item.id, property.id),
    collect: (monitor) => ({
      isDropTarget: monitor.canDrop(),
      isOver: monitor.isOver(),
    }),
  });

  const { draggedId } = useDragLayer((monitor) => ({
    draggedId: monitor.getItem()?.id,
  }));
  const isMovingRight =
    !!draggedId && indexOf(draggedId) < indexOf(property.id);

  return (
    <MovableHeading ref={dragRef} scope="col" $isDragging={isDragging}>
      <PropertyName collection={collection} property={property} isColumn />
      {isDropTarget && (
        <DropArea ref={dropRef} $isOver={isOver} $atEnd={isMovingRight} />
      )}
    </MovableHeading>
  );
});

const Scroller = styled.div`
  ${bleedStyles}

  /* clips the drop areas, which are taller than the table */
  overflow-y: hidden;
  outline: none;
`;

const Table = styled.table`
  min-width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 14px;
`;

const Cell = styled.td<{ $isNumber?: boolean }>`
  width: 180px;
  height: 34px;
  padding: 1px;
  border: 1px solid ${s("divider")};
  border-inline-start: 0;
  border-inline-end: 0;
  vertical-align: middle;
  font-variant-numeric: ${(props) =>
    props.$isNumber ? "tabular-nums" : "inherit"};

  & + & {
    border-inline-start: 1px solid ${s("divider")};
  }
`;

const Heading = styled(Cell).attrs({ as: "th" })`
  font-weight: 400;
  text-align: start;
`;

const MovableHeading = styled(Heading)<{ $isDragging: boolean }>`
  position: relative;
  opacity: ${(props) => (props.$isDragging ? 0.4 : 1)};
`;

/** Covers the whole column while another one is dragged. */
const DropArea = styled.div<{ $isOver: boolean; $atEnd: boolean }>`
  position: absolute;
  z-index: 1;
  top: 0;
  inset-inline: 0;
  height: 10000px;

  &::after {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline: ${(props) => (props.$atEnd ? "auto -1px" : "-1px auto")};
    width: 3px;
    background: ${s("accent")};
    opacity: ${(props) => (props.$isOver ? 1 : 0)};
  }
`;

const TitleHeading = styled(Heading)`
  width: 280px;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    width: 200px;
  }

  padding-inline-start: 6px;
  color: ${s("textTertiary")};
`;

const AddHeading = styled(Heading)`
  width: 40px;
  padding-inline-start: 6px;
  color: ${s("textTertiary")};
`;

const TitleCell = styled(Cell)`
  width: 280px;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    width: 200px;
  }
`;

const Row = styled.tr`
  &:${hover} ${TitleCell} {
    background: ${s("listItemHoverBackground")};
  }
`;

const TitleLink = styled(Link)`
  display: flex;
  align-items: center;
  gap: 6px;
  max-width: 360px;
  min-height: 34px;
  padding: 0 6px;
  font-weight: 500;
  color: ${s("text")};

  svg {
    flex-shrink: 0;
  }

  /* leaves room for the first property on a phone */
  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    width: 200px;
    min-height: 44px;
  }
`;

const TitleText = styled.span`
  ${ellipsis()}
`;
