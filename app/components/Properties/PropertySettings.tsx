import type { TFunction } from "i18next";
import { observer } from "mobx-react";
import { CloseIcon, PlusIcon, TrashIcon } from "outline-icons";
import * as React from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { ellipsis, hover, s } from "@shared/styles";
import {
  PropertyColor,
  PropertyType,
  type PropertyDefinition,
  type PropertyOption,
} from "@shared/types";
import { PropertyValidation } from "@shared/validations";
import type Collection from "~/models/Collection";
import { ArrowLeftIcon, ArrowRightIcon } from "~/components/Icons/ArrowIcon";
import NudeButton from "~/components/NudeButton";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/primitives/Popover";
import usePolicy from "~/hooks/usePolicy";
import { Choice, SearchField } from "./Choice";
import { PropertyIcon } from "./PropertyIcon";
import { usePropertySchema } from "./usePropertySchema";
import {
  createOption,
  hasOptions,
  propertyColors,
  propertyTypeName,
} from "./utils";

type NameProps = {
  /** The collection that defines the property. */
  collection: Collection;
  /** The property to show the name of. */
  property: PropertyDefinition;
  /** Whether the name heads a column, which can be moved left or right. */
  isColumn?: boolean;
};

/** The name of a property, which opens its settings when permitted. */
export const PropertyName = observer(function PropertyName({
  collection,
  property,
  isColumn,
}: NameProps) {
  const can = usePolicy(collection);
  const [isOpen, setIsOpen] = React.useState(false);

  const label = (
    <>
      <PropertyIcon type={property.type} size={18} />
      <Label>{property.name}</Label>
    </>
  );

  if (!can.update) {
    return <Name as="div">{label}</Name>;
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger>
        <Name type="button">{label}</Name>
      </PopoverTrigger>
      <PopoverContent
        aria-label={property.name}
        align="start"
        width={280}
        shrink
      >
        <PropertyForm
          collection={collection}
          property={property}
          isColumn={isColumn}
          onClose={() => setIsOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
});

const PropertyForm = observer(function PropertyForm({
  collection,
  property,
  isColumn,
  onClose,
}: NameProps & { onClose: () => void }) {
  const { t } = useTranslation();
  const { update, remove, move } = usePropertySchema(collection);
  const index = collection.propertySchema.findIndex(
    ({ id }) => id === property.id
  );
  const previous = collection.propertySchema[index - 1];
  const next = collection.propertySchema[index + 1];
  const options = property.options ?? [];

  const handleOptionChange = (option: PropertyOption) =>
    update({
      ...property,
      options: options.map((existing) =>
        existing.id === option.id ? option : existing
      ),
    });

  const handleAddOption = () => {
    const colors = Object.values(PropertyColor);
    const names = new Set(options.map((option) => option.name));
    let name = t("New option");
    for (let i = 2; names.has(name); i++) {
      name = `${t("New option")} ${i}`;
    }
    void update({
      ...property,
      options: [
        ...options,
        createOption(name, colors[options.length % colors.length]),
      ],
    });
  };

  return (
    <>
      <NameInput
        label={t("Property name")}
        value={property.name}
        onChange={(name) => update({ ...property, name })}
      />
      {hasOptions(property.type) && (
        <>
          <Subheading>{t("Options")}</Subheading>
          {options.map((option) => (
            <OptionRow key={option.id}>
              <ColorSelect
                aria-label={t("Color of {{ name }}", { name: option.name })}
                value={option.color}
                $color={propertyColors[option.color]}
                onChange={(event) => {
                  const color = Object.values(PropertyColor).find(
                    (value) => value === event.target.value
                  );
                  if (color) {
                    void handleOptionChange({ ...option, color });
                  }
                }}
              >
                {Object.values(PropertyColor).map((color) => (
                  <option key={color} value={color}>
                    {colorName(color, t)}
                  </option>
                ))}
              </ColorSelect>
              <NameInput
                label={t("Option name")}
                value={option.name}
                onChange={(name) => handleOptionChange({ ...option, name })}
              />
              <NudeButton
                aria-label={t("Delete {{ name }}", { name: option.name })}
                onClick={() =>
                  update({
                    ...property,
                    options: options.filter(({ id }) => id !== option.id),
                  })
                }
              >
                <CloseIcon size={18} />
              </NudeButton>
            </OptionRow>
          ))}
          <Choice
            type="button"
            disabled={options.length >= PropertyValidation.maxOptions}
            onClick={handleAddOption}
          >
            <PlusIcon size={18} />
            {t("Add an option")}
          </Choice>
        </>
      )}
      <Separator />
      {isColumn && previous && (
        <Choice
          type="button"
          onClick={() => {
            onClose();
            void move(property.id, previous.id);
          }}
        >
          <ArrowLeftIcon size={18} />
          {t("Move left")}
        </Choice>
      )}
      {isColumn && next && (
        <Choice
          type="button"
          onClick={() => {
            onClose();
            void move(property.id, next.id);
          }}
        >
          <ArrowRightIcon size={18} />
          {t("Move right")}
        </Choice>
      )}
      <Choice
        type="button"
        onClick={() => {
          onClose();
          void remove(property.id);
        }}
      >
        <TrashIcon size={18} />
        {t("Delete property")}
      </Choice>
    </>
  );
});

type AddProps = {
  /** The collection to add the property to. */
  collection: Collection;
  /** The button that opens the list of types. */
  children: React.ReactElement;
};

/** Lists the types of property, and adds the one that is chosen. */
export function AddProperty({ collection, children }: AddProps) {
  const { t } = useTranslation();
  const { add } = usePropertySchema(collection);
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger>{children}</PopoverTrigger>
      <PopoverContent
        aria-label={t("Add a property")}
        align="start"
        width={220}
        shrink
      >
        {Object.values(PropertyType).map((type) => (
          <Choice
            key={type}
            type="button"
            onClick={() => {
              setIsOpen(false);
              void add(type);
            }}
          >
            <PropertyIcon type={type} />
            {propertyTypeName(type, t)}
          </Choice>
        ))}
      </PopoverContent>
    </Popover>
  );
}

/** A text input that saves when it loses focus or enter is pressed. */
function NameInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    const next = event.target.value.trim();
    if (!next) {
      event.target.value = value;
    } else if (next !== value) {
      onChange(next);
    }
  };

  return (
    <SearchField
      key={value}
      aria-label={label}
      defaultValue={value}
      maxLength={PropertyValidation.maxNameLength}
      onBlur={handleBlur}
      onKeyDown={(event) => {
        if (event.key === "Enter" && !event.nativeEvent.isComposing) {
          event.currentTarget.blur();
        }
      }}
    />
  );
}

function colorName(color: PropertyColor, t: TFunction): string {
  switch (color) {
    case PropertyColor.Gray:
      return t("Gray");
    case PropertyColor.Brown:
      return t("Brown");
    case PropertyColor.Orange:
      return t("Orange");
    case PropertyColor.Yellow:
      return t("Yellow");
    case PropertyColor.Green:
      return t("Green");
    case PropertyColor.Blue:
      return t("Blue");
    case PropertyColor.Purple:
      return t("Purple");
    case PropertyColor.Pink:
      return t("Pink");
    case PropertyColor.Red:
      return t("Red");
  }
}

const Label = styled.span`
  ${ellipsis()}
`;

const Name = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 0 6px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-size: 14px;
  text-align: start;
  color: ${s("textTertiary")};

  svg {
    flex-shrink: 0;
  }

  &:is(button) {
    cursor: var(--pointer);

    &:${hover},
    &:focus-visible,
    &[aria-expanded="true"] {
      outline: none;
      background: ${s("listItemHoverBackground")};
    }
  }
`;

const Subheading = styled.div`
  margin: 8px 8px 4px;
  font-size: 12px;
  font-weight: 500;
  color: ${s("textTertiary")};
`;

const OptionRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 4px;

  ${SearchField} {
    margin: 0;
  }
`;

// The native list of colors opens from a swatch of the current one.
const ColorSelect = styled.select<{ $color: string }>`
  appearance: none;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin-inline-start: 4px;
  border: 0;
  border-radius: 50%;
  color: transparent;
  background: ${(props) => props.$color};
  cursor: var(--pointer);

  option {
    color: ${s("text")};
    background: ${s("menuBackground")};
  }
`;

const Separator = styled.hr`
  height: 1px;
  margin: 6px 0;
  border: 0;
  background: ${s("divider")};
`;
