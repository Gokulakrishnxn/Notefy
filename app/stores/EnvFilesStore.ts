import invariant from "invariant";
import { runInAction } from "mobx";
import type { EnvFileEnvironment } from "@shared/types";
import EnvFile from "~/models/EnvFile";
import { client } from "~/utils/ApiClient";
import type RootStore from "./RootStore";
import Store, { RPCAction } from "./base/Store";

/** The content of an env file at a point in time. */
export interface EnvFileVersion {
  /** The text of the file. */
  content: string;
  /** When this version was saved. */
  updatedAt: string;
}

export interface EnvFileFields {
  name: string;
  environment: EnvFileEnvironment;
  content: string;
}

export default class EnvFilesStore extends Store<EnvFile> {
  actions = [RPCAction.List, RPCAction.Delete];

  constructor(rootStore: RootStore) {
    super(rootStore, EnvFile);
  }

  /**
   * Returns the env files of a collection, ordered by name.
   *
   * @param collectionId the ID of the collection.
   * @returns the env files.
   */
  inCollection(collectionId: string): EnvFile[] {
    return Array.from(this.data.values())
      .filter((file) => file.collectionId === collectionId)
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /**
   * Loads the env files of a collection, without their content. Files that were
   * deleted in the meantime are removed.
   *
   * @param collectionId the ID of the collection.
   */
  async fetchInCollection(collectionId: string): Promise<void> {
    const res = await client.post("/envFiles.list", { collectionId });
    invariant(res?.data, "Data should be available");
    runInAction(() => {
      const files: EnvFile[] = res.data.map(this.add);
      this.inCollection(collectionId)
        .filter((file) => !files.includes(file))
        .forEach((file) => this.remove(file.id));
    });
  }

  /**
   * Loads the content of an env file. It is not kept in the store.
   *
   * @param file the env file.
   * @returns the current version of the content.
   */
  async fetchContent(file: EnvFile): Promise<EnvFileVersion> {
    const res = await client.post("/envFiles.info", { id: file.id });
    invariant(res?.data, "Data should be available");
    const { content, ...rest } = res.data;
    this.add(rest);
    return { content, updatedAt: rest.updatedAt };
  }

  /**
   * Adds an env file to a collection.
   *
   * @param collectionId the ID of the collection.
   * @param fields the values of the new file.
   * @returns the env file.
   */
  async createFile(
    collectionId: string,
    fields: EnvFileFields
  ): Promise<EnvFile> {
    const res = await client.post("/envFiles.create", {
      collectionId,
      ...fields,
    });
    invariant(res?.data, "Data should be available");
    return this.add(res.data);
  }

  /**
   * Saves changes to an env file, unless someone else saved a newer version.
   *
   * @param file the env file.
   * @param version the version that was edited.
   * @param fields the values to change.
   * @returns the new version.
   */
  async updateFile(
    file: EnvFile,
    version: EnvFileVersion,
    fields: Partial<EnvFileFields>
  ): Promise<EnvFileVersion> {
    const res = await client.post("/envFiles.update", {
      id: file.id,
      lastUpdatedAt: version.updatedAt,
      ...fields,
    });
    invariant(res?.data, "Data should be available");
    this.add(res.data);
    return {
      content: fields.content ?? version.content,
      updatedAt: res.data.updatedAt,
    };
  }
}
