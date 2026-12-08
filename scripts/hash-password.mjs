// Sets the admin password.
//
//   node scripts/hash-password.mjs "your new password"          # print the line
//   node scripts/hash-password.mjs "your new password" --save   # write .env.local
//
// The password is hashed with bcrypt (cost 12) and the hash is base64 encoded,
// because the "$" signs of a raw bcrypt hash are rewritten when Next.js loads
// .env files. Put the same ADMIN_PASSWORD_HASH line in the hosting dashboard.
import { readFileSync, writeFileSync } from "node:fs";
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password || password.startsWith("--")) {
  console.error('Usage: node scripts/hash-password.mjs "<password>" [--save]');
  process.exit(1);
}
if (password.length < 8) {
  console.error("Use at least 8 characters.");
  process.exit(1);
}
const encoded = Buffer.from(bcrypt.hashSync(password, 12)).toString("base64");
const line = `ADMIN_PASSWORD_HASH=${encoded}`;

if (process.argv.includes("--save")) {
  const file = ".env.local";
  let text = "";
  try {
    text = readFileSync(file, "utf8");
  } catch {}
  text = /^ADMIN_PASSWORD_HASH=.*$/m.test(text)
    ? text.replace(/^ADMIN_PASSWORD_HASH=.*$/m, line)
    : `${text.replace(/\s*$/, "")}\n${line}\n`;
  writeFileSync(file, text);
  console.log("Saved to .env.local. Restart the dev server to use it.");
} else {
  console.log(line);
}
