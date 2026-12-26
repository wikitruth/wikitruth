'use strict';

import type { Router } from 'express';

import type { WikitruthRequest, WikitruthResponse } from '../../types/http';
import {
  bodyOf,
  type AdminDbBackupActionBodyContract,
} from '../../types/controllerContracts';

import appModForDb from '../../app';
import config from '../../config/config';
import * as flowUtils from '../../utils/flowUtils';
import {
  logEntryEvent,
} from '../../services/entryEventsService';
import { registerAdminAuditRoutes } from './adminAuditRoutes';
import {
  type BackupDatabaseConnection,
} from '../../services/databaseBackupService';
import {
  type BackupSnapshotManifest,
  compareSnapshotToCurrent,
  createBackupSnapshot,
  listBackupSnapshots,
  loadSnapshotManifest,
  signRestorePreview,
  snapshotRoots,
  testSnapshotRestore,
  verifyBackupSnapshot,
  verifyRestorePreview,
} from '../../services/backupSnapshotService';
import { compatibleSnapshot, restoreCollections, type RestoreSummary } from '../../services/databaseRestoreService';
import fs from 'fs';
import path from 'path';

type EnsureAdmin = (req: WikitruthRequest, res: WikitruthResponse) => boolean;

type GenericModel = {
  find?: (query?: Record<string, unknown>) => {
    sort(sort: Record<string, 1 | -1>): unknown;
    select?(projection: string): unknown;
    limit(limit: number): unknown;
    lean(): Promise<Array<Record<string, unknown>>>;
  };
  deleteMany?: (query: Record<string, unknown>) => Promise<unknown>;
  create?: (payload: Record<string, unknown>) => Promise<unknown>;
};

type DbContract = Record<string, GenericModel> & {
  User: {
    find: (query?: Record<string, unknown>) => {
      sort(sort: Record<string, 1 | -1>): {
        select(projection: string): {
          lean(): Promise<Array<{ _id?: unknown; username?: unknown }>>;
        };
      };
    };
  };
};

const databaseConnection = (appModForDb as unknown as {
  db: BackupDatabaseConnection & { models: DbContract };
}).db;
const db = databaseConnection.models;

export type { RestoreSummary } from '../../services/databaseRestoreService';

export interface BackupAvailability {
  ready: boolean;
  requiredCollections: string[];
  missingCollections: string[];
}

function ensureDir(dirPath: string): void {
  if (fs.existsSync(dirPath)) {
    return;
  }
  fs.mkdirSync(dirPath, { recursive: true });
}

function toRestoreBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (!normalized) {
      return fallback;
    }
    if (['1', 'true', 'yes', 'on'].includes(normalized)) {
      return true;
    }
    if (['0', 'false', 'no', 'off'].includes(normalized)) {
      return false;
    }
  }
  return fallback;
}

function collectionHasJsonFiles(collectionDir: string): boolean {
  try {
    if (!fs.existsSync(collectionDir)) {
      return false;
    }
    return fs.readdirSync(collectionDir).some((name: string) => name.endsWith('.json'));
  } catch (_error) {
    return false;
  }
}

export function getBootstrapBackupAvailability(): BackupAvailability {
  const requiredCollections = ['admins', 'users', 'topics'];
  const publicRoot = path.join(flowUtils.getBackupDir(), String(config.mongodb?.dbname || '').trim());
  const missingCollections = requiredCollections.filter(
    (collectionName) => !collectionHasJsonFiles(path.join(publicRoot, collectionName))
  );

  return {
    ready: missingCollections.length === 0,
    requiredCollections,
    missingCollections,
  };
}

function compatible(manifest: BackupSnapshotManifest): boolean {
  return compatibleSnapshot(manifest, String(config.mongodb?.dbname || '').trim(), config.mongodb?.collections);
}

export async function restoreDatabaseBackup(options: {
  restorePublicData: boolean;
  restorePrivateData: boolean;
  publicRoot?: string;
  privateUsersRoot?: string;
  manifest?: BackupSnapshotManifest;
}): Promise<RestoreSummary> {
  return restoreCollections({
    ...options,
    publicRoot: options.publicRoot || flowUtils.getBackupDir(),
    privateUsersRoot: options.privateUsersRoot || path.join(flowUtils.getBackupDir(true), 'users'),
    collections: config.mongodb?.collections,
    databaseName: String(config.mongodb?.dbname || '').trim(),
    models: db,
    currentUsers: () => db.User.find({}).sort({ username: 1 }).select('_id username').lean(),
  });
}

export function registerAdminBackupRoutes(router: Router, ensureAdmin: EnsureAdmin): void {
  router.get('/db-backup', async function (req: WikitruthRequest, res: WikitruthResponse) {
    if (!ensureAdmin(req, res)) {
      return;
    }

    const backupDir = flowUtils.getBackupDir();
    const hasGitBackup = Boolean(config.mongodb?.gitBackup);
    const snapshots = listBackupSnapshots(backupDir);

    res.json({
      success: true,
      backup: {
        hasGitBackup: hasGitBackup,
        snapshotCount: snapshots.length,
        latestSnapshot: snapshots[0] || null,
        snapshots,
      },
    });
  });

  router.post('/db-backup/snapshots/:id/verify', async function (req: WikitruthRequest, res: WikitruthResponse) {
    if (!ensureAdmin(req, res)) return;
    try {
      const verification = verifyBackupSnapshot(flowUtils.getBackupDir(), String(req.params.id || ''));
      res.status(verification.valid ? 200 : 409).json({ success: verification.valid, verification });
    } catch (error) {
      res.status(400).json({ success: false, message: error instanceof Error ? error.message : 'Snapshot verification failed' });
    }
  });

  router.post('/db-backup/snapshots/:id/test', async function (req: WikitruthRequest, res: WikitruthResponse) {
    if (!ensureAdmin(req, res)) return;
    try {
      const test = await testSnapshotRestore({
        connection: databaseConnection,
        backupRoot: flowUtils.getBackupDir(),
        snapshotId: String(req.params.id || ''),
      });
      res.status(test.valid ? 200 : 409).json({ success: test.valid, test });
    } catch (error) {
      res.status(400).json({ success: false, message: error instanceof Error ? error.message : 'Restore test failed' });
    }
  });

  router.post('/db-backup/snapshots/:id/preview', async function (req: WikitruthRequest, res: WikitruthResponse) {
    if (!ensureAdmin(req, res)) return;
    try {
      const snapshotId = String(req.params.id || '');
      const backupRoot = flowUtils.getBackupDir();
      const manifest = loadSnapshotManifest(backupRoot, snapshotId);
      if (!compatible(manifest)) {
        res.status(409).json({ success: false, message: 'Snapshot database or collection scopes differ. Use a compatible snapshot or an isolated migration.' });
        return;
      }
      const verification = verifyBackupSnapshot(backupRoot, snapshotId);
      if (!verification.valid) {
        res.status(409).json({ success: false, message: 'Snapshot integrity verification failed.', verification });
        return;
      }
      const restorePublicData = toRestoreBoolean(req.body?.restorePublicData, true);
      const restorePrivateData = toRestoreBoolean(req.body?.restorePrivateData, true);
      if (!restorePublicData && !restorePrivateData) {
        res.status(400).json({ success: false, message: 'At least one restore scope must be selected.' });
        return;
      }
      const [comparison, test] = await Promise.all([
        compareSnapshotToCurrent(databaseConnection, manifest),
        testSnapshotRestore({ connection: databaseConnection, backupRoot, snapshotId }),
      ]);
      if (!test.valid) {
        res.status(409).json({ success: false, message: 'Snapshot did not pass isolated restore testing.', verification, test });
        return;
      }
      const secret = String((req.app as unknown as { config?: { cryptoKey?: string } }).config?.cryptoKey || '');
      const expiresAt = Date.now() + 10 * 60 * 1000;
      const token = signRestorePreview(secret, {
        snapshotId, checksum: manifest.checksum, restorePublicData, restorePrivateData,
        actorUserId: String(req.user?._id || req.user?.id || ''), expiresAt,
      });
      res.json({
        success: true,
        preview: {
          snapshot: manifest,
          verification,
          isolatedRestoreTest: test,
          comparison: comparison.filter((row) => row.scope === 'public' ? restorePublicData : restorePrivateData),
          confirmationPhrase: `RESTORE ${snapshotId}`,
          automaticPreRestoreSnapshot: true,
          expiresAt: new Date(expiresAt).toISOString(),
          token,
        },
      });
    } catch (error) {
      res.status(400).json({ success: false, message: error instanceof Error ? error.message : 'Restore preview failed' });
    }
  });

  router.post('/db-backup', async function (req: WikitruthRequest, res: WikitruthResponse) {
    if (!ensureAdmin(req, res)) {
      return;
    }

    const body = bodyOf<AdminDbBackupActionBodyContract>(req);
    const action = String(body.action || body.buttonAction || 'backup');
    const backupDir = flowUtils.getBackupDir();
    ensureDir(backupDir);

    const collections = config.mongodb?.collections || {};
    const userId = String(req.user?._id || req.user?.id || '');
    const username = String(req.user?.username || '');

    if (action === 'backup') {
      const users = await db.User.find({}).sort({ username: 1 }).select('_id username').lean();
      const snapshot = await createBackupSnapshot({
        connection: databaseConnection,
        backupRoot: backupDir,
        databaseName: String(config.mongodb?.dbname || '').trim(),
        publicCollections: (collections.backupList || []) as string[],
        privateCollections: (collections.privateBackupList || []) as string[],
        users,
        createdByUserId: userId,
        offsiteConfigured: Boolean(config.mongodb?.gitBackup),
      });

      await logEntryEvent({
        scope: 'privileged',
        eventType: 'admin.backup.completed',
        objectType: 1,
        objectName: 'topic',
        objectId: String(req.user?._id || req.user?.id || req.user?.username || 'admin'),
        actorUserId: userId,
        actorUsername: username,
        message: 'Completed database backup',
        payload: {
          snapshotId: snapshot.id,
          checksum: snapshot.checksum,
          summary: snapshot.summary,
        },
      });

      res.json({
        success: true,
        message: 'Backup completed',
        backup: snapshot,
      });
      return;
    }

    if (action === 'restore') {
      const snapshotId = String(req.body?.snapshotId || '').trim();
      const confirmText = String(body.confirmText || body.confirm || '').trim();
      const preview = verifyRestorePreview(
        String((req.app as unknown as { config?: { cryptoKey?: string } }).config?.cryptoKey || ''),
        String(req.body?.previewToken || ''),
      );
      if (!preview || preview.snapshotId !== snapshotId || preview.actorUserId !== userId) {
        res.status(400).json({
          success: false,
          message: 'Restore preview is missing, invalid, or expired. Preview the snapshot again.',
        });
        return;
      }
      if (confirmText !== `RESTORE ${snapshotId}`) {
        res.status(400).json({ success: false, message: `Restore confirmation failed. Type RESTORE ${snapshotId} to continue.` });
        return;
      }

      const restorePublicData = Boolean(preview.restorePublicData);
      const restorePrivateData = Boolean(preview.restorePrivateData);
      if (!restorePublicData && !restorePrivateData) {
        res.status(400).json({
          success: false,
          message: 'At least one restore scope must be selected.',
        });
        return;
      }

      const manifest = loadSnapshotManifest(backupDir, snapshotId);
      if (!compatible(manifest)) {
        res.status(409).json({ success: false, message: 'Snapshot database or collection scopes differ. Use a compatible snapshot or an isolated migration.' });
        return;
      }
      const verification = verifyBackupSnapshot(backupDir, snapshotId);
      if (!verification.valid || preview.checksum !== manifest.checksum) {
        res.status(409).json({ success: false, message: 'Snapshot integrity changed after preview. Restore cancelled.', verification });
        return;
      }
      const isolatedTest = await testSnapshotRestore({ connection: databaseConnection, backupRoot: backupDir, snapshotId });
      if (!isolatedTest.valid) {
        res.status(409).json({ success: false, message: 'Isolated restore testing did not pass. Restore cancelled.', isolatedTest });
        return;
      }
      const users = await db.User.find({}).sort({ username: 1 }).select('_id username').lean();
      const preRestoreSnapshot = await createBackupSnapshot({
        connection: databaseConnection, backupRoot: backupDir,
        databaseName: String(config.mongodb?.dbname || '').trim(),
        publicCollections: (collections.backupList || []) as string[],
        privateCollections: (collections.privateBackupList || []) as string[],
        users, createdByUserId: userId, kind: 'pre_restore', offsiteConfigured: Boolean(config.mongodb?.gitBackup),
      });
      const roots = snapshotRoots(backupDir, snapshotId);
      const summary = await restoreDatabaseBackup({
        restorePublicData,
        restorePrivateData,
        manifest,
        publicRoot: roots.publicRoot,
        privateUsersRoot: roots.privateUsersRoot,
      });
      const postRestoreComparison = (await compareSnapshotToCurrent(databaseConnection, manifest))
        .filter((row) => row.scope === 'public' ? restorePublicData : restorePrivateData);
      const verified = postRestoreComparison.every((row) => row.change === 0);

      await logEntryEvent({
        scope: 'privileged',
        eventType: 'admin.backup.restore',
        objectType: 1,
        objectName: 'topic',
        objectId: String(req.user?._id || req.user?.id || req.user?.username || 'admin'),
        actorUserId: userId,
        actorUsername: username,
        message: verified ? 'Executed backup restore' : 'Restore count verification failed',
        payload: {
          restorePublicData,
          restorePrivateData,
          snapshotId,
          preRestoreSnapshotId: preRestoreSnapshot.id,
          summary,
          postRestoreComparison,
        },
      });

      res.status(verified ? 200 : 409).json({
        success: verified,
        message: verified ? 'Restore completed' : `Restore counts differ. Inspect rollback snapshot ${preRestoreSnapshot.id} before retrying.`,
        restore: {
          restorePublicData,
          restorePrivateData,
          snapshotId,
          preRestoreSnapshotId: preRestoreSnapshot.id,
          completedAt: new Date().toISOString(),
          summary,
          postRestoreComparison,
        },
      });
      return;
    }

    res.status(400).json({
      success: false,
      message: `Unsupported backup action: ${action}`,
    });
  });

  registerAdminAuditRoutes(router, ensureAdmin);
}
