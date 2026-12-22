import { createHash } from "node:crypto";
import { copyFile, mkdir, readFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageRoot = path.join(root, "node_modules", "@mediapipe", "tasks-vision");
const publicRoot = path.join(root, "public", "mediapipe");
const wasmRoot = path.join(publicRoot, "wasm");
const modelPath = path.join(publicRoot, "face_landmarker.task");
const expectedModelSha256 = "64184e229b263107bc2b804c6625db1341ff2bb731874b0bcc2fe6544e0bc9ff";

const model = await readFile(modelPath);
const actualModelSha256 = createHash("sha256").update(model).digest("hex");
if (actualModelSha256 !== expectedModelSha256) {
  throw new Error("The self-hosted Face Landmarker model is missing or does not match its pinned checksum.");
}

await mkdir(wasmRoot, { recursive: true });
for (const name of ["vision_wasm_internal.js", "vision_wasm_internal.wasm"]) {
  await copyFile(path.join(packageRoot, "wasm", name), path.join(wasmRoot, name));
}
for (const name of ["vision_wasm_module_internal.js", "vision_wasm_module_internal.wasm"]) {
  await rm(path.join(wasmRoot, name), { force: true });
}
