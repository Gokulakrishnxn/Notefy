import Router from "@koa/router";
import { Transaction } from "sequelize";
import { EnvFileEnvironment } from "@shared/types";
import { ValidationError } from "@server/errors";
import auth from "@server/middlewares/authentication";
import { rateLimiter } from "@server/middlewares/rateLimiter";
import { transaction } from "@server/middlewares/transaction";
import validate from "@server/middlewares/validate";
import { Collection, EnvFile } from "@server/models";
import { authorize } from "@server/policies";
import { presentEnvFile } from "@server/presenters";
import type { Context } from "@server/types";
import { AuthenticationType } from "@server/types";
import { RateLimiterStrategy } from "@server/utils/RateLimiter";
import * as T from "./schema";

const router = new Router();

// Env files hold credentials, so API keys and connected apps have no access.
const appOnly = auth({ type: AuthenticationType.APP });

router.post(
  "envFiles.list",
  appOnly,
  validate(T.EnvFilesListSchema),
  async (ctx: Context<T.EnvFilesListReq>) => {
    const { user } = ctx.auth;
    const collection = await Collection.findByPkWithCtx(
      ctx,
      ctx.input.body.collectionId
    );
    authorize(user, "manageEnvFiles", collection);

    const envFiles = await EnvFile.findAll({
      attributes: { exclude: ["content"] },
      where: { collectionId: collection.id, teamId: user.teamId },
      order: [["createdAt", "ASC"]],
    });

    ctx.body = { data: envFiles.map(presentEnvFile) };
  }
);

router.post(
  "envFiles.info",
  rateLimiter(RateLimiterStrategy.OneHundredPerMinute),
  appOnly,
  validate(T.EnvFilesInfoSchema),
  async (ctx: Context<T.EnvFilesInfoReq>) => {
    const envFile = await EnvFile.findByPk(ctx.input.body.id, {
      rejectOnEmpty: true,
    });
    await authorizeEnvironments(ctx, envFile.collectionId, [
      envFile.environment,
    ]);

    ctx.set("Cache-Control", "no-store");
    ctx.body = {
      data: { ...presentEnvFile(envFile), content: envFile.content },
    };
  }
);

router.post(
  "envFiles.create",
  rateLimiter(RateLimiterStrategy.TwentyFivePerMinute),
  appOnly,
  validate(T.EnvFilesCreateSchema),
  transaction(),
  async (ctx: Context<T.EnvFilesCreateReq>) => {
    const { collectionId, name, environment, content } = ctx.input.body;
    const { user } = ctx.auth;
    const collection = await authorizeEnvironments(ctx, collectionId, [
      environment,
    ]);

    const envFile = await EnvFile.createWithCtx(ctx, {
      name,
      environment,
      content,
      collectionId: collection.id,
      teamId: user.teamId,
      createdById: user.id,
    });

    ctx.body = { data: presentEnvFile(envFile) };
  }
);

router.post(
  "envFiles.update",
  rateLimiter(RateLimiterStrategy.OneHundredPerMinute),
  appOnly,
  validate(T.EnvFilesUpdateSchema),
  transaction(),
  async (ctx: Context<T.EnvFilesUpdateReq>) => {
    const { id, name, environment, content, lastUpdatedAt } = ctx.input.body;
    const envFile = await EnvFile.findByPk(id, {
      transaction: ctx.transaction,
      lock: Transaction.LOCK.NO_KEY_UPDATE,
      rejectOnEmpty: true,
    });
    await authorizeEnvironments(ctx, envFile.collectionId, [
      envFile.environment,
      environment,
    ]);

    if (
      lastUpdatedAt &&
      envFile.updatedAt.getTime() !== lastUpdatedAt.getTime()
    ) {
      throw ValidationError(
        "Someone else changed this file. Reload the page to see the latest version"
      );
    }

    await envFile.updateWithCtx(ctx, { name, environment, content });

    ctx.body = { data: presentEnvFile(envFile) };
  }
);

router.post(
  "envFiles.delete",
  rateLimiter(RateLimiterStrategy.TwentyFivePerMinute),
  appOnly,
  validate(T.EnvFilesDeleteSchema),
  transaction(),
  async (ctx: Context<T.EnvFilesDeleteReq>) => {
    const envFile = await EnvFile.findByPk(ctx.input.body.id, {
      transaction: ctx.transaction,
      lock: Transaction.LOCK.UPDATE,
      rejectOnEmpty: true,
    });
    await authorizeEnvironments(ctx, envFile.collectionId, [
      envFile.environment,
    ]);

    await envFile.destroyWithCtx(ctx);

    ctx.body = { success: true };
  }
);

/**
 * Checks that the current user can use env files for the environments.
 *
 * @param ctx the request context.
 * @param collectionId the collection that the env files belong to.
 * @param environments the environments, undefined ones are skipped.
 * @returns the collection.
 * @throws an authorization error if the user has no access.
 */
async function authorizeEnvironments(
  ctx: Context,
  collectionId: string,
  environments: Array<EnvFileEnvironment | undefined>
) {
  const { user } = ctx.auth;
  const collection = await Collection.findByPkWithCtx(ctx, collectionId);
  authorize(user, "manageEnvFiles", collection);
  if (environments.includes(EnvFileEnvironment.Production)) {
    authorize(user, "manageProductionEnvFiles", collection);
  }
  return collection;
}

export default router;
