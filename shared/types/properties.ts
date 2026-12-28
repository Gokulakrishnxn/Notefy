/** The kinds of property that a collection can define for its documents. */
export enum PropertyType {
  Text = "text",
  Number = "number",
  Status = "status",
  Select = "select",
  MultiSelect = "multiSelect",
  Date = "date",
  Checkbox = "checkbox",
  Url = "url",
  Person = "person",
}

/** The colors that a select option can have. */
export enum PropertyColor {
  Gray = "gray",
  Brown = "brown",
  Orange = "orange",
  Yellow = "yellow",
  Green = "green",
  Blue = "blue",
  Purple = "purple",
  Pink = "pink",
  Red = "red",
}

/** A choice in a select or multi-select property. */
export type PropertyOption = {
  id: string;
  name: string;
  color: PropertyColor;
};

/** A property that every document in a collection can have a value for. */
export type PropertyDefinition = {
  id: string;
  name: string;
  type: PropertyType;
  /** The choices, for status, select and multi-select properties. */
  options?: PropertyOption[];
};

/** The value of a property. Select and person values hold ids. */
export type PropertyValue = string | number | boolean | string[] | null;

/** The property values of a document, by property id. */
export type PropertyValues = Record<string, PropertyValue>;
