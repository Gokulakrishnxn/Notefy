import { Event, User } from "@server/models";
import {
  buildApiKey,
  buildInvite,
  buildSubdomain,
  buildTeam,
  buildUser,
} from "@server/test/factories";
import { getTestServer } from "@server/test/support";
import { PasswordResetEmail } from "../email/templates/PasswordResetEmail";
import { maxAttempts } from "../passwordAttempts";

const server = getTestServer();
const password = "correct horse";

async function buildPasswordUser() {
  const subdomain = buildSubdomain();
  const team = await buildTeam({ subdomain });
  const user = await buildUser({ teamId: team.id, authentications: [] });
  await user.setPassword(password);
  return { team, user, headers: { host: `${subdomain}.outline.dev` } };
}

describe("password", () => {
  it("should sign in with the correct password", async () => {
    const { user, headers } = await buildPasswordUser();
    const res = await server.post("/auth/password", {
      body: { email: user.email?.toUpperCase(), password },
      headers,
    });
    const body = await res.json();

    expect(res.status).toEqual(200);
    expect(res.headers.get("location")).toBeNull();
    expect(body.redirect).toContain("/auth/redirect?token=");
  });

  it("should find accounts saved with capital letters", async () => {
    const { user, headers } = await buildPasswordUser();
    await user.update({ email: user.email?.toUpperCase() });
    const res = await server.post("/auth/password", {
      body: { email: user.email?.toLowerCase(), password },
      headers,
    });
    expect(res.status).toEqual(200);
  });

  it("should give the same error for any wrong details", async () => {
    const { team, user, headers } = await buildPasswordUser();
    const withoutPassword = await buildUser({
      teamId: team.id,
      authentications: [],
    });

    for (const email of [
      user.email,
      withoutPassword.email,
      "nobody@example.com",
    ]) {
      const res = await server.post("/auth/password", {
        body: { email, password: "wrong password" },
        headers,
      });
      const body = await res.json();

      expect(res.status).toEqual(400);
      expect(body.message).toEqual("Incorrect email or password");
      expect(res.headers.get("set-cookie") ?? "").not.toContain("accessToken");
    }
  });

  it("should not sign in to another workspace", async () => {
    const { user } = await buildPasswordUser();
    const { headers } = await buildPasswordUser();
    const res = await server.post("/auth/password", {
      body: { email: user.email, password },
      headers,
    });
    expect(res.status).toEqual(400);
  });

  it("should not sign in users of an SSO provider", async () => {
    const { team, headers } = await buildPasswordUser();
    const user = await buildUser({ teamId: team.id });
    await user.setPassword(password);
    const res = await server.post("/auth/password", {
      body: { email: user.email, password },
      headers,
    });
    expect(res.status).toEqual(400);
  });

  it("should not sign in suspended users", async () => {
    const { user, headers } = await buildPasswordUser();
    await user.update({ suspendedAt: new Date() });
    const res = await server.post("/auth/password", {
      body: { email: user.email, password },
      headers,
    });
    const body = await res.json();
    expect(body.redirect).toContain("notice=user-suspended");
  });

  it("should not sign in when email sign-in is off", async () => {
    const { team, user, headers } = await buildPasswordUser();
    await team.update({ guestSignin: false });
    const res = await server.post("/auth/password", {
      body: { email: user.email, password },
      headers,
    });
    expect(res.status).toEqual(403);
  });

  it("should limit the attempts on an account", async () => {
    const { user, headers } = await buildPasswordUser();
    for (let i = 0; i < maxAttempts; i++) {
      await server.post("/auth/password", {
        body: { email: user.email, password: "wrong password" },
        headers,
      });
    }

    const res = await server.post("/auth/password", {
      body: { email: user.email, password },
      headers,
    });
    expect(res.status).toEqual(429);
  });
});

describe("password.forgot", () => {
  it("should only email accounts that exist, with the same response", async () => {
    const spy = vi.spyOn(PasswordResetEmail.prototype, "schedule");
    const { user, headers } = await buildPasswordUser();

    for (const email of ["nobody@example.com", user.email]) {
      const res = await server.post("/auth/password.forgot", {
        body: { email },
        headers,
      });
      expect(res.status).toEqual(200);
      expect(await res.json()).toMatchObject({ success: true });
    }

    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });
});

describe("password.reset", () => {
  it("should set the password once and end other sessions", async () => {
    const { user, headers } = await buildPasswordUser();
    const session = user.getSessionToken();
    const resetToken = user.getPasswordResetToken();
    const reset = () =>
      server.post("/auth/password.reset", {
        body: { resetToken, password: "another password" },
        headers,
      });

    const res = await reset();
    expect(res.status).toEqual(200);
    expect((await res.json()).redirect).toContain("/auth/redirect?token=");

    expect((await reset()).status).toEqual(400);

    const info = await server.post("/api/auth.info", {
      headers: { authorization: `Bearer ${session}` },
    });
    expect(info.status).toEqual(401);

    const signin = await server.post("/auth/password", {
      body: { email: user.email, password: "another password" },
      headers,
    });
    expect(signin.status).toEqual(200);
  });

  it("should reject expired tokens and other kinds of token", async () => {
    const { user, headers } = await buildPasswordUser();

    vi.useFakeTimers({
      now: Date.now() - 61 * 60 * 1000,
      toFake: ["Date"],
    });
    const expired = user.getPasswordResetToken();
    vi.useRealTimers();

    for (const resetToken of [expired, user.getSessionToken(), "nonsense"]) {
      const res = await server.post("/auth/password.reset", {
        body: { resetToken, password: "another password" },
        headers,
      });
      expect(res.status).toEqual(400);
    }
  });

  it("should reject short passwords and keep the link working", async () => {
    const { user, headers } = await buildPasswordUser();
    const resetToken = user.getPasswordResetToken();
    const post = (value: string) =>
      server.post("/auth/password.reset", {
        body: { resetToken, password: value },
        headers,
      });

    expect((await post("short")).status).toEqual(400);
    expect((await post("long enough")).status).toEqual(200);
  });

  it("should accept the invite of an invited user", async () => {
    const { team, headers } = await buildPasswordUser();
    const invited = await buildInvite({ teamId: team.id });
    const res = await server.post("/auth/password.reset", {
      body: { resetToken: invited.getPasswordResetToken(), password },
      headers,
    });

    expect(res.status).toEqual(200);
    expect(
      await Event.count({
        where: { name: "users.invite_accepted", userId: invited.id },
      })
    ).toEqual(1);
  });
});

describe("password.update", () => {
  it("should require the current password and keep this session", async () => {
    const { user } = await buildPasswordUser();
    const token = user.getSessionToken();
    const post = (currentPassword?: string) =>
      server.post("/api/password.update", {
        headers: { authorization: `Bearer ${token}` },
        body: { currentPassword, password: "another password" },
      });

    expect((await post()).status).toEqual(400);
    expect((await post("wrong password")).status).toEqual(400);

    const res = await post(password);
    expect(res.status).toEqual(200);

    const cookie = /accessToken=([^;]+)/.exec(
      res.headers.get("set-cookie") ?? ""
    )?.[1];
    const info = await server.post("/api/auth.info", {
      headers: { authorization: `Bearer ${cookie}` },
    });
    const body = await info.json();
    expect(info.status).toEqual(200);
    expect(body.data.user.hasPassword).toBe(true);
    expect(JSON.stringify(body)).not.toContain("scrypt");
  });

  it("should set a first password without a current one", async () => {
    const user = await buildUser({ authentications: [] });
    const res = await server.post("/api/password.update", {
      headers: { authorization: `Bearer ${user.getSessionToken()}` },
      body: { password },
    });
    const reloaded = await User.findByPk(user.id, { rejectOnEmpty: true });

    expect(res.status).toEqual(200);
    expect(reloaded.passwordHash).toMatch(/^scrypt\$/);
  });

  it("should not accept an API key", async () => {
    const { user } = await buildPasswordUser();
    const apiKey = await buildApiKey({ userId: user.id });
    const res = await server.post("/api/password.update", {
      headers: { authorization: `Bearer ${apiKey.value}` },
      body: { currentPassword: password, password: "another password" },
    });
    expect(res.status).toEqual(403);
  });
});
