import { observer } from "mobx-react";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import styled from "styled-components";
import { s } from "@shared/styles";
import { AvatarSize } from "~/components/Avatar";
import ChangeLanguage from "~/components/ChangeLanguage";
import Heading from "~/components/Heading";
import OutlineIcon from "~/components/Icons/OutlineIcon";
import PageTitle from "~/components/PageTitle";
import TeamLogo from "~/components/TeamLogo";
import useStores from "~/hooks/useStores";
import { detectLanguage } from "~/utils/language";
import { Background } from "./Background";
import { Centered } from "./Centered";

interface Props {
  /** The heading of the page */
  title: string;
  children: React.ReactNode;
}

/**
 * The page around the forms that help with signing in, with a link back to the
 * sign-in page.
 */
export const SigninLayout = observer(function SigninLayout({
  title,
  children,
}: Props) {
  const { t } = useTranslation();
  const { auth } = useStores();
  const { config } = auth;

  React.useEffect(() => {
    if (!auth.config) {
      // The logo is the only thing missing without it.
      auth.fetchConfig().catch(() => undefined);
    }
  }, [auth]);

  return (
    <Background>
      <ChangeLanguage locale={detectLanguage()} />
      <Centered as="main" gap={12}>
        <PageTitle title={title} />
        {config?.logo ? (
          <TeamLogo size={AvatarSize.XXLarge} src={config.logo} />
        ) : (
          <OutlineIcon size={AvatarSize.XXLarge} />
        )}
        <StyledHeading as="h2" centered>
          {title}
        </StyledHeading>
        {children}
        <BackLink to="/">{t("Back to login")}</BackLink>
      </Centered>
    </Background>
  );
});

const StyledHeading = styled(Heading)`
  margin: 0;
`;

const BackLink = styled(Link)`
  font-size: 14px;
  color: ${s("textSecondary")};
  margin-top: 4px;

  &:hover {
    color: ${s("text")};
  }
`;
