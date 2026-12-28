import { observer } from "mobx-react";
import { KeyIcon } from "outline-icons";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { s } from "@shared/styles";
import type Collection from "~/models/Collection";
import Button from "~/components/Button";
import useStores from "~/hooks/useStores";
import { EmptyView } from "../EmptyView";
import { EnvFileItem } from "./EnvFileItem";
import { getEnvironments } from "./environments";

type Props = {
  collection: Collection;
  /** Callback when an env file should be added. */
  onAdd: () => void;
};

/** The env files of a collection, grouped by environment. */
export const EnvFiles = observer(function EnvFiles({
  collection,
  onAdd,
}: Props) {
  const { t } = useTranslation();
  const { envFiles } = useStores();
  const files = envFiles.inCollection(collection.id);

  if (!files.length) {
    return (
      <EmptyView
        icon={<KeyIcon />}
        title={t("Keep your env variables here")}
        description={t(
          "Paste a .env file to share its variables with people who can edit this collection."
        )}
      >
        <Button onClick={onAdd}>{t("Add env file")}</Button>
      </EmptyView>
    );
  }

  return (
    <Groups>
      {getEnvironments(t).map(({ value, label }) => {
        const group = files.filter((file) => file.environment === value);
        return (
          group.length > 0 && (
            <section key={value} aria-label={label}>
              <Heading>{label}</Heading>
              <List>
                {group.map((file) => (
                  <EnvFileItem
                    key={file.id}
                    collection={collection}
                    file={file}
                    defaultExpanded={files.length === 1}
                  />
                ))}
              </List>
            </section>
          )
        );
      })}
    </Groups>
  );
});

const Groups = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 8px 0 40px;
`;

const Heading = styled.h2`
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 500;
  color: ${s("textSecondary")};
`;

const List = styled.ul`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
`;
