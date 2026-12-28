import Router from "@koa/router";
import { AuthorizationError, ValidationError } from "@server/errors";
import auth from "@server/middlewares/authentication";
import { rateLimiter } from "@server/middlewares/rateLimiter";
import validate from "@server/middlewares/validate";
import type { Context } from "@server/types";
import { AuthenticationType } from "@server/types";
import { RateLimiterStrategy } from "@server/utils/RateLimiter";
import { verifyPassword } from "@server/utils/password";
import {
  clearPasswordAttempts,
  countPasswordAttempt,
} from "../passwordAttempts";
import { loadUserForPassword } from "../utils";
import * as T from "./schema";

const router = new Router();

router.post(
  "password.update",
  rateLimiter(RateLimiterStrategy.TenPerMinute),
  auth({ type: AuthenticationType.APP }),
  validate(T.PasswordUpdateSchema),
  async (ctx: Context<T.PasswordUpdateReq>) => {
    const { currentPassword, password } = ctx.input.body;
    const { service } = ctx.auth;

    const user = await loadUserForPassword(ctx.auth.user.id);

    if (!user.team.emailSigninEnabled) {
      throw AuthorizationError();
    }

    if (user.authentications.length) {
      throw ValidationError("Your account signs in with a connected provider");
    }

    if (user.passwordHash) {
      const key = user.email ?? user.id;
      await countPasswordAttempt(user.teamId, key);

      if (!(await verifyPassword(currentPassword ?? "", user.passwordHash))) {
        throw ValidationError("Your current password is incorrect");
      }

      await clearPasswordAttempts(user.teamId, key);
    }

    await user.setPassword(password);

    // Every session was signed out, so this browser needs a new one.
    const expires = user.team.sessionExpiresAt;
    ctx.cookies.set("accessToken", user.getSessionToken(expires, service), {
      sameSite: "lax",
      expires,
    });

    ctx.body = { success: true };
  }
);

export default router;
