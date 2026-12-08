import { app, BrowserWindow, nativeImage, session, type NativeImage } from 'electron';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { realPath } from '../../permissions/paths/index.ts';
import { PERMISSIONS_PLATFORM } from '../../permissions/platform/index.ts';
import { PAPP_PLATFORM } from '../platform/index.ts';

const MAX_FAVICON_BYTES = 1024 * 1024;
const IMAGE_TYPES: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
};

// Draws the .papp file's favicon as its icon whenever it changes; with no favicon, images/no-favicon.svg, so it does not show Apargon's own icon. Returns the icon as last drawn, which notifications show. marked: with Apargon's badge, unless papp-window says mark=no.
export function followFavicon(win: BrowserWindow, marked: boolean) {
  let faviconUrls: string[] = [];
  let drawn: NativeImage | null = null;

  const drawFavicons = async () => {
    const urls = faviconUrls;
    const read = await Promise.all(urls.map(url => readFavicon(win, url).catch(() => undefined)));
    const favicons = read.filter(favicon => favicon !== undefined);

    // The .papp file changed its favicon while a web one downloaded: the newer call draws.
    if (favicons.length === 0 || urls !== faviconUrls) {
      return;
    }

    drawn = await drawIcon(favicons, marked, marked);
    PAPP_PLATFORM.showIcon(win, drawn);
  };

  // Chromium sends a favicon's URL just after the load ends, so it can arrive while this draws: the favicon wins.
  const drawNoFavicon = async () => {
    if (faviconUrls.length > 0) {
      return;
    }

    const icon = await drawIcon([`data:image/svg+xml;base64,${fs.readFileSync(path.join(app.getAppPath(), 'src/papp/icon/images/no-favicon.svg')).toString('base64')}`], marked, false);

    if (faviconUrls.length > 0) {
      return;
    }

    drawn = icon;
    PAPP_PLATFORM.showIcon(win, drawn);
  };

  win.webContents.on('page-favicon-updated', (_event, urls) => {
    faviconUrls = urls;
    drawFavicons().catch(() => undefined);
  });
  win.webContents.on('did-start-loading', () => drawFavicons().catch(() => undefined));
  win.webContents.on('did-finish-load', () => drawNoFavicon().catch(() => undefined));

  return () => drawn;
}

// As a data: URL, which the sandboxed icon window can load.
async function readFavicon(win: BrowserWindow, url: string) {
  if (url.startsWith('data:image/')) {
    return url.length <= MAX_FAVICON_BYTES ? url : undefined;
  } else if (/^https?:/.test(url)) {
    // Through the .papp file's session, so its proxy: only a host in papp-net answers. An image of a favicon's size, or nothing.
    const response = await win.webContents.session.fetch(url);
    const type = response.headers.get('content-type') ?? '';

    if (!response.ok || !type.startsWith('image/')) {
      return undefined;
    }

    // Counted as it arrives: a server can send more than it says. Leaving the loop cancels the download.
    const chunks: Uint8Array[] = [];
    let size = 0;

    for await (const chunk of response.body ?? []) {
      size += chunk.byteLength;

      if (size > MAX_FAVICON_BYTES) {
        return undefined;
      }

      chunks.push(chunk);
    }

    return `data:${type};base64,${Buffer.concat(chunks).toString('base64')}`;
  } else if (!url.startsWith('file:')) {
    return undefined;
  }

  const file = realPath(fileURLToPath(url), PERMISSIONS_PLATFORM.pappRealPath);
  const type = IMAGE_TYPES[path.extname(file).toLowerCase()];

  return type !== undefined && fs.statSync(file).size <= MAX_FAVICON_BYTES ? `data:${type};base64,${fs.readFileSync(file).toString('base64')}` : undefined;
}

async function drawIcon(favicons: string[], marked: boolean, onTile: boolean) {
  const html = fs.readFileSync(path.join(app.getAppPath(), 'src/papp/icon/html/icon.html')).toString('base64');
  const badge = marked ? `data:image/svg+xml;base64,${fs.readFileSync(path.join(app.getAppPath(), 'src/papp/icon/images/badge.svg')).toString('base64')}` : null;
  // Not the .papp file's session, so not one of its windows.
  const win = new BrowserWindow({ show: false, webPreferences: { session: session.fromPartition('icon'), sandbox: true, contextIsolation: true } });

  try {
    await win.loadURL(`data:text/html;base64,${html}`);
    const png: string = await win.webContents.executeJavaScript(`paint(${JSON.stringify(favicons)}, ${JSON.stringify(badge)}, ${onTile})`);

    return nativeImage.createFromDataURL(png);
  } finally {
    win.destroy();
  }
}
