import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Minimal JSON-file store for document metadata (one current record per student per document type).
// Swap for a real database (Postgres, MongoDB, …) when the app grows.
export async function createStore(file) {
  let records = [];
  try {
    records = JSON.parse(await readFile(file, 'utf8'));
    if (!Array.isArray(records)) throw new Error('expected a JSON array');
  } catch (err) {
    if (err.code !== 'ENOENT') throw new Error(`Could not read document store at ${file}: ${err.message}`);
  }

  // Writes are serialised so concurrent uploads can't interleave and corrupt the file.
  let queue = Promise.resolve();
  const persist = () => {
    const snapshot = JSON.stringify(records, null, 2);
    queue = queue.then(async () => {
      await mkdir(path.dirname(file), { recursive: true });
      const tmp = `${file}.tmp`;
      await writeFile(tmp, snapshot);
      try {
        await rename(tmp, file);
      } catch (err) {
        // Windows/OneDrive can briefly lock the target file; fall back to a direct write.
        if (err.code !== 'EPERM' && err.code !== 'EBUSY') throw err;
        await writeFile(file, snapshot);
      }
    });
    return queue;
  };

  return {
    list: () => records,
    get: (id) => records.find((r) => r.id === id) ?? null,
    find: (regNo, type) => records.find((r) => r.regNo === regNo && r.type === type) ?? null,
    async upsert(record) {
      const i = records.findIndex((r) => r.regNo === record.regNo && r.type === record.type);
      if (i >= 0) records[i] = record;
      else records.push(record);
      await persist();
      return record;
    },
    async update(id, patch) {
      const record = records.find((r) => r.id === id);
      if (!record) return null;
      Object.assign(record, patch);
      await persist();
      return record;
    },
  };
}
