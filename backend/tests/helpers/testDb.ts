import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

/**
 * Creates a unique temporary file path for a real file-backed SQLite database
 * so integration tests exercise persistent storage without sharing state.
 */
export function createTempDbPath(prefix = 'kata-test'): {
  dbPath: string;
  cleanup: () => void;
} {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), `${prefix}-`));
  const dbPath = path.join(tempDir, 'test.sqlite');

  const cleanup = () => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  };

  return { dbPath, cleanup };
}
