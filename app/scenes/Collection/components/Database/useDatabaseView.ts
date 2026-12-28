import { useMemo } from "react";
import { PropertyType, type PropertyDefinition } from "@shared/types";
import type Collection from "~/models/Collection";
import type Document from "~/models/Document";
import {
  isGroupable,
  sortByProperty,
  valueToIds,
} from "~/components/Properties/utils";
import usePersistedState from "~/hooks/usePersistedState";
import useStores from "~/hooks/useStores";

/** The sort key that stands for the title of a document. */
export const TITLE_SORT = "title";

type ViewState = {
  /** The id of the property to sort by, or `title`. Unset for manual order. */
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  /** The id of the property to filter by. */
  filterBy?: string;
  /** The id of the option that documents must have. */
  filterOption?: string;
  /** The id of the property that board columns are made from. */
  groupBy?: string;
  /** The id of the property that places documents on the calendar. */
  dateBy?: string;
};

/**
 * How the documents of a collection are sorted, filtered and grouped in its
 * database views. Remembered on this device for each collection.
 *
 * @param collection the collection.
 * @returns the state, a function that changes part of it, the properties that
 * boards and calendars use, and a function that applies the sorting and
 * filtering to documents.
 */
export function useDatabaseView(collection: Collection) {
  const { users } = useStores();
  const [view, setView] = usePersistedState<ViewState>(
    `collection-view:${collection.id}`,
    {}
  );

  return useMemo(() => {
    const find = (id: string | undefined): PropertyDefinition | undefined =>
      collection.propertySchema.find((property) => property.id === id);

    const chosenGroup = find(view.groupBy);
    const chosenDate = find(view.dateBy);

    return {
      view,
      find,
      groupProperty:
        chosenGroup && isGroupable(chosenGroup)
          ? chosenGroup
          : collection.propertySchema.find(isGroupable),
      dateProperty:
        chosenDate?.type === PropertyType.Date
          ? chosenDate
          : collection.propertySchema.find(
              ({ type }) => type === PropertyType.Date
            ),
      update: (changes: ViewState) => setView({ ...view, ...changes }),
      apply: (documents: Document[], query: string) => {
        const { sortBy, sortDirection = "asc", filterBy, filterOption } = view;
        const text = query.trim().toLowerCase();
        const isFiltered = !!filterOption && !!find(filterBy);

        const matches = documents.filter(
          (document) =>
            document.displayTitle.toLowerCase().includes(text) &&
            (!isFiltered ||
              valueToIds(document.properties[filterBy ?? ""]).includes(
                filterOption
              ))
        );

        return sortBy === TITLE_SORT || find(sortBy)
          ? sortByProperty(
              matches,
              find(sortBy),
              sortDirection,
              (id) => users.get(id)?.name
            )
          : matches;
      },
    };
  }, [collection.propertySchema, setView, users, view]);
}
