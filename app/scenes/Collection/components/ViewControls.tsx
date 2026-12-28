import styled, { css } from "styled-components";
import { breakpoint } from "@shared/styles/breakpoint";
import { hover, s } from "@shared/styles";
import { TABS_WRAP_WIDTH } from "~/components/Tabs";

/** The container width in pixels below which views use their compact layout. */
export const COMPACT_VIEW_WIDTH = 640;

const controlSize = css`
  height: 32px;
  font-size: 14px;

  ${breakpoint("mobile", "tablet")`
    height: 44px;

    /* iOS zooms the page when a smaller input gets focus */
    font-size: 16px;
  `};
`;

/** A select that shows its value as a quiet button. */
export const ViewSelect = styled.select<{ $active?: boolean }>`
  ${controlSize}
  appearance: none;
  field-sizing: content;
  max-width: 200px;
  padding: 0 8px;
  border: 0;
  border-radius: 6px;
  font-weight: 500;
  color: ${(props) =>
    props.$active ? props.theme.accent : props.theme.textTertiary};
  background: none;
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("listItemHoverBackground")};
  }

  option,
  optgroup {
    color: ${s("text")};
    background: ${s("menuBackground")};
  }
`;

/** An input that narrows down the documents of a view. */
export const ViewSearch = styled.input`
  ${controlSize}
  flex: 1 1 120px;
  min-width: 0;
  max-width: 180px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 6px;
  outline: none;
  color: ${s("text")};
  background: none;

  &::placeholder {
    color: ${s("textTertiary")};
  }

  &:${hover} {
    background: ${s("listItemHoverBackground")};
  }

  &:focus {
    border-color: ${s("inputBorderFocused")};
    background: ${s("background")};
  }

  /* starts the line when the controls are below the tabs */
  @container (max-width: ${TABS_WRAP_WIDTH}px) {
    max-width: 240px;
    margin-inline-end: auto;
    border-color: ${s("inputBorder")};
  }

  @container (max-width: ${COMPACT_VIEW_WIDTH}px) {
    max-width: none;
  }
`;

/** Lets wide content scroll to the edges of the page instead of being cut off at its margin. */
export const bleedStyles = css`
  margin-inline: -16px;
  padding-inline: 16px;
  scroll-padding-inline: 16px;
  overflow-x: auto;

  ${breakpoint("tablet")`
    margin-inline: -44px;
    padding-inline: 44px;
    scroll-padding-inline: 44px;
  `};
`;
