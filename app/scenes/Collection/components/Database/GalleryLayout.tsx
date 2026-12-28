import { observer } from "mobx-react";
import styled from "styled-components";
import { DocumentPreviewCard } from "~/components/DocumentPreviewCard";
import { COMPACT_VIEW_WIDTH } from "../ViewControls";
import { CardProperties } from "./CardProperties";
import type { LayoutProps } from "./types";

/** Shows documents as a grid of cards with their properties. */
export const GalleryLayout = observer(function GalleryLayout({
  collection,
  documents,
}: LayoutProps) {
  return (
    <Grid>
      {documents.map((document) => (
        <li key={document.id}>
          <DocumentPreviewCard document={document}>
            <Fields>
              <CardProperties collection={collection} document={document} />
            </Fields>
          </DocumentPreviewCard>
        </li>
      ))}
    </Grid>
  );
});

const Grid = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 20px 12px;
  margin: 0;
  padding: 0;
  list-style: none;

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px 10px;
  }
`;

const Fields = styled.div`
  margin-inline: -8px;
  padding: 4px 0;
`;
