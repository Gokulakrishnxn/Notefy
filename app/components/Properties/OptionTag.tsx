import { mix, transparentize } from "polished";
import styled from "styled-components";
import type { PropertyOption } from "@shared/types";
import { propertyColors } from "./utils";

type Props = {
  /** The option to show. */
  option: PropertyOption;
  /** Whether to show a dot and rounded ends, for status properties. */
  isStatus?: boolean;
  className?: string;
};

/** A colored label for an option of a status, select or multi-select property. */
export function OptionTag({ option, isStatus, className }: Props) {
  return (
    <Tag
      className={className}
      $color={propertyColors[option.color]}
      $isStatus={isStatus}
    >
      {isStatus && <Dot />}
      <Label>{option.name}</Label>
    </Tag>
  );
}

const Dot = styled.span`
  flex-shrink: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--option-color);
`;

const Label = styled.span`
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Tag = styled.span<{ $color: string; $isStatus?: boolean }>`
  --option-color: ${(props) => props.$color};

  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 100%;
  height: 20px;
  padding: ${(props) => (props.$isStatus ? "0 9px 0 7px" : "0 6px")};
  border-radius: ${(props) => (props.$isStatus ? 10 : 4)}px;
  font-size: 13px;
  font-weight: 450;
  line-height: 20px;
  white-space: nowrap;
  color: ${(props) =>
    props.theme.isDark
      ? mix(0.45, props.$color, "#FFFFFF")
      : mix(0.55, props.$color, "#1B1A18")};
  background: ${(props) =>
    transparentize(props.theme.isDark ? 0.65 : 0.82, props.$color)};
`;
