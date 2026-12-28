import { EyeIcon, HiddenIcon } from "outline-icons";
import * as React from "react";
import { useTranslation } from "react-i18next";
import styled from "styled-components";
import { s } from "@shared/styles";
import type { Props as InputProps } from "~/components/Input";
import Input from "~/components/Input";
import NudeButton from "~/components/NudeButton";

type Props = Omit<InputProps, "type" | "children">;

/**
 * An input for a password, with a button to show what has been typed.
 */
export function PasswordInput(props: Props) {
  const { t } = useTranslation();
  const [isVisible, setVisible] = React.useState(false);

  const handleToggle = () => {
    setVisible((visible) => !visible);
  };

  return (
    <Input
      autoCapitalize="none"
      spellCheck={false}
      {...props}
      type={isVisible ? "text" : "password"}
    >
      <Toggle
        type="button"
        size={28}
        onClick={handleToggle}
        aria-label={t("Show password")}
        aria-pressed={isVisible}
      >
        {isVisible ? <HiddenIcon size={20} /> : <EyeIcon size={20} />}
      </Toggle>
    </Input>
  );
}

const Toggle = styled(NudeButton)`
  flex-shrink: 0;
  margin-inline-end: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${s("textTertiary")};

  &:hover,
  &:focus-visible {
    color: ${s("text")};
  }
`;
