import { app } from 'electron';
import { createHash } from 'crypto';
import path from 'path';
import { HOME } from '../../permissions/paths/index.ts';

export const APP_ROOT = app.isPackaged ? process.resourcesPath : app.getAppPath();
// A run from the source, under pnpm test: every popup says yes, and every pick gets the folder or file the test names. The installed app never does.
export const TEST_ALLOW = !app.isPackaged && process.env.APARGON_TEST_ALLOW === '1';
// Each .papp file's own folder is in here, the one place it writes without a tag. From the real home folder: through a link, the checks and the sandbox would guard the link's path, not the folder.
export const OWN_FOLDERS = path.join(HOME, '.apargon');
// Apargon's own data: the approvals, the window places, the settings and the secrets. No .papp file may write here. Its name is no UUID, so no own folder takes it.
export const DATA = path.join(OWN_FOLDERS, '.data');
export const PAPP_RECORDS = path.join(DATA, 'papps');
export const SECRETS_DATA = path.join(DATA, 'secrets');

// Named after the path: the same app after an edit, another for a copy.
export function pappAppId(papp: string) {
  return `apargon-papp-${createHash('sha256').update(papp).digest('hex').slice(0, 16)}`;
}
