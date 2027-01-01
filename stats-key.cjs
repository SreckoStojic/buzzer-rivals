const crypto = require("node:crypto"),
  fs = require("node:fs"),
  { execFileSync } = require("node:child_process");
const file = ".env.stats-sign.dpapi";
function protect(buffer, command) {
  return execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "$ErrorActionPreference='Stop';Add-Type -AssemblyName System.Security;$v=[Convert]::FromBase64String([Console]::ReadLine());[Convert]::ToBase64String([Security.Cryptography.ProtectedData]::" +
        command +
        "($v,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser))",
    ],
    { input: buffer + "\n", windowsHide: true, encoding: "utf8" },
  ).trim();
}
if (require.main === module) {
  if (fs.existsSync(file) || fs.existsSync("stats-public.json"))
    throw Error("Key exists");
  const { privateKey, publicKey } = crypto.generateKeyPairSync("ed25519");
  fs.writeFileSync(
    file,
    protect(
      privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"),
      "Protect",
    ),
    { flag: "wx" },
  );
  fs.writeFileSync(
    "stats-public.json",
    JSON.stringify(publicKey.export({ format: "jwk" })),
    { flag: "wx" },
  );
}
module.exports = () =>
  crypto.createPrivateKey({
    key: Buffer.from(
      protect(fs.readFileSync(file, "utf8"), "Unprotect"),
      "base64",
    ),
    format: "der",
    type: "pkcs8",
  });
