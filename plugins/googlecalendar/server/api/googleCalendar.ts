import Router from "@koa/router";
import { addSeconds } from "date-fns";
import type { Transaction } from "sequelize";
import { IntegrationService, IntegrationType } from "@shared/types";
import { toError } from "@shared/utils/error";
import {
  GoogleCalendarOAuthNonceCookie,
  GoogleCalendarUtils,
} from "@shared/utils/GoogleCalendarUtils";
import { NotFoundError, ValidationError } from "@server/errors";
import Logger from "@server/logging/Logger";
import apexAuthRedirect from "@server/middlewares/apexAuthRedirect";
import auth from "@server/middlewares/authentication";
import { rateLimiter } from "@server/middlewares/rateLimiter";
import { transaction } from "@server/middlewares/transaction";
import validate from "@server/middlewares/validate";
import {
  Collection,
  Integration,
  IntegrationAuthentication,
} from "@server/models";
import type { User } from "@server/models";
import { authorize, can } from "@server/policies";
import { presentIntegration, presentPolicies } from "@server/presenters";
import { afterCommit } from "@server/storage/transaction";
import type { Context } from "@server/types";
import { verifyOAuthStateNonce } from "@server/utils/oauth";
import { RateLimiterStrategy } from "@server/utils/RateLimiter";
import type { SyncedCollection } from "../../shared/types";
import { GoogleCalendar, GoogleCalendarError } from "../googleCalendar";
import GoogleCalendarSyncTask from "../tasks/GoogleCalendarSyncTask";
import * as T from "./schema";

const router = new Router();

router.get(
  "googleCalendar.callback",
  auth({ optional: true }),
  validate(T.GoogleCalendarCallbackSchema),
  apexAuthRedirect<T.GoogleCalendarCallbackReq>({
    getTeamId: (ctx) =>
      GoogleCalendarUtils.parseState(ctx.input.query.state)?.teamId,
    getRedirectPath: (ctx, team) =>
      GoogleCalendarUtils.callbackUrl(team.url, ctx.request.querystring),
    getErrorPath: () => GoogleCalendarUtils.errorUrl("unauthenticated"),
  }),
  transaction(),
  async (ctx: Context<T.GoogleCalendarCallbackReq>) => {
    const { code, error, state } = ctx.input.query;
    const { user } = ctx.auth;
    const { transaction } = ctx;

    const parsedState = GoogleCalendarUtils.parseState(state);
    if (!parsedState) {
      throw ValidationError("Invalid state");
    }
    verifyOAuthStateNonce(
      ctx,
      GoogleCalendarOAuthNonceCookie,
      parsedState.nonce
    );

    if (error || !code) {
      ctx.redirect(GoogleCalendarUtils.errorUrl(error ?? "unknown"));
      return;
    }
    if (user.isGuest || user.isViewer) {
      ctx.redirect(GoogleCalendarUtils.errorUrl("unknown"));
      return;
    }

    try {
      const oauth = await GoogleCalendar.oauthAccess(code);
      const scopes = oauth.scope.split(" ");

      // Google lets people untick single permissions.
      if (
        GoogleCalendarUtils.oauthScopes.some((scope) => !scopes.includes(scope))
      ) {
        ctx.redirect(GoogleCalendarUtils.errorUrl("access_denied"));
        return;
      }

      const account = await new GoogleCalendar(
        oauth.access_token
      ).accountName();

      const collection = parsedState.collectionId
        ? await Collection.findByPk(parsedState.collectionId, {
            userId: user.id,
            transaction,
          })
        : null;
      const returnTo =
        collection && can(user, "read", collection) ? collection : undefined;

      const tokens = {
        token: oauth.access_token,
        refreshToken: oauth.refresh_token,
        expiresAt: addSeconds(Date.now(), oauth.expires_in),
        scopes,
      };
      let integration = await findIntegration(user, transaction);
      const previous = integration?.settings.googleCalendar;
      const isSameAccount = previous?.account === account;
      const collections = previous?.collections ?? [];
      const settings = {
        googleCalendar: {
          account,
          // The calendar for pages belongs to the account it was made in.
          calendarId: isSameAccount ? previous?.calendarId : undefined,
          collections:
            returnTo && !collections.some(({ id }) => id === returnTo.id)
              ? [...collections, { id: returnTo.id }]
              : collections,
        },
      };

      if (integration) {
        await IntegrationAuthentication.update(tokens, {
          where: { id: integration.authenticationId },
          individualHooks: true,
          transaction,
        });
        integration.settings = settings;
        await integration.saveWithCtx(ctx);
      } else {
        const authentication = await IntegrationAuthentication.create(
          {
            ...tokens,
            service: IntegrationService.GoogleCalendar,
            userId: user.id,
            teamId: user.teamId,
          },
          { transaction }
        );
        integration = await Integration.createWithCtx<
          Integration<IntegrationType.LinkedAccount>
        >(ctx, {
          service: IntegrationService.GoogleCalendar,
          type: IntegrationType.LinkedAccount,
          userId: user.id,
          teamId: user.teamId,
          authenticationId: authentication.id,
          settings,
        });
      }

      const { id } = integration;
      await afterCommit(transaction, () =>
        new GoogleCalendarSyncTask().scheduleSoon(id)
      );
      ctx.redirect(
        returnTo ? `${returnTo.path}/calendar` : GoogleCalendarUtils.settingsUrl
      );
    } catch (err) {
      Logger.error(
        "Encountered error during Google Calendar OAuth callback",
        toError(err)
      );
      ctx.redirect(GoogleCalendarUtils.errorUrl("unknown"));
    }
  }
);

router.post(
  "googleCalendar.events",
  rateLimiter(RateLimiterStrategy.OneHundredPerMinute),
  auth(),
  validate(T.GoogleCalendarEventsSchema),
  async (ctx: Context<T.GoogleCalendarEventsReq>) => {
    const { from, to } = ctx.input.body;
    const { user } = ctx.auth;

    const integration = await findIntegration(user);
    if (!integration) {
      throw NotFoundError("Google Calendar is not connected");
    }
    authorize(user, "read", integration);

    try {
      const google = await GoogleCalendar.forAuthentication(
        integration.authentication
      );
      ctx.body = {
        data: { events: await google.events(from, to), isExpired: false },
      };
    } catch (err) {
      if (!(err instanceof GoogleCalendarError) || !err.isAuthentication) {
        throw err;
      }
      ctx.body = { data: { events: [], isExpired: true } };
    }
  }
);

router.post(
  "googleCalendar.update",
  rateLimiter(RateLimiterStrategy.TwentyFivePerMinute),
  auth(),
  validate(T.GoogleCalendarUpdateSchema),
  transaction(),
  async (ctx: Context<T.GoogleCalendarUpdateReq>) => {
    const { collectionId, enabled, propertyId } = ctx.input.body;
    const { user } = ctx.auth;
    const { transaction } = ctx;

    const integration = await findIntegration(user, transaction);
    const settings = integration?.settings.googleCalendar;
    if (!integration || !settings) {
      throw NotFoundError("Google Calendar is not connected");
    }
    authorize(user, "update", integration);

    const collections = settings.collections.filter(
      ({ id }) => id !== collectionId
    );
    if (enabled) {
      const collection = await Collection.findByPk(collectionId, {
        userId: user.id,
        transaction,
      });
      authorize(user, "read", collection);
      const synced: SyncedCollection = { id: collection.id, propertyId };
      collections.push(synced);
    }

    integration.settings = {
      ...integration.settings,
      googleCalendar: { ...settings, collections },
    };
    await integration.saveWithCtx(ctx);
    await afterCommit(transaction, () =>
      new GoogleCalendarSyncTask().scheduleSoon(integration.id)
    );

    ctx.body = {
      data: presentIntegration(ctx, integration),
      policies: presentPolicies(user, [integration]),
    };
  }
);

/**
 * Finds the Google Calendar that a user connected.
 *
 * @param user the user.
 * @param transaction the transaction, the integration is locked in it.
 * @returns the linked account with its tokens, if any.
 */
function findIntegration(user: User, transaction?: Transaction) {
  return Integration.scope("withAuthentication").findOne<
    Integration<IntegrationType.LinkedAccount>
  >({
    where: {
      userId: user.id,
      teamId: user.teamId,
      service: IntegrationService.GoogleCalendar,
      type: IntegrationType.LinkedAccount,
    },
    transaction,
    lock: transaction && {
      level: transaction.LOCK.NO_KEY_UPDATE,
      of: Integration,
    },
  });
}

export default router;
