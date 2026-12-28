import { CollapsedIcon } from "outline-icons";
import * as React from "react";
import { useTranslation } from "react-i18next";
import styled, { css, keyframes } from "styled-components";
import { breakpoint } from "@shared/styles/breakpoint";
import { s } from "@shared/styles";
import { ActionSeparator, createRootMenuAction, resolve } from "~/actions";
import { ContextMenu } from "~/components/Menu/ContextMenu";
import { DropdownMenu } from "~/components/Menu/DropdownMenu";
import { OverflowMenuButton } from "~/components/Menu/OverflowMenuButton";
import NudeButton from "~/components/NudeButton";
import useActionContext from "~/hooks/useActionContext";
import usePersistedState from "~/hooks/usePersistedState";
import { undraggableOnDesktop } from "~/styles";
import type { Action, ActionVariant } from "~/types";
import { SidebarSectionContext } from "./DraggableSection";
import {
  SidebarActions,
  hoveredOrMenuOpen,
  revealActionsOnHover,
} from "./SidebarActions";

type Props = {
  /** Unique header id – if passed the header will become toggleable */
  id?: string;
  title: React.ReactNode;
  /** If set the header is shown as a space, with its content nested below */
  icon?: React.ReactNode;
  /** Actions shown at the top of the header's context menu */
  actions?: ActionVariant[];
  /** Action rendered as an icon button beside the header's menu button */
  primaryAction?: Action;
  children?: React.ReactNode;
};

export function getHeaderExpandedKey(id: string) {
  return `sidebar-header-${id}`;
}

/**
 * Toggleable sidebar header
 */
export const Header: React.FC<Props> = ({
  id,
  title,
  icon,
  actions,
  primaryAction,
  children,
}: Props) => {
  const { t } = useTranslation();
  const actionContext = useActionContext({ isButton: true });
  const [firstRender, setFirstRender] = React.useState(true);
  const sectionContext = React.useContext(SidebarSectionContext);
  const sectionActions = sectionContext?.menuActions;
  const hasMenu = !!(actions?.length || sectionActions?.length);

  // Dangling separators are trimmed when the menu items are rendered.
  const menuAction = React.useMemo(
    () =>
      createRootMenuAction([
        ...(actions ?? []),
        ActionSeparator,
        ...(sectionActions ?? []),
      ]),
    [actions, sectionActions]
  );
  const [expanded, setExpanded] = usePersistedState<boolean>(
    getHeaderExpandedKey(id ?? ""),
    true
  );

  React.useEffect(() => {
    if (!expanded) {
      setFirstRender(false);
    }
  }, [expanded]);

  const handleClick = React.useCallback(() => {
    setExpanded(!expanded);
  }, [expanded, setExpanded]);

  const content = icon ? <Nested>{children}</Nested> : children;

  return (
    <>
      <ContextMenu
        action={hasMenu ? menuAction : undefined}
        ariaLabel={t("Section options")}
      >
        <H3 ref={sectionContext?.dragRef}>
          <Button
            onClick={handleClick}
            disabled={!id}
            aria-expanded={id ? expanded : undefined}
            $isSpace={!!icon}
          >
            {icon && <SpaceIcon aria-hidden>{icon}</SpaceIcon>}
            {title}
            {id && <Disclosure $expanded={expanded} size={20} />}
          </Button>
          {hasMenu && (
            <SidebarActions>
              {primaryAction && (
                <NudeButton
                  action={primaryAction}
                  hideOnActionDisabled
                  tooltip={{
                    content: resolve<string>(primaryAction.name, actionContext),
                  }}
                >
                  {resolve<React.ReactNode>(primaryAction.icon, actionContext)}
                </NudeButton>
              )}
              <DropdownMenu
                action={menuAction}
                align="end"
                ariaLabel={t("Section options")}
              >
                <OverflowMenuButton />
              </DropdownMenu>
            </SidebarActions>
          )}
        </H3>
      </ContextMenu>
      {expanded && (firstRender ? content : <Fade>{content}</Fade>)}
    </>
  );
};

export const fadeAndSlideDown = keyframes`
  from {
    opacity: 0;
    transform: translateY(-8px);
  }

  to {
    opacity: 1;
    transform: translateY(0px);
  }
`;

const Fade = styled.span`
  animation: ${fadeAndSlideDown} 100ms ease-in-out;
`;

const Nested = styled.div`
  padding-inline-start: 10px;
`;

const SpaceIcon = styled.span`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  margin-inline: -4px 6px;
  border-radius: 5px;
  color: ${s("textSecondary")};
  background: ${s("sidebarControlHoverBackground")};
`;

const Button = styled.button<{ $isSpace?: boolean }>`
  display: flex;
  align-items: center;
  width: 100%;
  font-size: 12px;
  font-weight: 500;
  user-select: none;
  color: ${s("textTertiary")};
  position: relative;
  margin: 0;
  padding-block: 4px;
  padding-inline: 12px 32px;
  border: 0;
  background: none;
  border-radius: 6px;
  -webkit-appearance: none;
  transition: all 100ms ease;
  ${undraggableOnDesktop()}

  &:not(:disabled) {
    cursor: var(--pointer);
    background: var(--background);
  }

  ${(props) =>
    props.$isSpace &&
    css`
      min-height: 32px;
      font-size: 16px;
      font-weight: 600;
      color: ${props.theme.text};

      ${breakpoint("tablet")`
        font-size: 14px;
      `}
    `}
`;

const Disclosure = styled(CollapsedIcon)<{ $expanded?: boolean }>`
  transition:
    opacity 100ms ease,
    transform 100ms ease,
    fill 50ms !important;
  ${(props) => !props.$expanded && "transform: rotate(-90deg);"};
  opacity: 0;

  [dir="rtl"] & {
    ${(props) => !props.$expanded && "transform: rotate(90deg);"};
  }
`;

const H3 = styled.h3`
  position: relative;
  margin: 0;
  ${revealActionsOnHover}

  ${hoveredOrMenuOpen},
  &:focus-within {
    --background: ${s("sidebarHoverBackground")};

    ${Disclosure} {
      opacity: 1;
    }
  }

  @media (hover: hover) {
    ${hoveredOrMenuOpen} {
      ${Button}:not(:disabled) {
        color: ${s("text")};
      }
    }
  }
`;

export default Header;
