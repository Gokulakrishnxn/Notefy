import { format as formatDate } from "date-fns";
import { observer } from "mobx-react";
import { CheckmarkIcon } from "outline-icons";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import styled, { css } from "styled-components";
import { Calendar } from "@shared/components/Calendar";
import { ellipsis, hover, s } from "@shared/styles";
import {
  PropertyType,
  type PropertyDefinition,
  type PropertyValue,
} from "@shared/types";
import { dateLocale, parseISODate, toISODate } from "@shared/utils/date";
import { sanitizeUrl } from "@shared/utils/urls";
import { PropertyValidation } from "@shared/validations";
import type Document from "~/models/Document";
import { Avatar, AvatarSize } from "~/components/Avatar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/primitives/Popover";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import useUserLocale from "~/hooks/useUserLocale";
import { Choice, SearchField } from "./Choice";
import { OptionTag } from "./OptionTag";
import { OptionsEditor } from "./OptionsEditor";
import { hasOptions, selectedOptions, valueToIds } from "./utils";

type Props = {
  /** The document that has the value. */
  document: Document;
  /** The property to show and edit. */
  property: PropertyDefinition;
  /** Whether to show nothing instead of "Empty" when there is no value. */
  hideEmpty?: boolean;
  /** Whether the value can not be edited, whatever the policy says. */
  readOnly?: boolean;
};

/** Shows the value of a property, and edits it in place when permitted. */
export const PropertyField = observer(function PropertyField({
  document,
  property,
  hideEmpty,
  readOnly,
}: Props) {
  const { t } = useTranslation();
  const can = usePolicy(document);
  const canEdit = !!can.update && !readOnly;
  const value = document.properties[property.id];

  const handleChange = React.useCallback(
    async (next: PropertyValue) => {
      try {
        await document.saveProperty(property.id, next);
      } catch (_err) {
        toast.error(t("Couldn’t save the change. Try again?"));
      }
    },
    [document, property.id, t]
  );

  if (property.type === PropertyType.Checkbox) {
    return (
      <CheckboxLabel>
        <input
          type="checkbox"
          aria-label={property.name}
          checked={value === true}
          disabled={!canEdit}
          onChange={(event) => handleChange(event.target.checked)}
        />
      </CheckboxLabel>
    );
  }

  const content = <PropertyContent document={document} property={property} />;
  const isEmpty = value === undefined || value === null || value === "";
  const shown =
    isEmpty || (Array.isArray(value) && !value.length) ? (
      hideEmpty ? null : (
        <Placeholder>{t("Empty")}</Placeholder>
      )
    ) : (
      content
    );

  if (!canEdit) {
    return <Value as="div">{shown}</Value>;
  }

  if (
    property.type === PropertyType.Text ||
    property.type === PropertyType.Number ||
    property.type === PropertyType.Url
  ) {
    return (
      <TextField property={property} value={value} onChange={handleChange}>
        {shown}
      </TextField>
    );
  }

  return (
    <PickerField
      document={document}
      property={property}
      value={value}
      onChange={handleChange}
    >
      {shown}
    </PickerField>
  );
});

/** The value of a property without any controls. */
const PropertyContent = observer(function PropertyContent({
  document,
  property,
}: {
  document: Document;
  property: PropertyDefinition;
}) {
  const { users } = useStores();
  const locale = dateLocale(useUserLocale());
  const value = document.properties[property.id];

  if (hasOptions(property.type)) {
    return (
      <Tags>
        {selectedOptions(document, property).map((option) => (
          <OptionTag
            key={option.id}
            option={option}
            isStatus={property.type === PropertyType.Status}
          />
        ))}
      </Tags>
    );
  }
  if (property.type === PropertyType.Person) {
    return (
      <Tags>
        {valueToIds(value).map((id) => {
          const user = users.get(id);
          return user ? (
            <Person key={id}>
              <Avatar model={user} size={AvatarSize.Toast} />
              {user.name}
            </Person>
          ) : null;
        })}
      </Tags>
    );
  }
  if (property.type === PropertyType.Date && typeof value === "string") {
    const date = parseISODate(value);
    return <>{date ? formatDate(date, "PP", { locale }) : null}</>;
  }
  if (property.type === PropertyType.Url && typeof value === "string") {
    const href = sanitizeUrl(
      /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`
    );
    return (
      <UrlLink
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(event) => event.stopPropagation()}
      >
        {value.replace(/^https?:\/\/(www\.)?/, "")}
      </UrlLink>
    );
  }
  return <>{typeof value === "boolean" ? null : value}</>;
});

type FieldProps = {
  property: PropertyDefinition;
  value: PropertyValue | undefined;
  onChange: (value: PropertyValue) => void;
  children: React.ReactNode;
};

/** A value that turns into an input when it is clicked. */
function TextField({ property, value, onChange, children }: FieldProps) {
  const [isEditing, setIsEditing] = React.useState(false);
  const isCancelled = React.useRef(false);
  const initial = typeof value === "boolean" ? "" : String(value ?? "");

  const handleBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    setIsEditing(false);
    const text = event.target.value.trim();
    if (isCancelled.current || text === initial) {
      return;
    }
    if (!text) {
      onChange(null);
      return;
    }
    if (property.type !== PropertyType.Number) {
      onChange(text);
      return;
    }
    const number = Number(text.replace(/,/g, ""));
    if (Number.isFinite(number)) {
      onChange(number);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing) {
      return;
    }
    if (event.key === "Enter") {
      event.currentTarget.blur();
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      isCancelled.current = true;
      event.currentTarget.blur();
    }
  };

  if (isEditing) {
    return (
      <TextInput
        autoFocus
        aria-label={property.name}
        defaultValue={initial}
        inputMode={
          property.type === PropertyType.Number ? "decimal" : undefined
        }
        maxLength={PropertyValidation.maxValueLength}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
      />
    );
  }

  const handleEdit = () => {
    isCancelled.current = false;
    setIsEditing(true);
  };

  return (
    <Value
      as="div"
      role="button"
      tabIndex={0}
      aria-label={property.name}
      $interactive
      onClick={handleEdit}
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === "Enter" && event.target === event.currentTarget) {
          event.preventDefault();
          handleEdit();
        }
      }}
    >
      {children}
    </Value>
  );
}

/** A value that opens a popover with the choices when it is clicked. */
function PickerField({
  document,
  property,
  value,
  onChange,
  children,
}: FieldProps & { document: Document }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const isMultiple =
    property.type === PropertyType.MultiSelect ||
    property.type === PropertyType.Person;

  const handleSelect = (id: string) => {
    const ids = valueToIds(value);
    if (isMultiple) {
      const next = ids.includes(id)
        ? ids.filter((existing) => existing !== id)
        : [...ids, id];
      onChange(next.length ? next : null);
      return;
    }
    onChange(ids.includes(id) ? null : id);
    setIsOpen(false);
  };

  const isDate = property.type === PropertyType.Date;

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger>
        <Value type="button" aria-label={property.name} $interactive>
          {children}
        </Value>
      </PopoverTrigger>
      <PopoverContent
        aria-label={property.name}
        align="start"
        width={isDate ? 292 : 260}
        shrink
      >
        {isDate ? (
          <DateChoice
            value={typeof value === "string" ? value : undefined}
            onSelect={(next) => {
              onChange(next);
              setIsOpen(false);
            }}
          />
        ) : property.type === PropertyType.Person ? (
          <PersonChoices
            selectedIds={valueToIds(value)}
            onSelect={handleSelect}
          />
        ) : (
          <OptionsEditor
            collectionId={document.collectionId}
            property={property}
            selectedIds={valueToIds(value)}
            onSelect={handleSelect}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

function DateChoice({
  value,
  onSelect,
}: {
  value: string | undefined;
  onSelect: (value: string | null) => void;
}) {
  const { t } = useTranslation();
  const locale = dateLocale(useUserLocale());
  const selected = value ? (parseISODate(value) ?? undefined) : undefined;

  return (
    <>
      <Calendar
        mode="single"
        selected={selected}
        defaultMonth={selected}
        locale={locale}
        onSelect={(date) => onSelect(date ? toISODate(date) : null)}
      />
      {selected && (
        <Choice type="button" onClick={() => onSelect(null)}>
          {t("Clear")}
        </Choice>
      )}
    </>
  );
}

const PersonChoices = observer(function PersonChoices({
  selectedIds,
  onSelect,
}: {
  selectedIds: string[];
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation();
  const { users } = useStores();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    void users.fetchPage(query ? { query } : undefined);
  }, [users, query]);

  const matches = users.activeOrInvited.filter((user) =>
    user.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <>
      <SearchField
        autoFocus
        value={query}
        placeholder={`${t("Search people")}…`}
        aria-label={t("Search people")}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.slice(0, 50).map((user) => (
        <Choice
          key={user.id}
          type="button"
          aria-pressed={selectedIds.includes(user.id)}
          onClick={() => onSelect(user.id)}
        >
          <Avatar model={user} size={AvatarSize.Medium} showHoverCard={false} />
          <ChoiceLabel>{user.name}</ChoiceLabel>
          {selectedIds.includes(user.id) && <CheckmarkIcon size={18} />}
        </Choice>
      ))}
    </>
  );
});

const ChoiceLabel = styled.span`
  ${ellipsis()}
  flex-grow: 1;
`;

const Value = styled.button<{ $interactive?: boolean }>`
  ${ellipsis()}
  display: flex;
  align-items: center;
  width: 100%;
  min-width: 0;
  min-height: 30px;
  padding: 4px 8px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-size: 14px;
  line-height: 22px;
  text-align: start;
  color: ${s("text")};

  ${(props) =>
    props.$interactive &&
    css`
      cursor: var(--pointer);

      &:${hover},
      &:focus-visible,
      &[aria-expanded="true"] {
        outline: none;
        background: ${s("listItemHoverBackground")};
      }
    `}
`;

const Placeholder = styled.span`
  color: ${s("placeholder")};
`;

const TextInput = styled.input`
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 4px 8px;
  border: 0;
  border-radius: 6px;
  outline: none;
  font-size: 14px;
  color: ${s("text")};
  background: ${s("background")};
  box-shadow: 0 0 0 1px ${s("inputBorderFocused")} inset;
`;

const Tags = styled.span`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
`;

const Person = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
`;

const UrlLink = styled.a`
  ${ellipsis()}
  color: ${s("text")};
  text-decoration: underline;
  text-decoration-color: ${s("placeholder")};
  text-underline-offset: 2px;
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  min-height: 30px;
  padding: 0 8px;

  input {
    width: 16px;
    height: 16px;
    margin: 0;
    accent-color: ${s("accent")};
    cursor: var(--pointer);
  }
`;
