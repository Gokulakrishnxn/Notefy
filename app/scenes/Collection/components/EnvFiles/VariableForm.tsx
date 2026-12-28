import type * as React from "react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { s } from "@shared/styles";
import type { EnvVariable } from "@shared/utils/envFile";
import { envKeyRegex, parseEnvFile } from "@shared/utils/envFile";
import Button from "~/components/Button";
import { COMPACT_VIEW_WIDTH } from "../ViewControls";

type Props = {
  /** The variable to edit, leave empty to add one. */
  variable?: EnvVariable;
  /** Callback to save the variables, returns whether that worked. */
  onSave: (variables: EnvVariable[]) => Promise<boolean>;
  onCancel: () => void;
};

/** A row that adds or edits a variable. */
export function VariableForm({ variable, onSave, onCancel }: Props) {
  const { t } = useTranslation();
  const [key, setKey] = useState(variable?.key ?? "");
  const [value, setValue] = useState(variable?.value ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const isValid = envKeyRegex.test(key);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isValid || isSaving) {
      return;
    }
    setIsSaving(true);
    if (!(await onSave([{ key, value }]))) {
      setIsSaving(false);
    }
  };

  // Pasting KEY=value into the name fills both fields.
  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = parseEnvFile(event.clipboardData.getData("text/plain"));
    if (key || !pasted.length) {
      return;
    }
    event.preventDefault();
    if (pasted.length > 1) {
      void onSave(pasted);
      return;
    }
    setKey(pasted[0].key);
    setValue(pasted[0].value);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.stopPropagation();
      onCancel();
    }
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      void handleSubmit(event);
    }
  };

  return (
    <Form onSubmit={handleSubmit} onKeyDown={handleKeyDown} autoComplete="off">
      <Field
        aria-label={t("Name")}
        placeholder="API_KEY"
        value={key}
        onChange={(event) => setKey(event.target.value.trim())}
        onPaste={handlePaste}
        aria-invalid={!!key && !isValid}
        readOnly={!!variable}
        autoFocus={!variable}
        autoCapitalize="none"
        spellCheck={false}
      />
      <ValueField
        aria-label={t("Value")}
        placeholder={t("Value")}
        value={value}
        onChange={(event) => setValue(event.target.value)}
        rows={1}
        autoFocus={!!variable}
        autoCapitalize="none"
        spellCheck={false}
      />
      <Buttons>
        <Button type="button" onClick={onCancel} neutral>
          {t("Cancel")}
        </Button>
        <Button type="submit" disabled={!isValid || isSaving}>
          {t("Save")}
        </Button>
      </Buttons>
    </Form>
  );
}

const Form = styled.form`
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto;
  align-items: start;
  gap: 8px;
  padding: 8px 12px;
  border-top: 1px solid ${s("divider")};

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const Field = styled.input`
  width: 100%;
  height: 32px;
  padding: 5px 8px;
  border: 1px solid ${s("inputBorder")};
  border-radius: 6px;
  outline: none;
  font-family: ${s("fontFamilyMono")};
  font-size: 13px;
  line-height: 20px;
  color: ${s("text")};
  background: ${s("background")};

  &:focus {
    border-color: ${s("inputBorderFocused")};
  }

  &[aria-invalid="true"] {
    border-color: ${s("danger")};
  }

  &:read-only {
    color: ${s("textTertiary")};
    background: none;
  }

  /* iOS zooms the page when a smaller input gets focus */
  @media (pointer: coarse) {
    height: 44px;
    padding-block: 11px;
    font-size: 16px;
  }
`;

const ValueField = styled(Field).attrs({ as: "textarea" })`
  field-sizing: content;
  height: auto;
  min-height: 32px;
  max-height: 200px;
  resize: none;
  overflow-wrap: anywhere;
`;

const Buttons = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
`;
