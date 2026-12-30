import { app } from 'electron';
import fs from 'fs';
import path from 'path';
import { HOME } from '../../../permissions/paths/index.ts';
import { declaredPermissions, type Permissions } from '../../../permissions/tags/index.ts';
import { TEST_ALLOW } from '../../../shared/data/index.ts';
import { describe, type Line } from '../../describe/index.ts';
import { PROTECTED, TRAMPOLINE_PLATFORM } from '../../platform/index.ts';
import { records } from '../../records/index.ts';
import { ask } from '../ask/index.ts';

export type Approved = { papp: string; permissions: Permissions };

// A file whose tags ask nothing opens at once: it reads, writes its own folder, and has no network. A tag that asks needs the user's yes to what the popup shows, and it asks again only when the popup would show other lines. On X11 every file asks first, once.
export async function approve(file: string): Promise<Approved | null> {
  const papp = fs.realpathSync.native(file);
  const permissions = declaredPermissions(papp, fs.readFileSync(papp, 'utf8'), PROTECTED);
  const lines = describe(permissions);

  // A file that asks nothing keeps no yes: if its tags come back, it asks again.
  if (!lines.length) {
    records.change(papp, { approval: undefined });
  }

  const record = records.get(papp);

  if (TRAMPOLINE_PLATFORM.isX11 && !record.x11Approval) {
    if (TEST_ALLOW) {
      console.log(`Apargon: opened on X11 for the test: ${path.basename(papp)}`);
    } else if (!(await ask(path.join(app.getAppPath(), 'src/trampoline/dialogs/approval/html/unsafe-desktop.html'), {}))) {
      return null;
    }

    records.change(papp, { x11Approval: true });
  }

  const sameId = record.id === permissions.id ? [] : records.all().filter(saved => saved.id === permissions.id).map(saved => saved.path);

  if (!lines.length && !sameId.length) {
    return { papp, permissions };
  }

  // The lines name the folders and programs as found now: a papp-write folder that became a link, or another program PATH finds, asks again.
  const linesNow = lines.map(line => JSON.stringify(line));
  const linesBefore = record.approval ? record.approval.lines.map(line => JSON.stringify(line)) : linesNow;
  const asksMore = linesNow.some(line => !linesBefore.includes(line));
  const asksLess = linesBefore.some(line => !linesNow.includes(line));

  if (!sameId.length && record.approval && !asksMore && !asksLess) {
    return { papp, permissions };
  }

  const changed =
    asksMore ? 'It asks for more than when you said yes. The new lines are marked.'
    : asksLess ? 'It asks for less than when you said yes.'
    : null;
  // New lines first under each heading: a list shows six rows and scrolls the rest.
  const headings = lines.map(line => line.heading);
  const request = {
    changed,
    sameId,
    lines: lines
      .map((line, i) => ({ ...line, isNew: !linesBefore.includes(linesNow[i]) }))
      .sort((a, b) => headings.indexOf(a.heading) - headings.indexOf(b.heading) || Number(b.isNew) - Number(a.isNew)),
  };

  if (!TEST_ALLOW && !(await showPermissions(papp, permissions, request))) {
    return null;
  } else if (lines.length) {
    records.change(papp, { approval: { lines } });
  }

  return { papp, permissions };
}

// The menu shows the running papp's permissions without asking again.
export function showPermissions(papp: string, permissions: Permissions, request?: { changed: string | null; sameId: string[]; lines: (Line & { isNew: boolean })[] }) {
  const downloadAddress = TRAMPOLINE_PLATFORM.downloadAddress(papp);
  const site = downloadAddress === null ? null : (URL.parse(downloadAddress)?.hostname ?? '');

  return ask(path.join(app.getAppPath(), 'src/trampoline/dialogs/approval/html/popup.html'), {
    name: path.basename(papp),
    folder: (path.dirname(papp) + path.sep).replace(HOME + path.sep, `~${path.sep}`),
    source: site === null ? 'Made on this computer' : `Downloaded from ${site === '' ? 'another computer' : site}`,
    downloaded: site !== null,
    readOnly: request === undefined,
    changed: request?.changed ?? null,
    sameId: (request?.sameId ?? []).map(other => ({ name: path.basename(other), detail: other.startsWith(HOME + path.sep) ? `~${other.slice(HOME.length)}` : other })),
    lines: request?.lines ?? describe(permissions),
    tags: permissions.tags,
  });
}
