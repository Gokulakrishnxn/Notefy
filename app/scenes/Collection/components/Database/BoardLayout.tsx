import { transparentize } from "polished";
import { observer } from "mobx-react";
import { PlusIcon, TableColumnsDistributeIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import styled from "styled-components";
import Icon from "@shared/components/Icon";
import { hover, s } from "@shared/styles";
import {
  PropertyType,
  type PropertyDefinition,
  type PropertyOption,
} from "@shared/types";
import type Collection from "~/models/Collection";
import type Document from "~/models/Document";
import Button from "~/components/Button";
import { useDropRef } from "~/components/DragAndDrop";
import { OptionTag } from "~/components/Properties/OptionTag";
import { propertyColors, selectedOptions } from "~/components/Properties/utils";
import { usePropertySchema } from "~/components/Properties/usePropertySchema";
import type { DragObject } from "~/components/Sidebar/hooks/useDragAndDrop";
import { useDragDocument } from "~/components/Sidebar/hooks/useDragAndDrop";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { surfaceEase } from "~/styles/animations";
import { documentPath } from "~/utils/routeHelpers";
import { EmptyView } from "../EmptyView";
import { bleedStyles, COMPACT_VIEW_WIDTH } from "../ViewControls";
import { CardProperties } from "./CardProperties";
import type { LayoutProps } from "./types";

/** Shows documents as cards, in a column for each option of a property. */
export const BoardLayout = observer(function BoardLayout({
  collection,
  database,
  documents,
  onCreate,
}: LayoutProps) {
  const { t } = useTranslation();
  const can = usePolicy(collection);
  const { add } = usePropertySchema(collection);
  const property = database.groupProperty;

  if (!property) {
    return (
      <EmptyView
        icon={<TableColumnsDistributeIcon />}
        title={t("Organize pages on a board")}
        description={t(
          "Add a status to give each step its own column, such as Not started, In progress and Done."
        )}
      >
        {can.update && (
          <Button onClick={() => add(PropertyType.Status)}>
            {t("Add a status")}
          </Button>
        )}
      </EmptyView>
    );
  }

  const options = property.options ?? [];
  const groups = new Map<string | undefined, Document[]>();
  for (const document of documents) {
    const id = selectedOptions(document, property)[0]?.id;
    groups.set(id, [...(groups.get(id) ?? []), document]);
  }

  return (
    <Columns tabIndex={0} role="region" aria-label={t("Board")}>
      {(groups.has(undefined) || !options.length) && (
        <Column
          collection={collection}
          property={property}
          documents={groups.get(undefined) ?? []}
          onCreate={onCreate}
        />
      )}
      {options.map((option) => (
        <Column
          key={option.id}
          collection={collection}
          property={property}
          option={option}
          documents={groups.get(option.id) ?? []}
          onCreate={onCreate}
        />
      ))}
    </Columns>
  );
});

type ColumnProps = {
  collection: Collection;
  property: PropertyDefinition;
  /** The option of the column, unset for documents without a value. */
  option?: PropertyOption;
  documents: Document[];
  onCreate: LayoutProps["onCreate"];
};

const Column = observer(function Column({
  collection,
  property,
  option,
  documents,
  onCreate,
}: ColumnProps) {
  const { t } = useTranslation();
  const store = useStores();
  const optionId = option?.id ?? null;

  const isMovable = (item: DragObject) => {
    const document = store.documents.get(item.id);
    return (
      !!document &&
      document.collectionId === collection.id &&
      !!store.policies.abilities(document.id).update &&
      (selectedOptions(document, property)[0]?.id ?? null) !== optionId
    );
  };

  const [{ isOver }, dropRef] = useDropRef<DragObject, { isOver: boolean }>({
    accept: "document",
    canDrop: isMovable,
    drop: async (item) => {
      try {
        await store.documents.get(item.id)?.saveProperty(property.id, optionId);
      } catch (_err) {
        toast.error(t("Couldn’t save the change. Try again?"));
      }
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver() && !!monitor.canDrop(),
    }),
  });

  return (
    <ColumnWrapper
      ref={dropRef}
      $color={option ? propertyColors[option.color] : undefined}
      $isOver={isOver}
      data-testid="board-column"
      aria-label={option?.name ?? t("No {{ name }}", { name: property.name })}
      role="group"
    >
      <ColumnHeader>
        {option ? (
          <OptionTag
            option={option}
            isStatus={property.type === PropertyType.Status}
          />
        ) : (
          <NoValue>{t("No {{ name }}", { name: property.name })}</NoValue>
        )}
        <Count>{documents.length}</Count>
      </ColumnHeader>
      {documents.map((document) => (
        <Card
          key={document.id}
          collection={collection}
          document={document}
          groupId={property.id}
        />
      ))}
      {onCreate && (
        <NewCard
          type="button"
          onClick={() =>
            onCreate(option ? { [property.id]: option.id } : undefined)
          }
        >
          <PlusIcon size={18} />
          {t("New page")}
        </NewCard>
      )}
    </ColumnWrapper>
  );
});

const Card = observer(function Card({
  collection,
  document,
  groupId,
}: {
  collection: Collection;
  document: Document;
  /** The id of the property that makes the columns, it is not repeated. */
  groupId: string;
}) {
  const [{ isDragging }, dragRef] = useDragDocument(
    document.asNavigationNode,
    0,
    document
  );
  return (
    <CardLink
      ref={dragRef}
      to={documentPath(document)}
      $isDragging={isDragging}
    >
      <CardTitle>
        {document.icon && (
          <Icon
            value={document.icon}
            color={document.color ?? undefined}
            initial={document.initial}
            size={20}
          />
        )}
        {document.displayTitle}
      </CardTitle>
      <CardProperties
        collection={collection}
        document={document}
        hiddenId={groupId}
      />
    </CardLink>
  );
});

const Columns = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  ${bleedStyles}
  padding-block: 4px 16px;
  outline: none;

  /* one column at a time, with the next one in sight */
  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    scroll-snap-type: x mandatory;
  }
`;

const ColumnWrapper = styled.div<{ $color?: string; $isOver: boolean }>`
  display: flex;
  flex-direction: column;
  flex: 1 0 240px;
  max-width: 320px;
  gap: 8px;
  padding: 8px;
  border-radius: 14px;
  background: ${(props) =>
    props.$color
      ? transparentize(props.theme.isDark ? 0.88 : 0.93, props.$color)
      : props.theme.backgroundSecondary};
  box-shadow: ${(props) =>
    props.$isOver ? `0 0 0 2px ${props.theme.accent} inset` : "none"};
  transition: box-shadow 120ms ease-out;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    flex: 0 0 82%;
    scroll-snap-align: start;
  }
`;

const ColumnHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 24px;
  padding: 0 2px;
`;

const NoValue = styled.span`
  font-size: 13px;
  font-weight: 500;
  color: ${s("textTertiary")};
`;

const Count = styled.span`
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  color: ${s("textTertiary")};
`;

const CardLink = styled(Link)<{ $isDragging: boolean }>`
  display: block;
  padding: 8px 4px 6px;
  border-radius: 10px;
  color: ${s("text")};
  background: ${(props) =>
    props.theme.isDark ? props.theme.backgroundTertiary : "#FFFFFF"};
  box-shadow:
    0 0 0 1px rgb(15 15 15 / 6%),
    0 2px 4px rgb(15 15 15 / 4%);
  opacity: ${(props) => (props.$isDragging ? 0.4 : 1)};
  transition:
    box-shadow 200ms ${surfaceEase},
    opacity 150ms ease-out;

  &:${hover} {
    box-shadow:
      0 0 0 1px rgb(15 15 15 / 10%),
      0 4px 10px rgb(15 15 15 / 8%);
  }
`;

const CardTitle = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 0 8px 2px;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
`;

const NewCard = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  height: 30px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-size: 14px;
  color: ${s("textTertiary")};
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("sidebarControlHoverBackground")};
  }
`;
