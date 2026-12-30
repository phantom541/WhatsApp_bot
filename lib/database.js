import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { dirname } from 'node:path';
import { config } from '../config.js';
import { assertValidDatabase } from './data-validation.js';

let queue = Promise.resolve();
let cachedDatabase;
let lastSavedJson;

function cloneDatabase(data) {
  return structuredClone(data);
}

export async function readDatabase() {
  if (cachedDatabase) return cloneDatabase(cachedDatabase);

  try {
    const raw = await readFile(config.databasePath, 'utf8');
    cachedDatabase = assertValidDatabase(JSON.parse(raw));
    lastSavedJson = JSON.stringify(cachedDatabase);
    return cloneDatabase(cachedDatabase);
  } catch (error) {
    if (error.code === 'ENOENT') {
      cachedDatabase = { players: {} };
      lastSavedJson = JSON.stringify(cachedDatabase);
      return cloneDatabase(cachedDatabase);
    }
    throw error;
  }
}

export function updateDatabase(mutator) {
  const task = queue.then(async () => {
    const data = await readDatabase();
    const result = await mutator(data);
    assertValidDatabase(data);
    const serialized = JSON.stringify(data);

    // Avoid disk writes when maintenance or a read-like mutator made no changes.
    if (serialized !== lastSavedJson) {
      await mkdir(dirname(config.databasePath), { recursive: true });
      const temp = `${config.databasePath}.tmp`;
      await writeFile(temp, serialized);
      await rename(temp, config.databasePath);
      lastSavedJson = serialized;
      cachedDatabase = cloneDatabase(data);
    }

    return result;
  });
  queue = task.catch(() => {});
  return task;
}
