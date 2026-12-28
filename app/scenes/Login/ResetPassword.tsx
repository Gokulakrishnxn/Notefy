import * as React from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation } from "react-router-dom";
import { errToString } from "@shared/utils/error";
import { UserValidation } from "@shared/validations";
import ButtonLarge from "~/components/ButtonLarge";
import { PasswordInput } from "~/components/PasswordInput";
import { client } from "~/utils/ApiClient";
import { FormError, SigninForm, SigninText } from "./components/SigninForm";
import { SigninLayout } from "./components/SigninLayout";

/**
 * The page that the link in the email opens, to choose a new password.
 */
export function ResetPassword() {
  const { t } = useTranslation();
  const location = useLocation();
  const resetToken = new URLSearchParams(location.hash.slice(1)).get("token");
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [error, setError] = React.useState<string>();
  const [isSubmitting, setSubmitting] = React.useState(false);

  const handleChangePassword = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
  };

  const handleChangeConfirmation = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    setConfirmation(event.target.value);
  };

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault();

    if (password !== confirmation) {
      setError(t("The passwords do not match."));
      return;
    }

    setSubmitting(true);
    setError(undefined);

    try {
      const { redirect } = await client.post(
        "/auth/password.reset",
        { resetToken, password },
        { baseUrl: "" }
      );
      window.location.replace(redirect);
    } catch (err) {
      setError(errToString(err));
      setSubmitting(false);
    }
  };

  if (!resetToken) {
    return (
      <SigninLayout title={t("This link is incomplete")}>
        <SigninText>
          {t("Open the link from your email again, or request a new one.")}
        </SigninText>
        <Link to="/forgot-password">{t("Request a new link")}</Link>
      </SigninLayout>
    );
  }

  return (
    <SigninLayout title={t("Choose a new password")}>
      <SigninText>
        {t(
          "Use at least {{ number }} characters. Other devices will be signed out.",
          { number: UserValidation.minPasswordLength }
        )}
      </SigninText>
      <SigninForm onSubmit={handleSubmit}>
        <PasswordInput
          name="password"
          label={t("New password")}
          autoComplete="new-password"
          minLength={UserValidation.minPasswordLength}
          maxLength={UserValidation.maxPasswordLength}
          value={password}
          onChange={handleChangePassword}
          margin={0}
          autoFocus
          required
        />
        <PasswordInput
          name="confirmation"
          label={t("Confirm password")}
          autoComplete="new-password"
          maxLength={UserValidation.maxPasswordLength}
          value={confirmation}
          onChange={handleChangeConfirmation}
          margin={0}
          required
        />
        <FormError>{error}</FormError>
        <ButtonLarge type="submit" disabled={isSubmitting} fullwidth>
          {isSubmitting ? `${t("Saving")}…` : t("Save and sign in")}
        </ButtonLarge>
      </SigninForm>
      <Link to="/forgot-password">{t("Request a new link")}</Link>
    </SigninLayout>
  );
}
