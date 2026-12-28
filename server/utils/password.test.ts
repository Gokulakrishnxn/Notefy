import { hashPassword, verifyPassword } from "./password";

describe("password", () => {
  it("should verify the correct password only", async () => {
    const hash = await hashPassword("correct horse");

    expect(hash).not.toContain("correct horse");
    expect(await verifyPassword("correct horse", hash)).toBe(true);
    expect(await verifyPassword("Correct horse", hash)).toBe(false);
  });

  it("should use a different salt each time", async () => {
    expect(await hashPassword("same")).not.toEqual(await hashPassword("same"));
  });

  it("should fail without a usable hash", async () => {
    expect(await verifyPassword("", null)).toBe(false);
    expect(await verifyPassword("password", "password")).toBe(false);
  });
});
