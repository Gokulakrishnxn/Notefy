import styled from "styled-components";
import { hover, s } from "@shared/styles";

/** A search box at the top of a list of choices. */
export const SearchField = styled.input`
  width: 100%;
  height: 28px;
  margin-bottom: 4px;
  padding: 0 8px;
  border: 1px solid ${s("inputBorder")};
  border-radius: 6px;
  outline: none;
  font-size: 14px;
  color: ${s("text")};
  background: ${s("inputBackground")};

  &::placeholder {
    color: ${s("placeholder")};
  }

  &:focus {
    border-color: ${s("inputBorderFocused")};
  }
`;

/** A row in a list of choices. */
export const Choice = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 30px;
  padding: 2px 8px;
  border: 0;
  border-radius: 6px;
  background: none;
  font-size: 14px;
  text-align: start;
  color: ${s("text")};
  cursor: var(--pointer);

  &:${hover},
  &:focus-visible {
    outline: none;
    background: ${s("menuItemSelected")};
  }
`;
