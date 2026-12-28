import { EnvFileEnvironment } from "../types";

/** A variable that is defined in an env file. */
export interface EnvVariable {
  key: string;
  value: string;
}

/** The characters allowed in the name of a variable. */
export const envKeyRegex = /^[a-zA-Z_][a-zA-Z0-9_.-]*$/;

const lineRegex =
  /^[^\S\n]*(?:export[^\S\n]+)?([a-zA-Z_][a-zA-Z0-9_.-]*)[^\S\n]*=[^\S\n]*("(?:\\[\s\S]|[^"\\])*"|'[^']*'|`[^`]*`|[^\n]*)/gm;

/**
 * Reads the variables from the text of an env file. Comments and lines that do
 * not define a variable are skipped, and the last definition of a key wins.
 *
 * @param text the content of the file.
 * @returns the variables, in the order that they are defined.
 */
export function parseEnvFile(text: string): EnvVariable[] {
  const variables = new Map<string, string>();
  for (const [, key, raw] of text.replace(/\r\n?/g, "\n").matchAll(lineRegex)) {
    variables.set(key, readValue(raw));
  }
  return Array.from(variables, ([key, value]) => ({ key, value }));
}

/**
 * Sets a variable in the text of an env file, other lines and comments are kept.
 * A new variable is added to the end.
 *
 * @param text the content of the file.
 * @param key the name of the variable.
 * @param value the value of the variable.
 * @returns the new content of the file.
 */
export function setEnvVariable(
  text: string,
  key: string,
  value: string
): string {
  const normalized = text.replace(/\r\n?/g, "\n");
  const line = `${key}=${quoteValue(value)}`;
  const existing = Array.from(normalized.matchAll(lineRegex)).filter(
    (match) => match[1] === key
  );
  const last = existing.at(-1);
  if (last) {
    return (
      normalized.slice(0, last.index) +
      line +
      normalized.slice(last.index + last[0].length)
    );
  }

  const separator = !normalized || normalized.endsWith("\n") ? "" : "\n";
  return `${normalized}${separator}${line}\n`;
}

/**
 * Removes a variable from the text of an env file, other lines and comments are kept.
 *
 * @param text the content of the file.
 * @param key the name of the variable.
 * @returns the new content of the file.
 */
export function removeEnvVariable(text: string, key: string): string {
  const normalized = text.replace(/\r\n?/g, "\n");
  let result = "";
  let position = 0;
  for (const match of normalized.matchAll(lineRegex)) {
    if (match[1] !== key) {
      continue;
    }
    result += normalized.slice(position, match.index);
    const lineEnd = normalized.indexOf("\n", match.index + match[0].length);
    position = lineEnd === -1 ? normalized.length : lineEnd + 1;
  }
  return result + normalized.slice(position);
}

/**
 * Lists which variables were added, changed and removed between two versions.
 *
 * @param before the old content of the file.
 * @param after the new content of the file.
 * @returns the names of the variables.
 */
export function compareEnvFiles(before: string, after: string) {
  const old = new Map(parseEnvFile(before).map((v) => [v.key, v.value]));
  const current = new Map(parseEnvFile(after).map((v) => [v.key, v.value]));
  const keys = Array.from(current.keys());
  return {
    added: keys.filter((key) => !old.has(key)),
    changed: keys.filter(
      (key) => old.has(key) && old.get(key) !== current.get(key)
    ),
    removed: Array.from(old.keys()).filter((key) => !current.has(key)),
  };
}

/**
 * Guesses the environment from the name of an env file.
 *
 * @param name the file name.
 * @returns the environment, or undefined if the name does not tell.
 */
export function environmentFromFileName(
  name: string
): EnvFileEnvironment | undefined {
  const parts = name.toLowerCase().split(/[._-]/);
  const has = (...words: string[]) =>
    words.some((word) => parts.includes(word));

  if (has("production", "prod")) {
    return EnvFileEnvironment.Production;
  }
  if (has("staging", "stage")) {
    return EnvFileEnvironment.Staging;
  }
  if (has("preview")) {
    return EnvFileEnvironment.Preview;
  }
  if (has("development", "dev", "local")) {
    return EnvFileEnvironment.Development;
  }
  return undefined;
}

/**
 * Returns the file name that is commonly used for an environment.
 *
 * @param environment the environment.
 * @returns the name.
 */
export function envFileName(environment: EnvFileEnvironment): string {
  return environment === EnvFileEnvironment.Other
    ? ".env"
    : `.env.${environment}`;
}

function readValue(raw: string): string {
  const quote = raw[0];
  if (
    raw.length > 1 &&
    (quote === '"' || quote === "'" || quote === "`") &&
    raw.endsWith(quote)
  ) {
    const inner = raw.slice(1, -1);
    return quote === '"'
      ? inner.replace(/\\([nrt"\\$])/g, (_match, char: string) =>
          char === "n" ? "\n" : char === "r" ? "\r" : char === "t" ? "\t" : char
        )
      : inner;
  }

  // An unquoted value ends at a comment.
  return raw.replace(/(^|\s)#.*$/, "").trim();
}

function quoteValue(value: string): string {
  if (/^[^\s"'`#\\$]*$/.test(value)) {
    return value;
  }
  if (!/['\n\r]/.test(value)) {
    return `'${value}'`;
  }
  const escaped = value
    .replace(/[\\"$]/g, "\\$&")
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r");
  return `"${escaped}"`;
}
