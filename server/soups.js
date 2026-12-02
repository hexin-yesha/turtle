import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const TYPES = ["清汤", "红汤", "黑汤", "王八汤"];

const dataDir = path.join(path.dirname(fileURLToPath(import.meta.url)), "data");
const soupsFile = path.join(dataDir, "soups.json");

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2), "utf8");
}

function emptySoups() {
  return Object.fromEntries(TYPES.map((type) => [type, []]));
}

function normalizeSoups(raw) {
  const next = emptySoups();
  if (!raw || typeof raw !== "object") return next;
  for (const type of TYPES) {
    const list = Array.isArray(raw[type]) ? raw[type] : [];
    next[type] = list
      .filter((item) => item && item.id)
      .map((item) => ({
        id: String(item.id),
        name: String(item.name || ""),
        surface: String(item.surface || ""),
        bottom: String(item.bottom || ""),
      }));
  }
  return next;
}

function parseFields({ name, surface, bottom }) {
  const item = {
    name: String(name || "").trim(),
    surface: String(surface || "").trim(),
    bottom: String(bottom || "").trim(),
  };
  if (!item.name || !item.surface || !item.bottom) return null;
  return item;
}

/** 全部题目都在 server/data/soups.json */
let soups = normalizeSoups(readJson(soupsFile, emptySoups()));

function saveSoups() {
  writeJson(soupsFile, soups);
}

function findSoup(id) {
  for (const type of TYPES) {
    const index = (soups[type] ?? []).findIndex((item) => item.id === id);
    if (index >= 0) {
      return { type, index, item: soups[type][index] };
    }
  }
  return null;
}

export function getBankList(type) {
  if (type && type !== "全部") {
    return (soups[type] ?? []).map((item) => ({ ...item, type }));
  }
  return TYPES.flatMap((soupType) =>
    (soups[soupType] ?? []).map((item) => ({ ...item, type: soupType })),
  );
}

export function pickRandomSoup(type) {
  const list = getBankList(
    type && type !== "random" && type !== "全部" ? type : "全部",
  );
  if (!list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

export function getSoupById(id) {
  const found = findSoup(id);
  if (!found) return null;
  return { ...found.item, type: found.type };
}

export function addSoup({ type, name, surface, bottom }) {
  if (!TYPES.includes(type)) return { error: "类型无效" };
  const fields = parseFields({ name, surface, bottom });
  if (!fields) return { error: "参数不完整" };
  const item = { id: `soup-${Date.now()}`, ...fields };
  soups[type].push(item);
  saveSoups();
  return { soup: { ...item, type } };
}

export function updateSoup({ id, type, name, surface, bottom }) {
  if (!id) return { error: "参数不完整" };
  if (!TYPES.includes(type)) return { error: "类型无效" };
  const found = findSoup(id);
  if (!found) return { error: "题目不存在" };
  const fields = parseFields({ name, surface, bottom });
  if (!fields) return { error: "参数不完整" };

  const item = { id, ...fields };
  soups[found.type].splice(found.index, 1);
  soups[type].push(item);
  saveSoups();
  return { soup: { ...item, type } };
}

export function removeSoup(id) {
  const found = findSoup(id);
  if (!found) return { error: "题目不存在" };
  soups[found.type].splice(found.index, 1);
  saveSoups();
  return { ok: true };
}
