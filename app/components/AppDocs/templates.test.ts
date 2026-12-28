import { PropertyValidation } from "@shared/validations";
import {
  appDocTemplates,
  appSpaceSchema,
  initialProperties,
} from "./templates";

describe("app documentation templates", () => {
  it("should have unique ids that can be stored as option ids", () => {
    const ids = appDocTemplates.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of [...ids, ...appSpaceSchema.map((p) => p.id)]) {
      expect(id).toMatch(PropertyValidation.idRegex);
    }
  });

  it("should set the type and status in an app space", () => {
    expect(initialProperties(appDocTemplates[0], appSpaceSchema)).toEqual({
      type: "overview",
      status: "draft",
    });
  });

  it("should not set properties the collection does not define", () => {
    expect(initialProperties(appDocTemplates[0], [])).toEqual({});
  });
});
