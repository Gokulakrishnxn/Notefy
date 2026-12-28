import * as React from "react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { errToString } from "@shared/utils/error";
import ButtonLarge from "~/components/ButtonLarge";
import Input from "~/components/Input";
import env from "~/env";
import { client } from "~/utils/ApiClient";
import { EmailInboxButtons } from "./components/EmailInboxButtons";
import { FormError, SigninForm, SigninText } from "./components/SigninForm";
import { SigninLayout } from "./components/SigninLayout";

interface LocationState {
  /** The email address typed on the sign-in page */
  email?: string;
  /** Whether the person has not had a password before */
  isFirstTime?: boolean;
}

/**
 * The page to ask for an email with a link to set a password.
 */
export function ForgotPassword() {
  const { t } = useTranslation();
  const location = useLocation<LocationState | undefined>();
  const [email, setEmail] = React.useState(location.state?.email ?? "");
  const [sentTo, setSentTo] = React.useState<string>();
  const [error, setError] = React.useState<string>();
  const [isSubmitting, setSubmitting] = React.useState(false);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value);
  };

  const handleReset = () => {
    setSentTo(undefined);
  };

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(undefined);

    try {
      await client.post(
        "/auth/password.forgot",
        { email: email.trim() },
        { baseUrl: "" }
      );
      setSentTo(email.trim());
    } catch (err) {
      setError(errToString(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (sentTo) {
    return (
      <SigninLayout title={t("Check your email")}>
        <SigninText>
          <Trans
            defaults="If <em>{{ email }}</em> has an account, a link to set a password is on its way. The link works for one hour."
            values={{ email: sentTo }}
            components={{ em: <strong /> }}
          />
        </SigninText>
        {env.LOCAL_INBOX_URL ? (
          <ButtonLarge
            forwardedAs="a"
            href={env.LOCAL_INBOX_URL}
            target="_blank"
            rel="noopener noreferrer"
            fullwidth
          >
            {t("Open the local inbox")}
          </ButtonLarge>
        ) : (
          <EmailInboxButtons email={sentTo} />
        )}
        <ButtonLarge onClick={handleReset} fullwidth neutral>
          {t("Use a different email")}
        </ButtonLarge>
      </SigninLayout>
    );
  }

  return (
    <SigninLayout
      title={
        location.state?.isFirstTime
          ? t("Set your password")
          : t("Forgot your password?")
      }
    >
      <SigninText>
        {t(
          "Enter your email address and we will send you a link to choose a new password."
        )}
      </SigninText>
      <SigninForm onSubmit={handleSubmit}>
        <Input
          type="email"
          name="email"
          label={t("Email")}
          placeholder="me@domain.com"
          autoComplete="username"
          value={email}
          onChange={handleChange}
          margin={0}
          autoFocus
          required
        />
        <FormError>{error}</FormError>
        <ButtonLarge type="submit" disabled={isSubmitting} fullwidth>
          {isSubmitting ? `${t("Sending")}…` : t("Send link")}
        </ButtonLarge>
      </SigninForm>
    </SigninLayout>
  );
}
