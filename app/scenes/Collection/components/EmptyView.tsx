import type { ReactNode } from "react";
import styled from "styled-components";
import { s } from "@shared/styles";

type Props = {
  /** An icon that stands for the view. */
  icon: ReactNode;
  /** What the view is for, or why it is empty. */
  title: string;
  /** What to do next. */
  description?: string;
  /** Buttons for the next step. */
  children?: ReactNode;
};

/** Takes the place of a view that has nothing to show. */
export function EmptyView({ icon, title, description, children }: Props) {
  return (
    <Wrapper>
      <IconBox aria-hidden>{icon}</IconBox>
      <Title>{title}</Title>
      {description && <Description>{description}</Description>}
      {children && <Buttons>{children}</Buttons>}
    </Wrapper>
  );
}

const Wrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 8px;
  padding: 56px 24px;
  border-radius: 14px;
  text-align: center;
  background: ${s("backgroundSecondary")};
`;

const IconBox = styled.div`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin-bottom: 12px;
  border-radius: 10px;
  color: ${s("textTertiary")};
  background: ${s("backgroundTertiary")};
`;

const Title = styled.h2`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  text-wrap: balance;
  color: ${s("text")};
`;

const Description = styled.p`
  max-width: 360px;
  margin: 4px 0 0;
  font-size: 14px;
  line-height: 1.5;
  text-wrap: balance;
  color: ${s("textTertiary")};
`;

const Buttons = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-top: 16px;
`;
