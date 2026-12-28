import crypto from "node:crypto";

/** The cost of new hashes, about 64 MB of memory each. */
const params = { N: 2 ** 16, r: 8, p: 2 };

const keyLength = 32;

/**
 * Hash a password for storage, with a random salt.
 *
 * @param password The password in plain text.
 * @returns The hash, including the salt and the cost it was made with.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const key = await deriveKey(password, salt, params);

  return [
    "scrypt",
    params.N,
    params.r,
    params.p,
    salt.toString("base64"),
    key.toString("base64"),
  ].join("$");
}

/**
 * Check a password against a stored hash. Without a hash the same work is done,
 * so that the response time does not show whether an account has a password.
 *
 * @param password The password in plain text.
 * @param stored The stored hash, if there is one.
 * @returns Whether the password is correct.
 */
export async function verifyPassword(
  password: string,
  stored: string | null | undefined
): Promise<boolean> {
  const [algorithm, N, r, p, salt, key] = stored?.split("$") ?? [];

  if (algorithm !== "scrypt" || !salt || !key) {
    await deriveKey(password, Buffer.alloc(16), params);
    return false;
  }

  const expected = Buffer.from(key, "base64");
  const actual = await deriveKey(password, Buffer.from(salt, "base64"), {
    N: Number(N),
    r: Number(r),
    p: Number(p),
  });

  return (
    expected.length === actual.length &&
    crypto.timingSafeEqual(expected, actual)
  );
}

function deriveKey(
  password: string,
  salt: Buffer,
  { N, r, p }: typeof params
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(
      // The same character can be typed as different code points.
      password.normalize("NFKC"),
      salt,
      keyLength,
      { N, r, p, maxmem: 256 * N * r },
      (err, key) => (err ? reject(err) : resolve(key))
    );
  });
}
