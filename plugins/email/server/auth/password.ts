import Router from "@koa/router";
import { Client } from "@shared/types";
import { AuthorizationError, ValidationError } from "@server/errors";
import { rateLimiter } from "@server/middlewares/rateLimiter";
import validate from "@server/middlewares/validate";
import type { User } from "@server/models";
import type { Context } from "@server/types";
import { RateLimiterStrategy } from "@server/utils/RateLimiter";
import { signIn } from "@server/utils/authentication";
import { getUserForPasswordResetToken } from "@server/utils/jwt";
import { verifyPassword } from "@server/utils/password";
import { PasswordResetEmail } from "../email/templates/PasswordResetEmail";
import {
  clearPasswordAttempts,
  countPasswordAttempt,
} from "../passwordAttempts";
import {
  acceptInvite,
  findUserByEmail,
  getTeamForSignin,
  loadUserForPassword,
} from "../utils";
import * as T from "./schema";

const router = new Router();

router.post(
  "password",
  rateLimiter(RateLimiterStrategy.TenPerMinute),
  validate(T.PasswordSchema),
  async (ctx: Context<T.PasswordReq>) => {
    const { email, password } = ctx.input.body;

    const team = await getTeamForSignin(ctx);
    if (!team?.emailSigninEnabled) {
      throw AuthorizationError();
    }

    await countPasswordAttempt(team.id, email);

    const user = await findUserByEmail(team.id, email);

    const isCorrect = await verifyPassword(password, user?.passwordHash);

    // Accounts connected to an SSO provider have to sign in with that provider.
    if (!user || !isCorrect || user.authentications.length) {
      throw ValidationError("Incorrect email or password");
    }

    await clearPasswordAttempts(team.id, email);

    user.team = team;
    await signInWithRedirect(ctx, user);
  }
);

router.post(
  "password.forgot",
  rateLimiter(RateLimiterStrategy.TenPerHour),
  validate(T.PasswordForgotSchema),
  async (ctx: Context<T.PasswordForgotReq>) => {
    const { email } = ctx.input.body;

    const team = await getTeamForSignin(ctx);
    if (!team?.emailSigninEnabled) {
      throw AuthorizationError();
    }

    const user = await findUserByEmail(team.id, email);

    if (user && !user.isSuspended && !user.authentications.length) {
      await new PasswordResetEmail({
        to: user.email,
        language: user.language,
        token: user.getPasswordResetToken(),
        teamUrl: team.url,
      }).schedule();
    }

    // The response is the same whether or not there is an account.
    ctx.body = { success: true };
  }
);

router.post(
  "password.reset",
  rateLimiter(RateLimiterStrategy.TenPerMinute),
  validate(T.PasswordResetSchema),
  async (ctx: Context<T.PasswordResetReq>) => {
    const { resetToken, password } = ctx.input.body;

    const user = await getUser(resetToken);
    if (!user.team.emailSigninEnabled || user.authentications.length) {
      throw AuthorizationError();
    }

    if (!user.isSuspended) {
      await user.setPassword(password);
      await acceptInvite(ctx, user);

      if (user.email) {
        await clearPasswordAttempts(user.teamId, user.email);
      }
    }

    await signInWithRedirect(ctx, user);
  }
);

async function getUser(resetToken: string) {
  try {
    const { id } = await getUserForPasswordResetToken(resetToken);
    return await loadUserForPassword(id);
  } catch {
    // Not an authentication error, as that would sign out the current session.
    throw ValidationError(
      "This link has expired or has already been used. Request a new one."
    );
  }
}

/**
 * Starts a session and responds with where to go next, as the pages submit with
 * fetch to show errors in place.
 */
async function signInWithRedirect(ctx: Context, user: User) {
  await signIn(ctx, "email", {
    user,
    team: user.team,
    isNewTeam: false,
    isNewUser: false,
    client: Client.Web,
  });

  const redirect = ctx.response.get("Location");
  ctx.remove("Location");
  ctx.status = 200;
  ctx.type = "json";
  ctx.body = { redirect };
}

export default router;
