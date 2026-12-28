import {
  RateLimiterMemory,
  RateLimiterRedis,
  RateLimiterRes,
} from "rate-limiter-flexible";
import { RateLimitExceededError } from "@server/errors";
import Redis from "@server/storage/redis";
import { hash } from "@server/utils/crypto";

/** Password attempts allowed per account in the window. */
export const maxAttempts = 10;

const duration = 15 * 60;

let limiter: RateLimiterRedis | undefined;

function getLimiter() {
  limiter ??= new RateLimiterRedis({
    storeClient: Redis.ephemeralClient,
    points: maxAttempts,
    duration,
    keyPrefix: "password-attempts",
    insuranceLimiter: new RateLimiterMemory({ points: maxAttempts, duration }),
  });
  return limiter;
}

function getKey(teamId: string, email: string) {
  return hash(`${teamId}:${email.toLowerCase()}`);
}

/**
 * Counts a password attempt against an account, whichever address it comes
 * from. Accounts that do not exist are counted too, so that the response does
 * not tell them apart.
 *
 * @param teamId the workspace.
 * @param email the email address of the account.
 * @throws RateLimitExceededError if there have been too many attempts.
 */
export async function countPasswordAttempt(teamId: string, email: string) {
  try {
    await getLimiter().consume(getKey(teamId, email));
  } catch (err) {
    if (err instanceof RateLimiterRes) {
      throw RateLimitExceededError(
        "Too many attempts. Try again in 15 minutes, or reset your password."
      );
    }
    throw err;
  }
}

/**
 * Forgets the attempts against an account after a successful one.
 *
 * @param teamId the workspace.
 * @param email the email address of the account.
 */
export async function clearPasswordAttempts(teamId: string, email: string) {
  await getLimiter().delete(getKey(teamId, email));
}
