import fs from 'fs';
import path from 'path';
import type { PermissionsPlatform } from '../index.ts';

export const windows: PermissionsPlatform = {
  // Not tested yet on Windows, so refused: the release rules.
  programEnv: 'SYSTEMROOT WINDIR SYSTEMDRIVE USERPROFILE HOMEDRIVE HOMEPATH USERNAME APPDATA LOCALAPPDATA TEMP TMP PROGRAMDATA PROGRAMFILES PATHEXT COMSPEC PROCESSOR_ARCHITECTURE NUMBER_OF_PROCESSORS'.split(' '),
  pappEnv: [],
  refusedTags: { socket: 'On Windows, Apargon can\'t give a .papp file papp-socket yet. Remove the tag to open it there.' },
  refusedUses: {},
  useLines: { cloud: 'Read your OneDrive files' },
  allSocketsLine: null,
  dock: 'taskbar',
  programFolders: [],
  // In Windows' own order. Node runs a batch file only through cmd.exe, which would read its arguments as commands.
  programExtensions: ['.com', '.exe'],
  // Windows looks up the server of a network path itself, outside the sandbox. A colon after the drive names a stream of a file, and Windows drops a name's trailing dots and spaces: either reaches a file under a name the checks do not see.
  refusePath: file => (/^[\\/]{2}/.test(file) || file.includes(':', 2) || /[. ]([\\/]|$)/.test(file) ? `Apargon: Windows reads ${file} as a network path or as another file's name, so Apargon never opens it.` : null),
  // Node's own walk, one link at a time. The OS lookup asks Windows for the drive's name, and in the sandbox Windows refused that for a drive other than C:. The walk keeps short names and case as written: in the .papp file's process the sandbox enforces the limits, whatever names its checks compare. The trampoline's checks decide alone, so it keeps the OS lookup.
  pappRealPath: fs.realpathSync,
  cloudFolders: home =>
    fs
      .readdirSync(home, { withFileTypes: true })
      .filter(entry => !entry.isSymbolicLink() && /^onedrive/i.test(entry.name))
      .map(entry => path.join(home, entry.name)),
  sameKey: { CommandOrControl: 'Control' },
  typingModifiers: ['AltGr', 'Shift'],
  keyNames: { Control: 'Ctrl', Super: 'Win' },
  keyJoin: '+',
};
