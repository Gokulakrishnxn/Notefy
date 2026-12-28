import * as React from "react";
import scrollIntoView from "scroll-into-view-if-needed";
import styled from "styled-components";
import { s } from "@shared/styles";
import { usePortalContext } from "~/components/Portal";
import {
  MenuButton,
  MenuDisclosure,
  MenuIconWrapper,
  MenuLabel,
} from "~/components/primitives/components/Menu";

export type Props = {
  /** Whether the item is selected */
  selected: boolean;
  /** Whether the item is disabled */
  disabled?: boolean;
  /** Callback when the item is clicked */
  onClick: (event: React.SyntheticEvent) => void;
  /** Callback when the item is hovered */
  onPointerMove?: (event: React.SyntheticEvent) => void;
  /** An optional icon for the item */
  icon?: React.ReactNode;
  /** The title of the item */
  title: React.ReactNode;
  /** An optional subtitle for the item */
  subtitle?: React.ReactNode;
  /** A string representing the keyboard shortcut for the item */
  shortcut?: string;
  /** Whether to show a disclosure arrow indicating a submenu */
  disclosure?: boolean;
};

function SuggestionsMenuItem({
  selected,
  disabled,
  onClick,
  onPointerMove,
  title,
  subtitle,
  shortcut,
  icon,
  disclosure,
}: Props) {
  const portal = usePortalContext();
  const ref = React.useCallback(
    (node: HTMLButtonElement | null) => {
      if (selected && node) {
        scrollIntoView(node, {
          scrollMode: "if-needed",
          block: "nearest",
          boundary: (parent) =>
            // All the parent elements of your target are checked until they
            // reach the portal context. Prevents body and other parent
            // elements from being scrolled
            parent !== portal,
        });
      }
    },
    [selected, portal]
  );

  return (
    <MenuButton
      ref={ref}
      // Virtual focus stays in the editor (see SuggestionsMenu); the wrapping
      // element carries the listbox option role, so keep this out of tab order.
      tabIndex={-1}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={disabled ? undefined : onPointerMove}
      $active={selected}
    >
      <MenuIconWrapper>{icon}</MenuIconWrapper>
      <MenuLabel>
        {title}
        {subtitle && (
          <>
            <Subtitle>&middot;</Subtitle>
            <Subtitle>{subtitle}</Subtitle>
          </>
        )}
        {shortcut && <Shortcut>{shortcut}</Shortcut>}
      </MenuLabel>
      {disclosure && <MenuDisclosure />}
    </MenuButton>
  );
}

const Subtitle = styled.span`
  color: ${s("textTertiary")};
`;

const Shortcut = styled.span`
  color: ${s("textTertiary")};
  flex-grow: 1;
  text-align: right;
`;

export default React.memo(SuggestionsMenuItem);
