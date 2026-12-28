import { PropertyType, type PropertyDefinition } from "@shared/types";
import { moveProperty } from "./utils";

const properties: PropertyDefinition[] = ["a", "b", "c"].map((id) => ({
  id,
  name: id,
  type: PropertyType.Text,
}));

const order = (result: PropertyDefinition[]) =>
  result.map(({ id }) => id).join("");

describe("moveProperty", () => {
  it("should move a property forward to the position of the target", () => {
    expect(order(moveProperty(properties, "a", "b"))).toBe("bac");
    expect(order(moveProperty(properties, "a", "c"))).toBe("bca");
  });

  it("should move a property backward to the position of the target", () => {
    expect(order(moveProperty(properties, "c", "a"))).toBe("cab");
  });

  it("should not change the original array", () => {
    moveProperty(properties, "c", "a");
    expect(order(properties)).toBe("abc");
  });

  it("should keep the order when a property does not exist", () => {
    expect(moveProperty(properties, "x", "a")).toBe(properties);
    expect(moveProperty(properties, "a", "x")).toBe(properties);
  });
});
