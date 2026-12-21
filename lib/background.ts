/**
 * Custom background image, stored ONLY on this device (IndexedDB).
 * Nothing is uploaded, so it uses no Supabase storage.
 */

const DB = "mypay";
const STORE = "backgrounds";
const MAX_INPUT_BYTES = 20 * 1024 * 1024; // reject huge files before decoding
const MAX_SIDE = 1600; // resize long side to this many px
const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const req = run(db.transaction(STORE, mode).objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }).finally(() => db.close());
}

export function validateBackground(file: File): string | null {
  if (!ALLOWED.includes(file.type)) return "ຮອງຮັບສະເພາະຮູບ JPG, PNG, WEBP";
  if (file.size > MAX_INPUT_BYTES) return "ຮູບໃຫຍ່ເກີນ 20 MB";
  return null;
}

/** Decode, shrink and re-encode as JPEG (also strips EXIF/location data). */
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale);
  const h = Math.round(bmp.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, w, h);
  bmp.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.82),
  );
}

export async function saveBackground(userId: string, file: File): Promise<Blob> {
  const err = validateBackground(file);
  if (err) throw new Error(err);
  const blob = await compress(file);
  await tx("readwrite", (s) => s.put(blob, userId));
  return blob;
}

export async function loadBackground(userId: string): Promise<Blob | null> {
  try {
    return ((await tx("readonly", (s) => s.get(userId))) as Blob | undefined) ?? null;
  } catch {
    return null; // private mode / IndexedDB blocked
  }
}

export async function removeBackground(userId: string): Promise<void> {
  await tx("readwrite", (s) => s.delete(userId));
}

/* How much the picture is darkened (0-70%). Darker = cream cards stand out more. */
const DIM_KEY = (uid: string) => `mypay.bgDim:${uid}`;
export const DEFAULT_DIM = 25;
const MAX_DIM = 70;

export function loadDim(userId: string): number {
  const v = Number(localStorage.getItem(DIM_KEY(userId)));
  if (localStorage.getItem(DIM_KEY(userId)) === null || !Number.isFinite(v)) return DEFAULT_DIM;
  return Math.min(MAX_DIM, Math.max(0, v));
}

export function saveDim(userId: string, v: number) {
  localStorage.setItem(DIM_KEY(userId), String(Math.round(Math.min(MAX_DIM, Math.max(0, v)))));
}

/** Border style for cards when a background picture is set. */
export type EdgeMode = "soft" | "dark" | "theme";
export const EDGE_MODES: EdgeMode[] = ["soft", "dark", "theme"];
export const DEFAULT_EDGE: EdgeMode = "dark";
const EDGE_KEY = (uid: string) => `mypay.bgEdge:${uid}`;

export function loadEdge(userId: string): EdgeMode {
  const v = localStorage.getItem(EDGE_KEY(userId));
  // whitelist: never trust a stored value blindly (it ends up in a DOM attribute)
  return EDGE_MODES.includes(v as EdgeMode) ? (v as EdgeMode) : DEFAULT_EDGE;
}

export function saveEdge(userId: string, v: EdgeMode) {
  if (EDGE_MODES.includes(v)) localStorage.setItem(EDGE_KEY(userId), v);
}
