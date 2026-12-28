import { observer } from "mobx-react";
import { useEffect } from "react";
import { ClockIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { hideScrollbars, s } from "@shared/styles";
import type Document from "~/models/Document";
import { DocumentPreviewCard } from "~/components/DocumentPreviewCard";
import useStores from "~/hooks/useStores";

type Props = {
  /** The documents to show, most recent first. */
  documents: Document[];
  /** The maximum number of cards to show. */
  limit?: number;
};

/**
 * A horizontally scrolling row of cards for the documents that the user
 * visited last. Renders nothing when there are no documents.
 */
export const RecentDocuments = observer(function RecentDocuments({
  documents,
  limit = 12,
}: Props) {
  const { t } = useTranslation();
  const { documents: store } = useStores();

  useEffect(() => {
    void store.fetchRecentlyViewed();
  }, [store]);

  if (!documents.length) {
    return null;
  }

  return (
    <section aria-label={t("Recently viewed")}>
      <Label>
        <ClockIcon size={18} />
        {t("Recently viewed")}
      </Label>
      <Row>
        {documents.slice(0, limit).map((document) => (
          <li key={document.id}>
            <DocumentPreviewCard document={document} />
          </li>
        ))}
      </Row>
    </section>
  );
});

const Label = styled.h2`
  display: flex;
  align-items: center;
  gap: 4px;
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 500;
  color: ${s("textTertiary")};
  user-select: none;
`;

const Row = styled.ul`
  ${hideScrollbars()}
  display: flex;
  gap: 12px;
  overflow-x: auto;
  list-style: none;
  scroll-snap-type: x proximity;

  /* Leaves room for the shadow and focus ring, which the scroll area clips. */
  margin: 0 -8px 24px;
  padding: 4px 8px 12px;
  scroll-padding-inline: 8px;

  > li {
    flex: 0 0 152px;
    scroll-snap-align: start;
  }
`;
