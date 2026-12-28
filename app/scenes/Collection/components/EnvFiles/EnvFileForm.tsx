import type * as React from "react";
import { observer } from "mobx-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { toast } from "sonner";
import { s } from "@shared/styles";
import { EnvFileEnvironment } from "@shared/types";
import {
  compareEnvFiles,
  envFileName,
  environmentFromFileName,
} from "@shared/utils/envFile";
import { errToString } from "@shared/utils/error";
import { EnvFileValidation } from "@shared/validations";
import type Collection from "~/models/Collection";
import type EnvFile from "~/models/EnvFile";
import type { EnvFileVersion } from "~/stores/EnvFilesStore";
import Button from "~/components/Button";
import Flex from "~/components/Flex";
import Input from "~/components/Input";
import { InputSelect } from "~/components/InputSelect";
import Text from "~/components/Text";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { getEnvironments } from "./environments";

type Props = {
  /** The collection that the env file belongs to. */
  collection: Collection;
  /** The env file to edit, leave empty to add one. */
  file?: EnvFile;
  /** The content that is edited. */
  version?: EnvFileVersion;
};

/** A form that adds or edits an env file. */
export const EnvFileForm = observer(function EnvFileForm({
  collection,
  file,
  version,
}: Props) {
  const { t } = useTranslation();
  const { dialogs, envFiles } = useStores();
  const can = usePolicy(collection);
  const [environment, setEnvironment] = useState(
    () => file?.environment ?? EnvFileEnvironment.Development
  );
  const [name, setName] = useState(
    () => file?.name ?? envFileName(EnvFileEnvironment.Development)
  );
  const [content, setContent] = useState(version?.content ?? "");
  const [isSaving, setIsSaving] = useState(false);

  const options = getEnvironments(t)
    .filter(
      ({ value }) =>
        value !== EnvFileEnvironment.Production || can.manageProductionEnvFiles
    )
    .map((option) => ({ type: "item" as const, ...option }));

  const isNameValid = EnvFileValidation.nameRegex.test(name);
  const isProductionDenied =
    environmentFromFileName(name) === EnvFileEnvironment.Production &&
    !can.manageProductionEnvFiles;
  const changes = compareEnvFiles(version?.content ?? "", content);
  const summary = [
    { label: t("Added"), keys: changes.added },
    { label: t("Changed"), keys: changes.changed },
    { label: t("Removed"), keys: changes.removed },
  ].filter(({ keys }) => keys.length > 0);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    setName(next);

    // The environment follows the name of a new file, until they are set apart.
    const guess = environmentFromFileName(next);
    if (!file && guess && options.some(({ value }) => value === guess)) {
      setEnvironment(guess);
    }
  };

  const handleEnvironmentChange = (value: string) => {
    const next = options.find((option) => option.value === value)?.value;
    if (!next) {
      return;
    }
    if (!file && name === envFileName(environment)) {
      setName(envFileName(next));
    }
    setEnvironment(next);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSaving(true);
    try {
      const fields = { name, environment, content };
      if (file && version) {
        await envFiles.updateFile(file, version, fields);
      } else {
        await envFiles.createFile(collection.id, fields);
      }
      dialogs.closeAllModals();
    } catch (err) {
      toast.error(errToString(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} autoComplete="off">
      <Fields>
        <Input
          label={t("File name")}
          value={name}
          onChange={handleNameChange}
          maxLength={EnvFileValidation.maxNameLength}
          error={
            name && !isNameValid
              ? t("Use letters, numbers, dots, dashes, and underscores only.")
              : isProductionDenied
                ? t(
                    "Only managers of this collection can add production files."
                  )
                : undefined
          }
          spellCheck={false}
          autoCapitalize="none"
          required
          margin={0}
          flex
        />
        <InputSelect
          label={t("Environment")}
          options={options}
          value={environment}
          onChange={handleEnvironmentChange}
        />
      </Fields>
      <ContentInput
        type="textarea"
        label={t("Variables")}
        placeholder={"API_KEY=…\nDATABASE_URL=…"}
        value={content}
        onChange={(event: React.ChangeEvent<HTMLTextAreaElement>) =>
          setContent(event.target.value)
        }
        maxLength={EnvFileValidation.maxContentLength}
        rows={7}
        spellCheck={false}
        autoCapitalize="none"
        autoCorrect="off"
        autoFocus
      />
      <Summary aria-live="polite">
        {summary.length ? (
          summary.map(({ label, keys }) => (
            <li key={label}>
              <strong>{label}</strong> <Keys>{keys.join(", ")}</Keys>
            </li>
          ))
        ) : (
          <li>
            {file
              ? t("No variables changed")
              : t("Paste a whole .env file, or type one variable per line.")}
          </li>
        )}
      </Summary>
      <Flex justify="space-between" align="center" gap={12}>
        <Text type="tertiary" size="small">
          {t("Values are encrypted when saved.")}
        </Text>
        <Button
          type="submit"
          disabled={isSaving || !isNameValid || isProductionDenied}
        >
          {isSaving ? `${t("Saving")}…` : file ? t("Save") : t("Add")}
        </Button>
      </Flex>
    </form>
  );
});

const Fields = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 12px 16px;
  margin-bottom: 16px;
`;

const ContentInput = styled(Input)`
  textarea {
    font-family: ${s("fontFamilyMono")};
    font-size: 13px;
    line-height: 1.6;
    white-space: pre;
    overflow-x: auto;
  }
`;

const Summary = styled.ul`
  max-height: 96px;
  margin: 8px 0 16px;
  padding: 0;
  overflow-y: auto;
  list-style: none;
  font-size: 13px;
  line-height: 1.6;
  color: ${s("textTertiary")};

  strong {
    font-weight: 500;
    color: ${s("textSecondary")};
  }
`;

const Keys = styled.span`
  overflow-wrap: anywhere;
  font-family: ${s("fontFamilyMono")};
  font-size: 12px;
`;
