import type { PropertyValues } from "@shared/types";
import type Collection from "~/models/Collection";
import type Document from "~/models/Document";
import type { useDatabaseView } from "./useDatabaseView";

export type DatabaseView = ReturnType<typeof useDatabaseView>;

export type LayoutProps = {
  /** The collection that the documents are in. */
  collection: Collection;
  /** How the documents are sorted, filtered and grouped. */
  database: DatabaseView;
  /** The documents to show, already sorted and filtered. */
  documents: Document[];
  /** Creates a document with the given properties, unset without permission. */
  onCreate?: (properties?: PropertyValues) => void;
};
