import styled from "styled-components";
import { s } from "@shared/styles";
import Text from "~/components/Text";

/** The layout shared by the forms to sign in and to set a password. */
export const SigninForm = styled.form`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 12px;
  text-align: start;

  /* Inputs have no base height of their own in a column */
  > * {
    flex: none;
  }
`;

/** Secondary text below the heading of a sign-in page. */
export const SigninText = styled(Text).attrs({ as: "p" })`
  color: ${s("textSecondary")};
  text-align: center;
  margin: -4px 0 8px;
  overflow-wrap: anywhere;
`;

const ErrorText = styled.p`
  margin: 0;
  font-size: 14px;
  color: ${s("danger")};

  &:empty {
    display: none;
  }
`;

/**
 * Shows why a form could not be submitted, and announces it to screen readers.
 */
export function FormError({ children }: { children?: string }) {
  return <ErrorText role="alert">{children}</ErrorText>;
}
