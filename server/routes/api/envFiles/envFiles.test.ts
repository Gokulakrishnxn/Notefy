import { CollectionPermission, EnvFileEnvironment } from "@shared/types";
import { EnvFile, Event } from "@server/models";
import {
  buildAdmin,
  buildApiKey,
  buildCollection,
  buildTeam,
  buildUser,
  buildViewer,
} from "@server/test/factories";
import { getTestServer } from "@server/test/support";

const server = getTestServer();

async function setup(permission = CollectionPermission.ReadWrite) {
  const team = await buildTeam();
  const admin = await buildAdmin({ teamId: team.id });
  const member = await buildUser({ teamId: team.id });
  const collection = await buildCollection({
    teamId: team.id,
    userId: admin.id,
    permission,
  });
  const build = (environment: EnvFileEnvironment) =>
    EnvFile.create({
      name: `.env.${environment}`,
      environment,
      content: "API_KEY=super-secret",
      collectionId: collection.id,
      teamId: team.id,
      createdById: admin.id,
    });
  return { team, admin, member, collection, build };
}

describe("#envFiles.create", () => {
  it("should require authentication", async () => {
    const res = await server.post("/api/envFiles.create");
    expect(res.status).toEqual(401);
  });

  it("should store the content encrypted and leave it out of the response and event", async () => {
    const { member, collection } = await setup();
    const res = await server.post("/api/envFiles.create", member, {
      body: {
        collectionId: collection.id,
        name: ".env.local",
        environment: EnvFileEnvironment.Development,
        content: "API_KEY=super-secret",
      },
    });
    const body = await res.json();
    expect(res.status).toEqual(200);
    expect(JSON.stringify(body)).not.toContain("super-secret");

    const envFile = await EnvFile.findByPk(body.data.id, {
      rejectOnEmpty: true,
    });
    expect(envFile.content).toEqual("API_KEY=super-secret");
    expect(String(envFile.getDataValue("content"))).not.toContain(
      "super-secret"
    );

    const event = await Event.findOne({
      where: { modelId: body.data.id, name: "envFiles.create" },
      rejectOnEmpty: true,
    });
    expect(event.changes?.attributes).not.toHaveProperty("content");
  });

  it("should not allow two files with the same name", async () => {
    const { member, collection, build } = await setup();
    await build(EnvFileEnvironment.Development);
    const res = await server.post("/api/envFiles.create", member, {
      body: {
        collectionId: collection.id,
        name: ".env.development",
        environment: EnvFileEnvironment.Development,
      },
    });
    expect(res.status).toEqual(400);
  });

  it("should not allow a name with a path", async () => {
    const { member, collection } = await setup();
    const res = await server.post("/api/envFiles.create", member, {
      body: {
        collectionId: collection.id,
        name: "../.env",
        environment: EnvFileEnvironment.Development,
      },
    });
    expect(res.status).toEqual(400);
  });

  it("should only allow managers to add production files", async () => {
    const { admin, member, collection } = await setup();
    const body = {
      collectionId: collection.id,
      name: ".env.production",
      environment: EnvFileEnvironment.Production,
    };
    const denied = await server.post("/api/envFiles.create", member, { body });
    expect(denied.status).toEqual(403);
    const allowed = await server.post("/api/envFiles.create", admin, { body });
    expect(allowed.status).toEqual(200);
  });
});

describe("#envFiles.list", () => {
  it("should list files without their content", async () => {
    const { member, collection, build } = await setup();
    await build(EnvFileEnvironment.Development);
    await build(EnvFileEnvironment.Production);
    const res = await server.post("/api/envFiles.list", member, {
      body: { collectionId: collection.id },
    });
    const body = await res.json();
    expect(res.status).toEqual(200);
    expect(body.data).toHaveLength(2);
    expect(body.data[0]).not.toHaveProperty("content");
  });

  it("should not be available to people who cannot edit", async () => {
    const { team, member, collection } = await setup(CollectionPermission.Read);
    const viewer = await buildViewer({ teamId: team.id });
    for (const user of [member, viewer, await buildUser()]) {
      const res = await server.post("/api/envFiles.list", user, {
        body: { collectionId: collection.id },
      });
      expect(res.status).toEqual(403);
    }
  });
});

describe("#envFiles.info", () => {
  it("should return the content", async () => {
    const { member, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Development);
    const res = await server.post("/api/envFiles.info", member, {
      body: { id: envFile.id },
    });
    const body = await res.json();
    expect(res.status).toEqual(200);
    expect(body.data.content).toEqual("API_KEY=super-secret");
  });

  it("should not return production files to editors or other workspaces", async () => {
    const { member, admin, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Production);
    for (const user of [member, await buildAdmin()]) {
      const res = await server.post("/api/envFiles.info", user, {
        body: { id: envFile.id },
      });
      expect(res.status).toEqual(403);
    }
    const res = await server.post("/api/envFiles.info", admin, {
      body: { id: envFile.id },
    });
    expect(res.status).toEqual(200);
  });

  it("should not be available with an API key", async () => {
    const { admin, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Development);
    const apiKey = await buildApiKey({ userId: admin.id });
    const res = await server.post("/api/envFiles.info", {
      headers: { Authorization: `Bearer ${apiKey.value}` },
      body: { id: envFile.id },
    });
    expect(res.status).toEqual(403);
  });

  it("should not return files of a private collection to an admin who is not a member", async () => {
    const { team, collection, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Development);
    await collection.update({ permission: null });
    const other = await buildAdmin({ teamId: team.id });
    const res = await server.post("/api/envFiles.info", other, {
      body: { id: envFile.id },
    });
    expect(res.status).toEqual(403);
  });
});

describe("#envFiles.update", () => {
  it("should update the content", async () => {
    const { member, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Development);
    const res = await server.post("/api/envFiles.update", member, {
      body: {
        id: envFile.id,
        content: "A=1",
        lastUpdatedAt: envFile.updatedAt.toISOString(),
      },
    });
    expect(res.status).toEqual(200);
    await envFile.reload();
    expect(envFile.content).toEqual("A=1");
  });

  it("should not overwrite a newer version", async () => {
    const { member, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Development);
    const res = await server.post("/api/envFiles.update", member, {
      body: {
        id: envFile.id,
        content: "A=1",
        lastUpdatedAt: new Date(0).toISOString(),
      },
    });
    expect(res.status).toEqual(400);
  });

  it("should not let an editor change the environment of a production file", async () => {
    const { member, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Production);
    const res = await server.post("/api/envFiles.update", member, {
      body: { id: envFile.id, environment: EnvFileEnvironment.Development },
    });
    expect(res.status).toEqual(403);
  });
});

describe("#envFiles.delete", () => {
  it("should delete the file", async () => {
    const { member, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Development);
    const res = await server.post("/api/envFiles.delete", member, {
      body: { id: envFile.id },
    });
    expect(res.status).toEqual(200);
    expect(await EnvFile.findByPk(envFile.id)).toBeNull();
  });

  it("should not let an editor delete a production file", async () => {
    const { member, build } = await setup();
    const envFile = await build(EnvFileEnvironment.Production);
    const res = await server.post("/api/envFiles.delete", member, {
      body: { id: envFile.id },
    });
    expect(res.status).toEqual(403);
  });
});
