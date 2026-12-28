import { Op, col, fn, where } from "sequelize";
import { parseDomain } from "@shared/utils/domains";
import InviteAcceptedEmail from "@server/emails/templates/InviteAcceptedEmail";
import env from "@server/env";
import { NotFoundError } from "@server/errors";
import { Event, Team, User } from "@server/models";
import type { AppContext } from "@server/types";

/**
 * Finds the workspace that a sign-in request is for.
 *
 * @param ctx the Koa context.
 * @returns the workspace, if there is one for the request host.
 */
export async function getTeamForSignin(ctx: AppContext): Promise<Team | null> {
  if (!env.isCloudHosted) {
    return Team.scope("withAuthenticationProviders").findOne();
  }

  const domain = parseDomain(ctx.request.hostname);

  if (domain.custom) {
    return Team.scope("withAuthenticationProviders").findOne({
      where: { domain: domain.host.toLowerCase() },
    });
  }

  if (domain.teamSubdomain) {
    return Team.scope("withAuthenticationProviders").findOne({
      where: { subdomain: domain.teamSubdomain },
    });
  }

  return null;
}

/**
 * Finds the user with an email address, whatever the case it was saved in.
 *
 * @param teamId the workspace.
 * @param email the email address.
 * @returns the user, with any enabled SSO connections loaded.
 */
export async function findUserByEmail(
  teamId: string,
  email: string
): Promise<User | null> {
  const normalized = email.toLowerCase();
  const user = await User.scope("withAuthentications").findOne({
    where: { teamId, email: normalized },
  });

  return (
    user ??
    User.scope("withAuthentications").findOne({
      where: {
        [Op.and]: [
          { teamId },
          where(fn("lower", col("user.email")), normalized),
        ],
      },
      order: [["createdAt", "ASC"]],
    })
  );
}

/**
 * Loads a user with everything needed to decide whether they can have a
 * password.
 *
 * @param id the user.
 * @returns the user, with the team and any enabled SSO connections loaded.
 * @throws NotFoundError if the user does not exist.
 */
export async function loadUserForPassword(id: string): Promise<User> {
  // Not with rejectOnEmpty, as that also applies to the authentications.
  const user = await User.scope("withAuthentications").findByPk(id);
  if (!user) {
    throw NotFoundError();
  }

  user.team = await Team.findByPk(user.teamId, { rejectOnEmpty: true });
  return user;
}

/**
 * Records that an invited user has joined and tells the person who invited
 * them. Does nothing for users that have signed in before.
 *
 * @param ctx the Koa context.
 * @param user the user signing in, with the team loaded.
 */
export async function acceptInvite(ctx: AppContext, user: User) {
  if (!user.isInvited) {
    return;
  }

  // The welcome email is sent in response to this event. The browser may have
  // a session for another user, which must not be used.
  await Event.create({
    name: "users.invite_accepted",
    userId: user.id,
    actorId: user.id,
    teamId: user.teamId,
    ip: ctx.request.ip,
  });

  const inviter = await user.$get("invitedBy");
  if (!inviter) {
    return;
  }

  await new InviteAcceptedEmail({
    to: inviter.email,
    language: inviter.language,
    inviterId: inviter.id,
    invitedName: user.name,
    teamUrl: user.team.url,
  }).schedule();
}
