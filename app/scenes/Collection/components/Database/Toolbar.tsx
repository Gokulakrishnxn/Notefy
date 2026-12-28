import { observer } from "mobx-react";
import { PlusIcon, SortAscendingIcon, SortDescendingIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import { PropertyType } from "@shared/types";
import type Collection from "~/models/Collection";
import Button from "~/components/Button";
import NudeButton from "~/components/NudeButton";
import { hasOptions, isGroupable } from "~/components/Properties/utils";
import Tooltip from "~/components/Tooltip";
import { CollectionTab } from "../Navigation";
import { ViewSearch, ViewSelect } from "../ViewControls";
import type { DatabaseView } from "./types";
import { TITLE_SORT } from "./useDatabaseView";

type Props = {
  collection: Collection;
  database: DatabaseView;
  layout: CollectionTab;
  /** The text that titles must contain. */
  query: string;
  onQueryChange: (query: string) => void;
  /** Creates a document, unset without permission. */
  onCreate?: () => void;
};

/** Controls that sort, filter and group the documents of a database view. */
export const Toolbar = observer(function Toolbar({
  collection,
  database,
  layout,
  query,
  onQueryChange,
  onCreate,
}: Props) {
  const { t } = useTranslation();
  const { view, update, find } = database;
  const properties = collection.propertySchema;
  const filterable = properties.filter((property) => hasOptions(property.type));
  const groupable = properties.filter(isGroupable);
  const dates = properties.filter(({ type }) => type === PropertyType.Date);
  const filterProperty = find(view.filterBy);
  const isDescending = view.sortDirection === "desc";

  return (
    <>
      <ViewSearch
        type="search"
        value={query}
        placeholder={`${t("Filter by title")}…`}
        aria-label={t("Filter by title")}
        onChange={(event) => onQueryChange(event.target.value)}
      />
      {filterable.length > 0 && (
        <ViewSelect
          aria-label={t("Filter")}
          value={
            filterProperty && view.filterOption
              ? `${filterProperty.id}/${view.filterOption}`
              : ""
          }
          $active={!!filterProperty && !!view.filterOption}
          onChange={(event) => {
            const [filterBy, filterOption] = event.target.value.split("/");
            update({ filterBy, filterOption });
          }}
        >
          <option value="">{t("Filter")}</option>
          {filterable.map((property) => (
            <optgroup key={property.id} label={property.name}>
              {(property.options ?? []).map((option) => (
                <option key={option.id} value={`${property.id}/${option.id}`}>
                  {option.name}
                </option>
              ))}
            </optgroup>
          ))}
        </ViewSelect>
      )}
      <ViewSelect
        aria-label={t("Sort")}
        value={view.sortBy ?? ""}
        $active={!!view.sortBy}
        onChange={(event) =>
          update({ sortBy: event.target.value || undefined })
        }
      >
        <option value="">{t("Sort")}</option>
        <option value={TITLE_SORT}>{t("Title")}</option>
        {properties.map((property) => (
          <option key={property.id} value={property.id}>
            {property.name}
          </option>
        ))}
      </ViewSelect>
      {view.sortBy && (
        <Tooltip content={isDescending ? t("Descending") : t("Ascending")}>
          <NudeButton
            aria-label={isDescending ? t("Descending") : t("Ascending")}
            onClick={() =>
              update({ sortDirection: isDescending ? "asc" : "desc" })
            }
          >
            {isDescending ? <SortDescendingIcon /> : <SortAscendingIcon />}
          </NudeButton>
        </Tooltip>
      )}
      {layout === CollectionTab.Board && groupable.length > 1 && (
        <ViewSelect
          aria-label={t("Group by")}
          value={view.groupBy ?? groupable[0].id}
          onChange={(event) => update({ groupBy: event.target.value })}
        >
          {groupable.map((property) => (
            <option key={property.id} value={property.id}>
              {t("Group by {{ name }}", { name: property.name })}
            </option>
          ))}
        </ViewSelect>
      )}
      {layout === CollectionTab.Calendar && dates.length > 1 && (
        <ViewSelect
          aria-label={t("Show by")}
          value={view.dateBy ?? dates[0].id}
          onChange={(event) => update({ dateBy: event.target.value })}
        >
          {dates.map((property) => (
            <option key={property.id} value={property.id}>
              {t("Show by {{ name }}", { name: property.name })}
            </option>
          ))}
        </ViewSelect>
      )}
      {onCreate && (
        <Button icon={<PlusIcon />} onClick={onCreate}>
          {t("New")}
        </Button>
      )}
    </>
  );
});
