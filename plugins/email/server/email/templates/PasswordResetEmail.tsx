import type { EmailProps } from "@server/emails/templates/BaseEmail";
import BaseEmail, {
  EmailMessageCategory,
} from "@server/emails/templates/BaseEmail";
import Body from "@server/emails/templates/components/Body";
import Button from "@server/emails/templates/components/Button";
import EmailTemplate from "@server/emails/templates/components/EmailLayout";
import EmptySpace from "@server/emails/templates/components/EmptySpace";
import Footer from "@server/emails/templates/components/Footer";
import Header from "@server/emails/templates/components/Header";
import Heading from "@server/emails/templates/components/Heading";
import env from "@server/env";

type Props = EmailProps & {
  token: string;
  teamUrl: string;
};

/**
 * Email sent to a user when they ask to choose a new password.
 */
export class PasswordResetEmail extends BaseEmail<Props, void> {
  protected get category() {
    return EmailMessageCategory.Authentication;
  }

  protected subject() {
    return this.t("Set your password");
  }

  protected preview() {
    return this.t("Here’s your link to set a password for {{ appName }}.", {
      appName: env.APP_NAME,
    });
  }

  protected renderAsText({ token, teamUrl }: Props): string {
    return `
${this.t("Use the link below to set your password")}:

${this.resetLink(teamUrl, token)}

${this.t("The link works once, for one hour. If you did not ask for it, you can ignore this email and your password stays the same.")}
`;
  }

  protected render({ token, teamUrl }: Props) {
    const href = this.resetLink(teamUrl, token);

    return (
      <EmailTemplate
        previewText={this.preview()}
        goToAction={{ url: href, name: this.t("Set password") }}
      >
        <Header />

        <Body>
          <Heading>{this.t("Set your password")}</Heading>
          <p>
            {this.t(
              "Click the button below to choose a password for {{ appName }}.",
              { appName: env.APP_NAME }
            )}
          </p>
          <EmptySpace height={10} />
          <p>
            <Button href={href}>{this.t("Set password")}</Button>
          </p>
          <EmptySpace height={20} />
          <p>
            {this.t(
              "The link works once, for one hour. If you did not ask for it, you can ignore this email and your password stays the same."
            )}
          </p>
        </Body>

        <Footer />
      </EmailTemplate>
    );
  }

  // The token is in the fragment so that it is not sent to servers or in the
  // referrer header.
  private resetLink(teamUrl: string, token: string): string {
    return `${teamUrl}/reset-password#token=${encodeURIComponent(token)}`;
  }
}
