import type { LocationDescriptor } from "history";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { ellipsis, hover, s } from "@shared/styles";

type Props = {
  to: LocationDescriptor;
  /** What is shown before the text. */
  picture: ReactNode;
  /** Whether the picture gets a large tile instead of a small circle. */
  large?: boolean;
  children: ReactNode;
};

/** A row of a list on the home page that links to a page. */
export function HomeRow({ to, picture, large, children }: Props) {
  return (
    <Row to={to}>
      <Picture aria-hidden $large={large}>
        {picture}
      </Picture>
      <Content>{children}</Content>
    </Row>
  );
}

const Row = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-inline: -8px;
  padding: 6px 8px;
  border-radius: 12px;
  color: ${s("text")};

  &:${hover} {
    background: ${s("listItemHoverBackground")};
  }

  &:focus-visible {
    outline: 1px solid ${s("textTertiary")};
  }
`;

const Picture = styled.span<{ $large?: boolean }>`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: ${(props) => (props.$large ? 92 : 36)}px;
  height: ${(props) => (props.$large ? 68 : 36)}px;
  border-radius: ${(props) => (props.$large ? "12px" : "50%")};
  color: ${s("textSecondary")};
  background: ${s("backgroundSecondary")};
`;

const Content = styled.span`
  display: block;
  flex: 1;
  min-width: 0;
`;

export const RowTitle = styled.span`
  ${ellipsis()}
  display: block;
  font-size: 14px;
  font-weight: 600;
  line-height: 20px;
`;

export const RowMeta = styled.span`
  ${ellipsis()}
  display: block;
  font-size: 13px;
  line-height: 20px;
  color: ${s("textTertiary")};
`;

export const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 32px;
  margin-bottom: 8px;

  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    line-height: 24px;
  }
`;
