import copy from "copy-to-clipboard";
import { observer } from "mobx-react";
import {
  CollapsedIcon,
  CopyIcon,
  DownloadIcon,
  EditIcon,
  EyeIcon,
  PadlockIcon,
  PlusIcon,
  TrashIcon,
} from "outline-icons";
import type { ReactNode } from "react";
import { useEffect, useId, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { toast } from "sonner";
import { hover, s } from "@shared/styles";
import { EnvFileEnvironment } from "@shared/types";
import type { EnvVariable } from "@shared/utils/envFile";
import {
  parseEnvFile,
  removeEnvVariable,
  setEnvVariable,
} from "@shared/utils/envFile";
import { errToString } from "@shared/utils/error";
import type Collection from "~/models/Collection";
import type EnvFile from "~/models/EnvFile";
import type { EnvFileVersion } from "~/stores/EnvFilesStore";
import ConfirmationDialog from "~/components/ConfirmationDialog";
import NudeButton from "~/components/NudeButton";
import Time from "~/components/Time";
import Tooltip from "~/components/Tooltip";
import usePolicy from "~/hooks/usePolicy";
import useStores from "~/hooks/useStores";
import { download } from "~/utils/download";
import { COMPACT_VIEW_WIDTH } from "../ViewControls";
import { EnvFileForm } from "./EnvFileForm";
import { VariableForm } from "./VariableForm";

type Props = {
  collection: Collection;
  file: EnvFile;
  /** Whether the variables are shown at first. */
  defaultExpanded: boolean;
};

const Mask = "••••••••";

/** An env file that folds open to show its variables. */
export const EnvFileItem = observer(function EnvFileItem({
  collection,
  file,
  defaultExpanded,
}: Props) {
  const { t } = useTranslation();
  const { dialogs, envFiles } = useStores();
  const can = usePolicy(collection);
  const listId = useId();
  const isLocked =
    file.environment === EnvFileEnvironment.Production &&
    !can.manageProductionEnvFiles;
  const [isExpanded, setIsExpanded] = useState(defaultExpanded && !isLocked);
  const [version, setVersion] = useState<EnvFileVersion>();
  const [error, setError] = useState<string>();
  const [editing, setEditing] = useState<string>();
  const [isAdding, setIsAdding] = useState(false);
  const [visible, setVisible] = useState<ReadonlySet<string>>(new Set());
  const variables = useMemo(
    () => (version ? parseEnvFile(version.content) : []),
    [version]
  );

  const load = async () => {
    const latest = await envFiles.fetchContent(file);
    setVersion(latest);
    return latest;
  };

  // Loaded when the file is opened, and again after it was changed elsewhere.
  const { updatedAt } = file;
  const isStale = isExpanded && version?.updatedAt !== updatedAt;
  useEffect(() => {
    if (!isStale) {
      return;
    }
    let isCurrent = true;
    setError(undefined);
    envFiles.fetchContent(file).then(
      (latest) => {
        if (isCurrent) {
          setVersion(latest);
        }
      },
      (err) => {
        if (isCurrent) {
          setError(errToString(err));
        }
      }
    );
    return () => {
      isCurrent = false;
    };
  }, [envFiles, file, isStale, updatedAt]);

  const save = async (update: (content: string) => string) => {
    if (!version) {
      return false;
    }
    try {
      setVersion(
        await envFiles.updateFile(file, version, {
          content: update(version.content),
        })
      );
      setEditing(undefined);
      setIsAdding(false);
      return true;
    } catch (err) {
      toast.error(errToString(err));
      return false;
    }
  };

  const handleSaveVariables = (changed: EnvVariable[]) =>
    save((content) =>
      changed.reduce(
        (text, { key, value }) => setEnvVariable(text, key, value),
        content
      )
    );

  const handleToggle = () => {
    // Values are dropped when the file is closed.
    if (isExpanded) {
      setVersion(undefined);
      setVisible(new Set());
      setEditing(undefined);
      setIsAdding(false);
    }
    setIsExpanded(!isExpanded);
  };

  const handleToggleValue = (key: string) => {
    const next = new Set(visible);
    if (!next.delete(key)) {
      next.add(key);
    }
    setVisible(next);
  };

  const handleCopyValue = ({ value }: EnvVariable) => {
    copy(value, { format: "text/plain" });
    toast.success(t("Value copied"));
  };

  const withContent = async (callback: (latest: EnvFileVersion) => void) => {
    try {
      callback(version && !isStale ? version : await load());
    } catch (err) {
      toast.error(errToString(err));
    }
  };

  const handleCopy = () =>
    withContent(({ content }) => {
      copy(content, { format: "text/plain" });
      toast.success(t("Env file copied"));
    });

  const handleDownload = () =>
    withContent(({ content }) => download(content, file.name));

  const handleEdit = () =>
    withContent((latest) =>
      dialogs.openModal({
        title: t("Edit env file"),
        content: (
          <EnvFileForm collection={collection} file={file} version={latest} />
        ),
      })
    );

  const handleDelete = () =>
    dialogs.openModal({
      title: t("Delete env file"),
      content: (
        <ConfirmationDialog
          onSubmit={() => envFiles.delete(file)}
          submitText={t("Delete")}
          savingText={`${t("Deleting")}…`}
          danger
        >
          {t(
            "Are you sure you want to delete {{ name }}? Its variables cannot be restored.",
            { name: file.name }
          )}
        </ConfirmationDialog>
      ),
    });

  const handleDeleteVariable = ({ key }: EnvVariable) =>
    dialogs.openModal({
      title: t("Delete variable"),
      content: (
        <ConfirmationDialog
          onSubmit={() => save((content) => removeEnvVariable(content, key))}
          submitText={t("Delete")}
          savingText={`${t("Deleting")}…`}
          danger
        >
          {t(
            "Are you sure you want to delete {{ name }}? Its value cannot be restored.",
            { name: key }
          )}
        </ConfirmationDialog>
      ),
    });

  if (isLocked) {
    return (
      <Card>
        <Header>
          <LockedTitle>
            <PadlockIcon size={20} />
            <Name>{file.name}</Name>
            <Meta>{t("Only managers can open this file")}</Meta>
          </LockedTitle>
        </Header>
      </Card>
    );
  }

  return (
    <Card>
      <Header>
        <Toggle
          type="button"
          onClick={handleToggle}
          aria-expanded={isExpanded}
          aria-controls={listId}
        >
          <Disclosure size={20} $expanded={isExpanded} />
          <Name>{file.name}</Name>
          <Meta>
            <Time dateTime={file.updatedAt} addSuffix />
          </Meta>
        </Toggle>
        <Actions>
          <IconButton label={t("Copy env file")} onClick={handleCopy}>
            <CopyIcon size={20} />
          </IconButton>
          <IconButton label={t("Download")} onClick={handleDownload}>
            <DownloadIcon size={20} />
          </IconButton>
          <IconButton label={t("Edit env file")} onClick={handleEdit}>
            <EditIcon size={20} />
          </IconButton>
          <IconButton label={t("Delete env file")} onClick={handleDelete}>
            <TrashIcon size={20} />
          </IconButton>
        </Actions>
      </Header>
      <div id={listId} hidden={!isExpanded}>
        {error ? (
          <Note role="alert">{error}</Note>
        ) : !version ? (
          <Note>{`${t("Loading")}…`}</Note>
        ) : (
          <>
            {!variables.length && !isAdding && (
              <Note>{t("This file has no variables yet.")}</Note>
            )}
            <List>
              {variables.map((variable) =>
                editing === variable.key ? (
                  <li key={variable.key}>
                    <VariableForm
                      variable={variable}
                      onSave={handleSaveVariables}
                      onCancel={() => setEditing(undefined)}
                    />
                  </li>
                ) : (
                  <Row key={variable.key}>
                    <Key>{variable.key}</Key>
                    {visible.has(variable.key) ? (
                      <Value>{variable.value || <em>{t("Empty")}</em>}</Value>
                    ) : (
                      <Value aria-label={t("Hidden value")} $masked>
                        {Mask}
                      </Value>
                    )}
                    <Actions>
                      <IconButton
                        label={
                          visible.has(variable.key)
                            ? t("Hide value")
                            : t("Show value")
                        }
                        context={variable.key}
                        pressed={visible.has(variable.key)}
                        onClick={() => handleToggleValue(variable.key)}
                      >
                        <EyeIcon size={20} />
                      </IconButton>
                      <IconButton
                        label={t("Copy value")}
                        context={variable.key}
                        onClick={() => handleCopyValue(variable)}
                      >
                        <CopyIcon size={20} />
                      </IconButton>
                      <IconButton
                        label={t("Edit value")}
                        context={variable.key}
                        onClick={() => setEditing(variable.key)}
                      >
                        <EditIcon size={20} />
                      </IconButton>
                      <IconButton
                        label={t("Delete variable")}
                        context={variable.key}
                        onClick={() => handleDeleteVariable(variable)}
                      >
                        <TrashIcon size={20} />
                      </IconButton>
                    </Actions>
                  </Row>
                )
              )}
            </List>
            {isAdding ? (
              <VariableForm
                onSave={handleSaveVariables}
                onCancel={() => setIsAdding(false)}
              />
            ) : (
              <AddVariable type="button" onClick={() => setIsAdding(true)}>
                <PlusIcon size={20} />
                {t("Add variable")}
              </AddVariable>
            )}
          </>
        )}
      </div>
    </Card>
  );
});

type IconButtonProps = {
  label: string;
  /** The variable that the button is for, told to screen readers. */
  context?: string;
  /** Whether a toggle is on. */
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
};

function IconButton({
  label,
  context,
  pressed,
  onClick,
  children,
}: IconButtonProps) {
  return (
    <Tooltip content={label}>
      <Action
        onClick={onClick}
        aria-label={context ? `${label}: ${context}` : label}
        $active={pressed}
      >
        {children}
      </Action>
    </Tooltip>
  );
}

const Card = styled.li`
  border: 1px solid ${s("divider")};
  border-radius: 14px;
  overflow: hidden;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  padding-inline-end: 8px;
  background: ${s("sidebarBackground")};
`;

const Toggle = styled.button`
  display: flex;
  flex: 1;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 44px;
  padding: 4px 8px;
  border: 0;
  font-size: 14px;
  text-align: start;
  color: ${s("text")};
  background: none;
  cursor: var(--pointer);

  &:focus-visible {
    outline: 1px solid ${s("textTertiary")};
    outline-offset: -2px;
    border-radius: 8px;
  }
`;

const LockedTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  min-height: 44px;
  padding: 4px 8px;
  font-size: 14px;
  color: ${s("textTertiary")};
`;

const Disclosure = styled(CollapsedIcon)<{ $expanded: boolean }>`
  flex-shrink: 0;
  color: ${s("textTertiary")};
  transition: transform 100ms ease;
  ${(props) => !props.$expanded && "transform: rotate(-90deg);"}
`;

const Name = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ${s("fontFamilyMono")};
  font-size: 13px;
  font-weight: 500;
`;

const Meta = styled.span`
  flex-shrink: 0;
  margin-inline-start: 8px;
  font-size: 13px;
  color: ${s("textTertiary")};

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    ${Toggle} & {
      display: none;
    }
  }
`;

const Actions = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 2px;
`;

const Action = styled(NudeButton).attrs({ size: 28 })<{ $active?: boolean }>`
  display: grid;
  place-items: center;
  border-radius: 6px;
  color: ${(props) =>
    props.$active ? props.theme.text : props.theme.textTertiary};

  &:${hover},
  &:focus-visible {
    color: ${s("text")};
    background: ${s("listItemHoverBackground")};
  }

  &:focus-visible {
    outline: 1px solid ${s("textTertiary")};
  }

  @media (pointer: coarse) {
    width: 40px;
    height: 40px;
  }
`;

const List = styled.ul`
  margin: 0;
  padding: 0;
  list-style: none;
`;

const Row = styled.li`
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr) auto;
  align-items: center;
  column-gap: 12px;
  min-height: 40px;
  padding: 4px 8px 4px 12px;
  border-top: 1px solid ${s("divider")};

  /* the name gets its own line above the value */
  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    grid-template-columns: minmax(0, 1fr) auto;
    padding-block: 8px;

    & > :first-child {
      grid-column: 1 / -1;
    }
  }
`;

const Key = styled.span`
  overflow-wrap: anywhere;
  font-family: ${s("fontFamilyMono")};
  font-size: 13px;
  font-weight: 500;
  color: ${s("text")};
`;

const Value = styled.span<{ $masked?: boolean }>`
  max-height: 160px;
  overflow-y: auto;
  overflow-wrap: anywhere;
  white-space: pre-wrap;
  font-family: ${s("fontFamilyMono")};
  font-size: 13px;
  color: ${(props) =>
    props.$masked ? props.theme.textTertiary : props.theme.textSecondary};
  user-select: ${(props) => (props.$masked ? "none" : "text")};
`;

const AddVariable = styled.button`
  display: flex;
  align-items: center;
  gap: 4px;
  width: 100%;
  min-height: 40px;
  padding: 4px 8px;
  border: 0;
  border-top: 1px solid ${s("divider")};
  font-size: 14px;
  color: ${s("textTertiary")};
  background: none;
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    color: ${s("textSecondary")};
    background: ${s("listItemHoverBackground")};
  }
`;

const Note = styled.p`
  margin: 0;
  padding: 10px 12px;
  border-top: 1px solid ${s("divider")};
  font-size: 14px;
  color: ${s("textTertiary")};
`;
