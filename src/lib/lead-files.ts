/**
 * Files picked in a "File / photo" field. The lead keeps "<key>|<file name>"; the file itself stays in this browser
 * (IndexedDB) in the demo. The real app uploads it to the client's own folder on S3.
 * A picked file is only written when the lead is saved, so Cancel leaves nothing behind.
 */
const DB = "lp_lead_files_v1";
const MAX_MB = 10;
/** what can be attached. Photos and PDFs open in a new tab, the others download. Web pages (HTML, SVG) are not allowed: they could run code here */
const KINDS: Record<string, string> = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
export const FILE_ACCEPT = Object.keys(KINDS).map((x) => `.${x}`).join(",");
const extOf = (name: string) => name.split(".").pop()?.toLowerCase() ?? "";
const keyOf = (value: string) => value.slice(0, value.indexOf("|"));

/** files picked since the page was opened */
const picked = new Map<string, File>();

/** Take a file from the input: the text to keep on the lead, or what is wrong with the file. */
export function takeFile(file: File): { value: string } | { error: string } {
  if (!KINDS[extOf(file.name)]) return { error: "Use a photo, PDF, Word or Excel file" };
  if (file.size > MAX_MB * 1024 * 1024) return { error: `This file is over ${MAX_MB} MB` };
  const key = `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  picked.set(key, file);
  return { value: `${key}|${file.name.replace(/[|\n]/g, " ")}` };
}

function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, fail) => {
    const open = indexedDB.open(DB, 1);
    open.onupgradeneeded = () => open.result.createObjectStore("files");
    open.onerror = () => fail(open.error);
    open.onsuccess = () => {
      const tx = open.result.transaction("files", mode);
      const req = run(tx.objectStore("files"));
      tx.oncomplete = () => { open.result.close(); ok(req.result); };
      tx.onerror = () => { open.result.close(); fail(tx.error); };
    };
  });
}

/** The lead is being saved: keep its new files, drop the ones that were replaced or removed. */
export function keepFiles(now: string[], before: string[] = []) {
  now.map(keyOf).filter((k) => picked.has(k)).forEach((k) => store("readwrite", (s) => s.put(picked.get(k)!, k)).catch(() => {}));
  before.map(keyOf).filter((k) => k && !now.some((v) => keyOf(v) === k)).forEach((k) => store("readwrite", (s) => s.delete(k)).catch(() => {}));
}

/** Open a photo or PDF in a new tab; Word and Excel files download. false = the file is not in this browser. */
export async function openFile(value: string): Promise<boolean> {
  const key = keyOf(value), name = value.slice(value.indexOf("|") + 1);
  const file: Blob | undefined = picked.get(key) ?? (await store<Blob | undefined>("readonly", (s) => s.get(key)).catch(() => undefined));
  const kind = KINDS[extOf(name)];
  if (!file || !kind) return false;
  // the kind comes from our own list, never from the file, so nothing opens as a web page
  const url = URL.createObjectURL(new Blob([file], { type: kind }));
  const a = document.createElement("a");
  a.href = url;
  if (/^(image\/|application\/pdf)/.test(kind)) { a.target = "_blank"; a.rel = "noopener"; } else a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
