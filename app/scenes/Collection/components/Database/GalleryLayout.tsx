import { observer } from "mobx-react";
import styled from "styled-components";
import { DocumentPreviewCard } from "~/components/DocumentPreviewCard";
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
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Fields = styled.div`
  padding: 4px 6px 8px;
`;
