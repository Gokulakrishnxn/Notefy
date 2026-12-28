import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import styled, { css } from "styled-components";
import { hover, s } from "@shared/styles";

type Props = {
  /** What the tile starts. */
  label: string;
  /** The icon in the badge of the picture. */
  icon: ReactNode;
  /** The main color of the picture. */
  color: string;
  /** The color of the sheet behind the page in the picture. */
  accent: string;
  /** Whether the page in the picture leans to the other side. */
  flip?: boolean;
  /** Callback when the tile is a button. */
  onClick?: () => void;
  /** The path to open when the tile is a link. */
  to?: string;
  /** Callback before the tile is likely to be used. */
  onIntent?: () => void;
};

/** A large tile with a picture that starts something new. */
export function StartTile({
  label,
  icon,
  color,
  accent,
  flip,
  onClick,
  to,
  onIntent,
}: Props) {
  const content = (
    <>
      <Picture aria-hidden $flip={flip}>
        <Sheet $color={accent} />
        <Page>
          <i style={{ background: color }} />
          <i />
          <i />
        </Page>
        <Badge style={{ background: color }}>{icon}</Badge>
      </Picture>
      <Label>{label}</Label>
    </>
  );

  if (to) {
    return (
      <TileLink to={to} onPointerEnter={onIntent} onFocus={onIntent}>
        {content}
      </TileLink>
    );
  }

  return (
    <TileButton type="button" onClick={onClick}>
      {content}
    </TileButton>
  );
}

const Sheet = styled.span<{ $color: string }>`
  position: absolute;
  inset: 26% 22% 30% 40%;
  border-radius: 8%;
  background: ${(props) => props.$color};
  transform: rotate(12deg);
  transition: transform 200ms ease;
`;

const Page = styled.span`
  position: absolute;
  inset: 24% 36% 30% 26%;
  display: flex;
  flex-direction: column;
  gap: 10%;
  padding: 7%;
  border-radius: 6px;
  background: ${(props) => (props.theme.isDark ? "#3D3C3A" : "#FFFFFF")};
  box-shadow: 0 2px 8px rgb(15 15 15 / 10%);
  transform: rotate(-6deg);
  transition: transform 200ms ease;

  i {
    height: 3px;
    border-radius: 2px;
    background: ${s("divider")};
  }

  i:first-child {
    width: 60%;
  }

  i:last-child {
    width: 75%;
  }
`;

const Badge = styled.span`
  position: absolute;
  right: 24%;
  bottom: 22%;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: #ffffff;
  box-shadow: 0 0 0 3px ${s("backgroundSecondary")};
`;

const Picture = styled.span<{ $flip?: boolean }>`
  position: relative;
  display: block;
  aspect-ratio: 1;
  border-radius: 14px;
  background: ${s("backgroundSecondary")};
  transition: background 100ms ease;

  ${(props) =>
    props.$flip &&
    css`
      ${Page} {
        inset: 24% 26% 30% 36%;
        transform: rotate(6deg);
      }

      ${Sheet} {
        inset: 26% 40% 30% 22%;
        transform: rotate(-12deg);
      }

      ${Badge} {
        right: auto;
        left: 24%;
      }
    `}
`;

const Label = styled.span`
  display: block;
  margin-top: 10px;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  text-align: center;
  color: ${s("text")};
`;

const tileStyles = css`
  display: block;
  width: 100%;
  min-width: 0;
  padding: 0;
  border: 0;
  background: none;
  cursor: var(--pointer);

  &:focus-visible {
    outline: none;

    ${Picture} {
      box-shadow: 0 0 0 2px ${s("accent")};
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    &:${hover} ${Page} {
      transform: rotate(0deg) translateY(-3px);
    }
  }
`;

const TileButton = styled.button`
  ${tileStyles}
`;

const TileLink = styled(Link)`
  ${tileStyles}
`;
