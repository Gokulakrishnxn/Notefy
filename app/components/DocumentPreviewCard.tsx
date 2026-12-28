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
            size={40}
          />
        ) : (
          <DocumentIcon empty={document.isEmpty} size={40} />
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

const CardIcon = styled.div`
  display: grid;
  place-items: center;
  aspect-ratio: 16 / 9;
  color: ${s("textTertiary")};
  background: ${s("backgroundSecondary")};
  ${borderRadius(14)}

  > * {
    transition: transform 200ms ${surfaceEase};
  }
`;

const Card = styled(Link)`
  display: block;
  height: 100%;
  color: ${s("text")};

  &:focus-visible {
    outline: none;

    ${CardIcon} {
      box-shadow: 0 0 0 2px ${s("accent")};
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    &:${hover} ${CardIcon} > * {
      transform: translateY(-3px);
    }
  }
`;

const CardTitle = styled.div`
  ${truncateMultiline(2)}
  margin: 10px 2px 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
`;

const CardMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 4px 2px 0;
  font-size: 13px;
  color: ${s("textTertiary")};
  white-space: nowrap;
`;
