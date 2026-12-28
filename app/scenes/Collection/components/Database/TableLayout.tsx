import { observer } from "mobx-react";
import { PlusIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import styled from "styled-components";
import Icon from "@shared/components/Icon";
import { ellipsis, hover, s } from "@shared/styles";
import { PropertyType } from "@shared/types";
import { DocumentIcon } from "~/components/Icons/DocumentIcon";
import NudeButton from "~/components/NudeButton";
import { PropertyField } from "~/components/Properties/PropertyField";
import {
  AddProperty,
  PropertyName,
} from "~/components/Properties/PropertySettings";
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
              <Heading key={property.id} scope="col">
                <PropertyName collection={collection} property={property} />
              </Heading>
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

const Scroller = styled.div`
  ${bleedStyles}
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
