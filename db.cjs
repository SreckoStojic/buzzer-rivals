module.exports = function () {
  const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
  if (!url || (!authToken && !url.startsWith("file:")))
    throw Error("Potrebne su Turso promenljive");
  return require("@libsql/client").createClient({ url, authToken });
};
