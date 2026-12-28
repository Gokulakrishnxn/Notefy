import { observer } from "mobx-react";
import { CheckmarkIcon } from "outline-icons";
import * as React from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import {
  PropertyColor,
  PropertyType,
  type PropertyDefinition,
} from "@shared/types";
import { PropertyValidation } from "@shared/validations";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { OptionTag } from "./OptionTag";
import { Choice, SearchField } from "./Choice";
import { usePropertySchema } from "./usePropertySchema";
import { createOption } from "./utils";

type Props = {
  /** The collection that defines the property. */
  collectionId: string | null | undefined;
  /** The property to choose options of. */
  property: PropertyDefinition;
  /** The ids of the options that are selected. */
  selectedIds: string[];
  /** Called with the id of the option that was chosen. */
  onSelect: (id: string) => void;
};

/**
 * The options of a property with a search box, which also creates an option
 * for people that can manage the collection.
 */
export const OptionsEditor = observer(function OptionsEditor({
  collectionId,
  property,
  selectedIds,
  onSelect,
}: Props) {
  const { t } = useTranslation();
  const { collections } = useStores();
  const collection = collectionId ? collections.get(collectionId) : undefined;
  const can = usePolicy(collection);
  const { update } = usePropertySchema(collection);
  const [query, setQuery] = React.useState("");

  const options = property.options ?? [];
  const name = query.trim();
  const matches = options.filter((option) =>
    option.name.toLowerCase().includes(name.toLowerCase())
  );
  const canCreate =
    !!can.update &&
    !!name &&
    options.length < PropertyValidation.maxOptions &&
    !options.some((option) => option.name.toLowerCase() === name.toLowerCase());

  const handleCreate = async () => {
    const colors = Object.values(PropertyColor);
    const option = createOption(name, colors[options.length % colors.length]);
    setQuery("");
    await update({ ...property, options: [...options, option] });
    onSelect(option.id);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) {
      return;
    }
    event.preventDefault();
    if (matches.length && name) {
      onSelect(matches[0].id);
    } else if (canCreate) {
      void handleCreate();
    }
  };

  return (
    <>
      <SearchField
        autoFocus
        value={query}
        maxLength={PropertyValidation.maxNameLength}
        placeholder={
          can.update ? t("Search or create an option") : t("Search options")
        }
        aria-label={t("Search options")}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {matches.map((option) => (
        <Choice
          key={option.id}
          type="button"
          aria-pressed={selectedIds.includes(option.id)}
          onClick={() => onSelect(option.id)}
        >
          <Grow>
            <OptionTag
              option={option}
              isStatus={property.type === PropertyType.Status}
            />
          </Grow>
          {selectedIds.includes(option.id) && <CheckmarkIcon size={18} />}
        </Choice>
      ))}
      {canCreate && (
        <Choice type="button" onClick={handleCreate}>
          {t("Create “{{ name }}”", { name })}
        </Choice>
      )}
    </>
  );
});

const Grow = styled.span`
  display: flex;
  flex-grow: 1;
  min-width: 0;
`;
