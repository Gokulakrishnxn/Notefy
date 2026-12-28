import "./bootstrap";
import * as readline from "node:readline";
import { Writable } from "node:stream";
import { UserValidation } from "@shared/validations";
import { User } from "@server/models";

/**
 * Asks a question in the terminal.
 *
 * @param question the text to show.
 * @param hidden whether to hide what is typed.
 * @returns the answer.
 */
function ask(question: string, hidden = false): Promise<string> {
  process.stdout.write(question);

  const rl = readline.createInterface({
    input: process.stdin,
    output: hidden
      ? new Writable({ write: (_chunk, _encoding, done) => done() })
      : process.stdout,
    terminal: process.stdin.isTTY,
  });

  return new Promise((resolve) => {
    rl.question("", (answer) => {
      rl.close();
      if (hidden) {
        process.stdout.write("\n");
      }
      resolve(answer);
    });
  });
}

/**
 * Sets the password of an account from the server, for when nobody can sign in.
 */
export default async function main() {
  const users = await User.scope("withAuthentications").findAll({
    order: [["createdAt", "ASC"]],
    limit: 50,
  });

  if (!users.length) {
    console.log("There are no accounts yet. Create one in the browser.");
    process.exit(1);
  }

  console.log("Accounts:\n");
  users.forEach((user, index) => {
    console.log(`  ${index + 1}. ${user.name} – ${user.email}`);
  });

  const answer = (await ask("\nNumber or email of the account: ")).trim();
  const user =
    users[Number(answer) - 1] ??
    users.find(({ email }) => email?.toLowerCase() === answer.toLowerCase());

  if (!user) {
    console.log("No account matches that. Nothing was changed.");
    process.exit(1);
  }

  if (user.authentications.length) {
    console.log("This account signs in with a provider, not a password.");
    process.exit(1);
  }

  const password = await ask("New password (hidden while you type): ", true);
  if (
    password.length < UserValidation.minPasswordLength ||
    password.length > UserValidation.maxPasswordLength
  ) {
    console.log(
      `Use ${UserValidation.minPasswordLength} to ${UserValidation.maxPasswordLength} characters. Nothing was changed.`
    );
    process.exit(1);
  }

  if (password !== (await ask("Type it again: ", true))) {
    console.log("The passwords do not match. Nothing was changed.");
    process.exit(1);
  }

  await user.setPassword(password);
  console.log(`\nDone. Sign in with ${user.email} and the new password.`);
  process.exit(0);
}

void main();
