import { realpathSync } from "node:fs";
import { resolve } from "node:path";
import { chdir } from "node:process";
import { URL, fileURLToPath, pathToFileURL } from "node:url";

// Vite/Vitest can resolve the same Windows module under two different IDs when
// CMD's current directory uses a lower-case drive letter. Use the actual path
// before loading the runner or creating its worker processes.
const root = realpathSync.native(fileURLToPath(new URL("../", import.meta.url)));
chdir(root);
await import(pathToFileURL(resolve(root, "node_modules/vitest/vitest.mjs")).href);
