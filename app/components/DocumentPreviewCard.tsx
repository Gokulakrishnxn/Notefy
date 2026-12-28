import { observer } from "mobx-react";
import type * as React from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import Icon from "@shared/components/Icon";
import { borderRadius, hover, s, truncateMultiline } from "@shared/styles";
import type Document from "~/models/Document";
import { Avatar, AvatarSize } from "~/components/Avatar";
import { DocumentIcon } from "~/components/Icons/DocumentIcon";
import Time from "~/components/Time";
import { surfaceEase } from "~/styles/animations";
import { documentPath } from "~/utils/routeHelpers";

type Props = {
  /** The document to preview. */
  document: Document;
  /** Content shown in place of the author and time. */
  children?: React.ReactNode;
};

/** A card with the icon and title of a document that links to it. */
export const DocumentPreviewCard = observer(function DocumentPreviewCard({
  document,
  children,
}: Props) {
  return (
    <Card
      to={{
        pathname: documentPath(document),
        state: { title: document.displayTitle },
      }}
      dir={document.dir}
    >
      <CardIcon aria-hidden>
        {document.icon ? (
          <Icon
            value={document.icon}
            color={document.color ?? undefined}
            initial={document.initial}
            size={32}
          />
        ) : (
          <DocumentIcon empty={document.isEmpty} size={32} />
        )}
      </CardIcon>
      <CardTitle>{document.displayTitle}</CardTitle>
      {children ?? (
        <CardMeta>
          {document.updatedBy && (
            <Avatar
              model={document.updatedBy}
              size={AvatarSize.Small}
              showHoverCard={false}
            />
          )}
          <Time dateTime={document.updatedAt} addSuffix shorten />
        </CardMeta>
      )}
    </Card>
  );
});

const Card = styled(Link)`
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 132px;
  height: 100%;
  overflow: hidden;
  color: ${s("text")};
  background: ${s("background")};
  box-shadow: 0 0 0 1px ${s("divider")};
  ${borderRadius(12)}
  transition:
    box-shadow 200ms ${surfaceEase},
    transform 200ms ${surfaceEase};

  &:${hover} {
    transform: translateY(-2px);
    box-shadow:
      0 0 0 1px ${s("inputBorder")},
      0 6px 16px rgb(15 15 15 / 8%);
  }
`;

const CardIcon = styled.div`
  height: 32px;
  margin: 14px 12px 0;
  color: ${s("textTertiary")};
`;

const CardTitle = styled.div`
  ${truncateMultiline(2)}
  margin: 8px 14px 0;
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
`;

const CardMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: auto 14px 12px;
  font-size: 12px;
  color: ${s("textTertiary")};
  white-space: nowrap;
`;
