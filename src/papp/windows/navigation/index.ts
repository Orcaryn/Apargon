import { pathToFileURL } from 'url';
import type { Permissions } from '../../../permissions/tags/index.ts';
import { tellTrampoline } from '../../channel/index.ts';

// isPapp: whether a link leads to the .papp file itself. stayOnPapp: refuses a navigation that leaves it.
export function navigation(papp: string, permissions: Permissions) {
  const pappPath = decodeURIComponent(pathToFileURL(papp).pathname);

  const isPapp = (href: string) => {
    const url = new URL(href);

    try {
      return url.protocol === 'file:' && !url.host && decodeURIComponent(url.pathname) === pappPath;
    } catch {
      // A bad escape such as %zz names no file. Throwing instead would skip stayOnPapp's preventDefault.
      return false;
    }
  };

  // The window shows only the .papp file: no other page. A link the user follows opens in the browser, if its site is in papp-net.
  // A frame may hold a local file, what the .papp file made itself, a site in papp-net, or a page of Chromium's own, such as its PDF viewer: a .papp file can't add an extension. The proxy, not this, keeps a frame's page from every other site.
  const stayOnPapp = (event: Electron.Event<{ url: string; isMainFrame: boolean }>) => {
    if (event.isMainFrame) {
      if (!isPapp(event.url)) {
        event.preventDefault();
        tellTrampoline('openLink', event.url);
      }

      return;
    }

    const { protocol, hostname, port } = new URL(event.url);
    const local = ['file:', 'about:', 'data:', 'blob:', 'chrome-extension:'].includes(protocol);
    const allowedSite = ['http:', 'https:'].includes(protocol) && (permissions.system || permissions.net.includes(`${hostname}:${port || (protocol === 'https:' ? 443 : 80)}`));

    if (!local && !allowedSite) {
      event.preventDefault();
    }
  };

  return { isPapp, stayOnPapp };
}
