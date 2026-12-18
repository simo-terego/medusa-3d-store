// Prototype Postgres for the VM (no system Postgres / Docker here).
// On Simo's PC prefer Docker or apt postgresql — see README-AR.md.
import EmbeddedPostgres from "embedded-postgres"
import path from "path"
import { fileURLToPath } from "url"

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const pg = new EmbeddedPostgres({
  databaseDir: path.join(root, ".pgdata"),
  user: "medusa",
  password: process.env.PG_PASSWORD || "medusa",
  port: 5433,
  persistent: true,
  createPostgresUser: true,
})

try { await pg.initialise() } catch (e) { console.log("init:", e.message?.slice(0, 120)) }
await pg.start()
try { await pg.createDatabase("medusa_3d_store") } catch (e) { console.log("db:", e.message?.slice(0, 120)) }
console.log("POSTGRES READY on port 5433, db medusa_3d_store")
process.on("SIGTERM", async () => { await pg.stop(); process.exit(0) })
setInterval(() => {}, 1 << 30)
