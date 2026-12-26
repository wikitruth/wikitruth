import fs from 'fs';
import path from 'path';
import { safePathSegment, type BackupUser } from './databaseBackupService';
import type { BackupSnapshotManifest } from './backupSnapshotService';

type Document = Record<string, unknown>;
type Collections = { backupList: string[]; privateBackupList: string[]; modelMapping: Record<string, string> };
type RestoreModel = {
  deleteMany?: (query: Document) => Promise<unknown>;
  create?: (payload: Document) => Promise<unknown>;
};
type Counts = Record<string, { restored: number; skipped: boolean }>;
export interface RestoreSummary { public: Counts; private: Counts }

export function compatibleSnapshot(manifest: BackupSnapshotManifest, database: string, collections: Collections): boolean {
  const matches = (configured: string[], saved: string[]) =>
    configured.length === saved.length && configured.every((name) => saved.includes(name));
  return manifest.databaseName === database && matches(collections.backupList, manifest.publicCollections) &&
    matches(collections.privateBackupList, manifest.privateCollections);
}

export async function restoreCollections(options: {
  models: Record<string, RestoreModel>;
  collections: Collections;
  databaseName: string;
  restorePublicData: boolean;
  restorePrivateData: boolean;
  publicRoot: string;
  privateUsersRoot: string;
  manifest?: BackupSnapshotManifest;
  currentUsers: () => Promise<BackupUser[]>;
}): Promise<RestoreSummary> {
  const { collections, models, manifest } = options;
  const database = safePathSegment(options.databaseName);
  const summary: RestoreSummary = { public: {}, private: {} };
  const writes: Array<() => Promise<void>> = [];
  const prepare = async (root: string, name: string, filter: Document, username?: string) => {
    const scope = username ? 'private' : 'public';
    const key = username ? `${username}:${name}` : name;
    const directory = path.join(root, database, safePathSegment(name));
    const model = models[collections.modelMapping[name] || ''];
    const files = fs.existsSync(directory) ? fs.readdirSync(directory).filter((file) => file.endsWith('.json')).sort() : [];
    if (manifest && (!fs.existsSync(directory) || manifest.summary[scope][key] !== files.length)) {
      throw new Error(`Missing or inconsistent backup data for ${key}.`);
    }
    if (!manifest && !files.length) {
      summary[scope][key] = { restored: 0, skipped: true };
      return [];
    }
    if (!model?.deleteMany || !model.create) throw new Error(`No restore model for ${name}.`);
    const documents: Document[] = [];
    for (const file of files) {
      const doc = JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8')) as Document;
      if (!doc?._id || ('private' in filter && doc.private !== filter.private) ||
        (username && String(doc.createUserId) !== String(filter.createUserId))) {
        throw new Error(`Document outside the selected restore scope: ${key}.`);
      }
      if (typeof model === 'function') {
        const Model = model as new (payload: Document) => { validate(): Promise<void> };
        await new Model(doc).validate();
      }
      documents.push(doc);
    }
    // No writes until all selected scopes have been read and validated.
    writes.push(async () => {
      await model.deleteMany!(filter);
      for (const doc of documents) await model.create!(doc);
      summary[scope][key] = { restored: documents.length, skipped: false };
    });
    return documents;
  };

  let restoredUsers: BackupUser[] | undefined;
  if (options.restorePublicData) {
    const partitioned = new Set(collections.privateBackupList);
    for (const name of new Set([...collections.backupList, ...partitioned])) {
      const docs = await prepare(options.publicRoot, name, partitioned.has(name) ? { private: false } : {});
      if (name === 'users') restoredUsers = docs;
    }
  }
  if (options.restorePrivateData) {
    const users = restoredUsers ?? await options.currentUsers();
    for (const user of users) {
      const username = String(user.username || '').trim();
      if (!username || !user._id) throw new Error('Cannot determine private restore owner.');
      const root = path.join(options.privateUsersRoot, safePathSegment(username));
      for (const name of collections.privateBackupList) {
        await prepare(root, name, { private: true, createUserId: user._id }, username);
      }
    }
    if (manifest && Object.keys(manifest.summary.private).length !== users.length * collections.privateBackupList.length) {
      throw new Error('Private restore owners do not match this snapshot.');
    }
  }
  for (const write of writes) await write();
  return summary;
}
