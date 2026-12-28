import { IsOptional } from "class-validator";
import { Environment } from "@server/env";
import { Public } from "@server/utils/decorators/Public";
import environment from "@server/utils/environment";
import { CannotUseWithout } from "@server/utils/validators";

class GoogleCalendarPluginEnvironment extends Environment {
  /**
   * Google OAuth2 client id. To enable the integration with Google Calendar.
   */
  @Public
  @IsOptional()
  @CannotUseWithout("GOOGLE_CALENDAR_CLIENT_SECRET")
  public GOOGLE_CALENDAR_CLIENT_ID = this.toOptionalString(
    environment.GOOGLE_CALENDAR_CLIENT_ID
  );

  /**
   * Google OAuth2 client secret. To enable the integration with Google Calendar.
   */
  @IsOptional()
  @CannotUseWithout("GOOGLE_CALENDAR_CLIENT_ID")
  public GOOGLE_CALENDAR_CLIENT_SECRET = this.toOptionalString(
    environment.GOOGLE_CALENDAR_CLIENT_SECRET
  );
}

export default new GoogleCalendarPluginEnvironment();
