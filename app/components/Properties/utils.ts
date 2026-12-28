import type { TFunction } from "i18next";
import { v4 as uuidv4 } from "uuid";
import {
  PropertyColor,
  PropertyType,
  type PropertyDefinition,
  type PropertyOption,
  type PropertyValue,
} from "@shared/types";
import type Document from "~/models/Document";

/** The text and background tint of each option color. */
export const propertyColors: Record<PropertyColor, string> = {
  [PropertyColor.Gray]: "#8C8A85",
  [PropertyColor.Brown]: "#A27763",
  [PropertyColor.Orange]: "#D9730D",
  [PropertyColor.Yellow]: "#CB9433",
  [PropertyColor.Green]: "#448361",
  [PropertyColor.Blue]: "#337EA9",
  [PropertyColor.Purple]: "#9065B0",
  [PropertyColor.Pink]: "#C14C8A",
  [PropertyColor.Red]: "#D44C47",
};

/**
 * Moves a property to the position of another one, which shifts to make room.
 *
 * @param properties the properties in their current order.
 * @param id the id of the property to move.
 * @param targetId the id of the property that is at the new position.
 * @returns the properties in their new order.
 */
export function moveProperty(
  properties: PropertyDefinition[],
  id: string,
  targetId: string
): PropertyDefinition[] {
  const property = properties.find((existing) => existing.id === id);
  const index = properties.findIndex((existing) => existing.id === targetId);
  if (!property || index === -1) {
    return properties;
  }

  const result = properties.filter((existing) => existing.id !== id);
  result.splice(index, 0, property);
  return result;
}

/**
 * Whether the values of a property are chosen from its options.
 *
 * @param type the type of the property.
 * @returns true if the property has options.
 */
export function hasOptions(type: PropertyType): boolean {
  return (
    type === PropertyType.Status ||
    type === PropertyType.Select ||
    type === PropertyType.MultiSelect
  );
}

/**
 * Whether documents can be grouped into board columns by a property.
 *
 * @param property the property.
 * @returns true if each document has at most one of a fixed set of values.
 */
export function isGroupable(property: PropertyDefinition): boolean {
  return (
    property.type === PropertyType.Status ||
    property.type === PropertyType.Select
  );
}

/**
 * Get the translated name of a property type.
 *
 * @param type the property type.
 * @param t the translation function.
 * @returns the name.
 */
export function propertyTypeName(type: PropertyType, t: TFunction): string {
  switch (type) {
    case PropertyType.Text:
      return t("Text");
    case PropertyType.Number:
      return t("Number");
    case PropertyType.Status:
      return t("Status");
    case PropertyType.Select:
      return t("Select");
    case PropertyType.MultiSelect:
      return t("Multi-select");
    case PropertyType.Date:
      return t("Date");
    case PropertyType.Checkbox:
      return t("Checkbox");
    case PropertyType.Url:
      return t("URL");
    case PropertyType.Person:
      return t("Person");
  }
}

/**
 * Create a new option.
 *
 * @param name the name of the option.
 * @param color the color of the option.
 * @returns the option.
 */
export function createOption(
  name: string,
  color: PropertyColor
): PropertyOption {
  return { id: uuidv4(), name, color };
}

/**
 * Create a new property with a default name and, for a status, options.
 *
 * @param type the type of the property.
 * @param existing the properties that the collection already has.
 * @param t the translation function.
 * @returns the property.
 */
export function createProperty(
  type: PropertyType,
  existing: PropertyDefinition[],
  t: TFunction
): PropertyDefinition {
  const base = propertyTypeName(type, t);
  const names = new Set(existing.map((property) => property.name));
  let name = base;
  for (let i = 2; names.has(name); i++) {
    name = `${base} ${i}`;
  }

  return {
    id: uuidv4(),
    name,
    type,
    options:
      type === PropertyType.Status
        ? [
            createOption(t("Not started"), PropertyColor.Gray),
            createOption(t("In progress"), PropertyColor.Blue),
            createOption(t("Done"), PropertyColor.Green),
          ]
        : hasOptions(type)
          ? []
          : undefined,
  };
}

/**
 * Get the ids that a status, select, multi-select or person value holds.
 *
 * @param value the stored value.
 * @returns the ids, empty when there is no value.
 */
export function valueToIds(value: PropertyValue | undefined): string[] {
  if (Array.isArray(value)) {
    return value;
  }
  return typeof value === "string" && value ? [value] : [];
}

/**
 * Get the options that a document has selected, in the order of the property.
 *
 * @param document the document.
 * @param property the property.
 * @returns the selected options.
 */
export function selectedOptions(
  document: Document,
  property: PropertyDefinition
): PropertyOption[] {
  const ids = valueToIds(document.properties[property.id]);
  return (property.options ?? []).filter((option) => ids.includes(option.id));
}

/** Compares values so that missing ones are last in either direction. */
function compareValues(
  a: string | number | undefined,
  b: string | number | undefined,
  direction: "asc" | "desc"
): number {
  if (a === undefined || b === undefined) {
    return a === b ? 0 : a === undefined ? 1 : -1;
  }
  const result =
    typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b), undefined, { numeric: true });
  return direction === "asc" ? result : -result;
}

/** Returns the value of a property that documents are ordered by. */
function sortValue(
  document: Document,
  property: PropertyDefinition,
  userName: (id: string) => string | undefined
): string | number | undefined {
  const value = document.properties[property.id];

  if (hasOptions(property.type)) {
    const [first] = selectedOptions(document, property);
    return first ? property.options?.indexOf(first) : undefined;
  }
  if (property.type === PropertyType.Person) {
    return userName(valueToIds(value)[0] ?? "");
  }
  if (property.type === PropertyType.Checkbox) {
    return value === true ? 1 : 0;
  }
  return typeof value === "number" || (typeof value === "string" && value)
    ? value
    : undefined;
}

/**
 * Sort documents by the value of a property. Documents without a value are last.
 *
 * @param documents the documents to sort.
 * @param property the property, or undefined to sort by title.
 * @param direction the direction to sort in.
 * @param userName returns the name of a user, for person properties.
 * @returns a new sorted array.
 */
export function sortByProperty(
  documents: Document[],
  property: PropertyDefinition | undefined,
  direction: "asc" | "desc",
  userName: (id: string) => string | undefined
): Document[] {
  const value = (document: Document) =>
    property
      ? sortValue(document, property, userName)
      : document.title || undefined;

  return [...documents].sort((a, b) =>
    compareValues(value(a), value(b), direction)
  );
}
