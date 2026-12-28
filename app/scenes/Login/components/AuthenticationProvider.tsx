import type * as React from "react";
import { useTranslation } from "react-i18next";
import ButtonLarge from "~/components/ButtonLarge";
import PluginIcon from "~/components/PluginIcon";
import { getRedirectUrl } from "~/utils/urls";
import { PasskeyAuthenticationProvider } from "./PasskeyAuthenticationProvider";
import { PasswordSignin } from "./PasswordSignin";

type Props = React.ComponentProps<typeof ButtonLarge> & {
  id: string;
  name: string;
  authUrl: string;
  isCreate: boolean;
};

function AuthenticationProvider(props: Props) {
  const { t } = useTranslation();
  const { isCreate, id, name, authUrl, ...rest } = props;
  const href = getRedirectUrl(authUrl);

  if (id === "passkeys") {
    return <PasskeyAuthenticationProvider {...rest} />;
  }

  if (id === "email") {
    if (isCreate) {
      return null;
    }

    return <PasswordSignin neutral={rest.neutral} />;
  }

  return (
    <ButtonLarge
      onClick={() => (window.location.href = href)}
      icon={<PluginIcon id={id} />}
      fullwidth
      {...rest}
    >
      {t("Continue with {{ authProviderName }}", {
        authProviderName: name,
      })}
    </ButtonLarge>
  );
}

export default AuthenticationProvider;
