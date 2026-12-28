import * as React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { s } from "@shared/styles";
import { errToString } from "@shared/utils/error";
import { UserValidation } from "@shared/validations";
import ButtonLarge from "~/components/ButtonLarge";
import Input from "~/components/Input";
import { PasswordInput } from "~/components/PasswordInput";
import { client } from "~/utils/ApiClient";
import { FormError, SigninForm } from "./SigninForm";

interface Props {
  /** Whether another sign-in method is the main one on the page */
  neutral?: boolean;
}

/**
 * The form to sign in with an email address and a password.
 */
export function PasswordSignin({ neutral }: Props) {
  const { t } = useTranslation();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [isSubmitting, setSubmitting] = React.useState(false);

  const handleChangeEmail = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handleChangePassword = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
  };

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(undefined);

    try {
      const { redirect } = await client.post(
        "/auth/password",
        { email: email.trim(), password },
        { baseUrl: "" }
      );
      window.location.href = redirect;
    } catch (err) {
      setError(errToString(err));
      setSubmitting(false);
    }
  };

  const forgotPassword = React.useMemo(
    () => ({ pathname: "/forgot-password", state: { email } }),
    [email]
  );

  const setFirstPassword = React.useMemo(
    () => ({
      pathname: "/forgot-password",
      state: { email, isFirstTime: true },
    }),
    [email]
  );

  return (
    <SigninForm onSubmit={handleSubmit}>
      <Input
        type="email"
        name="email"
        label={t("Email")}
        placeholder="me@domain.com"
        autoComplete="username"
        value={email}
        onChange={handleChangeEmail}
        margin={0}
        autoFocus={!neutral}
        required
      />
      <PasswordInput
        name="password"
        label={t("Password")}
        autoComplete="current-password"
        maxLength={UserValidation.maxPasswordLength}
        value={password}
        onChange={handleChangePassword}
        margin={0}
        required
      />
      <Forgot to={forgotPassword}>{t("Forgot password?")}</Forgot>
      <FormError>{error}</FormError>
      <ButtonLarge
        type="submit"
        disabled={isSubmitting}
        neutral={neutral}
        fullwidth
      >
        {isSubmitting ? `${t("Signing in")}…` : t("Sign in")}
      </ButtonLarge>
      <FirstTime>
        {t("First time here?")}{" "}
        <Link to={setFirstPassword}>{t("Set your password")}</Link>
      </FirstTime>
    </SigninForm>
  );
}

const Forgot = styled(Link)`
  align-self: flex-end;
  font-size: 14px;
  color: ${s("textSecondary")};

  &:hover {
    color: ${s("text")};
  }
`;

const FirstTime = styled.p`
  margin: 0;
  font-size: 14px;
  text-align: center;
  color: ${s("textTertiary")};
`;
