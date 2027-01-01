const issuer = "https://token.actions.githubusercontent.com";
const workflow =
  "SreckoStojic/buzzer-rivals/.github/workflows/stats.yml@refs/heads/main";
let jwks;
module.exports = async function fromRunner(header) {
  if (!header?.startsWith("Bearer ")) return false;
  try {
    const { createRemoteJWKSet, jwtVerify } = await import("jose");
    jwks ??= createRemoteJWKSet(new URL(issuer + "/.well-known/jwks"));
    const { payload } = await jwtVerify(header.slice(7), jwks, {
      issuer,
      audience: "https://buzzer-rivals.vercel.app/api/stats",
      algorithms: ["RS256"],
      maxTokenAge: "5m",
      requiredClaims: ["exp"],
    });
    return (
      payload.repository_id === "1520559594" &&
      payload.workflow_ref === workflow &&
      payload.ref === "refs/heads/main" &&
      ["push", "schedule", "workflow_dispatch"].includes(payload.event_name)
    );
  } catch {
    return false;
  }
};
