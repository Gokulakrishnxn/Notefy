import { EnvFileEnvironment } from "../types";
import {
  compareEnvFiles,
  environmentFromFileName,
  parseEnvFile,
  removeEnvVariable,
  setEnvVariable,
} from "./envFile";

describe("parseEnvFile", () => {
  it("should read variables and skip comments", () => {
    expect(
      parseEnvFile(
        "# comment\nA=1\r\nexport B = two words # note\n\nnot a variable\nC=\nURL=https://a.b/#x"
      )
    ).toEqual([
      { key: "A", value: "1" },
      { key: "B", value: "two words" },
      { key: "C", value: "" },
      { key: "URL", value: "https://a.b/#x" },
    ]);
  });

  it("should read quoted values", () => {
    expect(
      parseEnvFile(
        `A="x # y"\nB='it"s'\nC="1\\n2"\nD="line 1\nline 2"\nE=\`t\``
      )
    ).toEqual([
      { key: "A", value: "x # y" },
      { key: "B", value: 'it"s' },
      { key: "C", value: "1\n2" },
      { key: "D", value: "line 1\nline 2" },
      { key: "E", value: "t" },
    ]);
  });

  it("should use the last definition of a key", () => {
    expect(parseEnvFile("A=1\nA=2")).toEqual([{ key: "A", value: "2" }]);
  });
});

describe("setEnvVariable", () => {
  it("should add a variable to the end", () => {
    expect(setEnvVariable("", "A", "1")).toBe("A=1\n");
    expect(setEnvVariable("# note\nA=1", "B", "2")).toBe("# note\nA=1\nB=2\n");
  });

  it("should replace a variable and keep the other lines", () => {
    expect(setEnvVariable('# a\nA="x\ny"\nB=2 # b\n', "A", "$&")).toBe(
      "# a\nA='$&'\nB=2 # b\n"
    );
  });

  it.each([
    "plain",
    "two words",
    "",
    "it's",
    'say "hi"',
    "a#b",
    "$HOME",
    "back\\slash",
    "C:\\new",
    "'mixed' \"quotes\" \\n $x",
    "line 1\nline 2",
    "-----BEGIN KEY-----\nab+/=\n-----END KEY-----\n",
  ])("should read back the value %j", (value) => {
    expect(parseEnvFile(setEnvVariable("X=1", "KEY", value))).toContainEqual({
      key: "KEY",
      value,
    });
  });
});

describe("removeEnvVariable", () => {
  it("should remove every definition and keep the other lines", () => {
    expect(removeEnvVariable("# a\nA=1 # x\nB='2\n3'\nA=4", "A")).toBe(
      "# a\nB='2\n3'\n"
    );
  });
});

describe("compareEnvFiles", () => {
  it("should list the names that differ", () => {
    expect(compareEnvFiles("A=1\nB=1\nC=1", 'A="1"\nB=2\nD=1')).toEqual({
      added: ["D"],
      changed: ["B"],
      removed: ["C"],
    });
  });
});

describe("environmentFromFileName", () => {
  it.each([
    [".env", undefined],
    [".env.local", EnvFileEnvironment.Development],
    [".env.production.local", EnvFileEnvironment.Production],
    [".prod.vars", EnvFileEnvironment.Production],
    ["api.staging.env", EnvFileEnvironment.Staging],
    [".env.preview", EnvFileEnvironment.Preview],
  ])("should guess from %s", (name, environment) => {
    expect(environmentFromFileName(name)).toBe(environment);
  });
});
