import * as React from "react";
import { Trans, useTranslation } from "react-i18next";
import { toast } from "sonner";
import { errToString } from "@shared/utils/error";
import { UserValidation } from "@shared/validations";
import type User from "~/models/User";
import ConfirmationDialog from "~/components/ConfirmationDialog";
import { PasswordInput } from "~/components/PasswordInput";
import Text from "~/components/Text";
import useStores from "~/hooks/useStores";
import { client } from "~/utils/ApiClient";

interface Props {
  user: User;
}

/**
 * Dialog to set or change the password of the current user.
 */
export function ChangePasswordDialog({ user }: Props) {
  const { t } = useTranslation();
  const { auth } = useStores();

  // Read once, as it changes while the dialog closes.
  const [hasPassword] = React.useState(() => !!user.hasPassword);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string>();

  const handleChangeCurrent = (event: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentPassword(event.target.value);
  };

  const handleChangePassword = (event: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value);
  };

  const handleSubmit = async () => {
    try {
      await client.post("/password.update", {
        currentPassword: hasPassword ? currentPassword : undefined,
        password,
      });
    } catch (err) {
      setError(errToString(err));
      return false;
    }

    // The session was replaced, so the tokens held in memory are out of date.
    await auth.fetchAuth();
    toast.success(t("Password saved"));
    return true;
  };

  return (
    <ConfirmationDialog
      onSubmit={handleSubmit}
      submitText={t("Save")}
      savingText={`${t("Saving")}…`}
      disabled={!password || (hasPassword && !currentPassword)}
    >
      <Text as="p">
        <Trans
          defaults="Use at least {{ number }} characters. Other devices will be signed out."
          values={{ number: UserValidation.minPasswordLength }}
        />
      </Text>
      {hasPassword && (
        <PasswordInput
          name="currentPassword"
          label={t("Current password")}
          autoComplete="current-password"
          maxLength={UserValidation.maxPasswordLength}
          value={currentPassword}
          onChange={handleChangeCurrent}
          autoFocus
          required
        />
      )}
      <PasswordInput
        name="password"
        label={t("New password")}
        autoComplete="new-password"
        minLength={UserValidation.minPasswordLength}
        maxLength={UserValidation.maxPasswordLength}
        value={password}
        onChange={handleChangePassword}
        error={error}
        autoFocus={!hasPassword}
        required
      />
    </ConfirmationDialog>
  );
}
