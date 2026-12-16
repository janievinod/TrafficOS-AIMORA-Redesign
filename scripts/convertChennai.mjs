import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import XLSX from "xlsx";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const inputPath = path.join(
  projectRoot,
  "data",
  "raw",
  "ChennaiTrajectoryData2.45-3.00PM.xlsx",
);
const outputPath = path.join(projectRoot, "src", "data", "chennai.json");
const vehicleTypes = new Map([
  [1, "bike"],
  [2, "car"],
  [3, "bus"],
  [4, "truck"],
  [5, "lcv"],
  [6, "auto"],
]);

const workbook = XLSX.readFile(inputPath);
const worksheet = workbook.Sheets[workbook.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(worksheet, {
  header: 1,
  raw: true,
  defval: null,
  blankrows: false,
});
const trajectories = [];

for (let index = 0; index < rows.length; index += 1) {
  const row = rows[index];
  if (row.every((value) => value === null || value === "")) continue;
  if (String(row[0]).trim().toLowerCase() === "vehicle number") continue;

  const [id, typeCode, t, , , x, , , y] = row;
  if (![id, typeCode, t, x, y].every(Number.isFinite)) {
    throw new Error(`Invalid trajectory data in spreadsheet row ${index + 1}`);
  }
  if (!vehicleTypes.has(typeCode)) {
    throw new Error(`Unknown vehicle type ${typeCode} in spreadsheet row ${index + 1}`);
  }
  if (t <= 180) {
    trajectories.push({ t, id, type: vehicleTypes.get(typeCode), x, y });
  }
}

trajectories.sort((a, b) => a.t - b.t);
await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(trajectories, null, 2)}\n`);

const vehiclesByType = new Map([...vehicleTypes.values()].map((type) => [type, new Set()]));
for (const { id, type } of trajectories) vehiclesByType.get(type).add(id);

const range = (key) => ({
  min: Math.min(...trajectories.map((row) => row[key])),
  max: Math.max(...trajectories.map((row) => row[key])),
});

console.log(`Total rows: ${trajectories.length}`);
console.log("Unique vehicles per type:");
for (const [type, vehicles] of vehiclesByType) {
  console.log(`  ${type}: ${vehicles.size}`);
}
console.log(`x range: ${range("x").min} to ${range("x").max}`);
console.log(`y range: ${range("y").min} to ${range("y").max}`);
