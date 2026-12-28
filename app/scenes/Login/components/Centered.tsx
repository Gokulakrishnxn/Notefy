import styled from "styled-components";
import Flex from "@shared/components/Flex";

export const Centered = styled(Flex).attrs({
  align: "center",
  justify: "center",
  column: true,
  auto: true,
})`
  user-select: none;
  width: 90vw;
  height: 100%;
  max-width: min(320px, 90vw);
  margin: 0 auto;
`;
