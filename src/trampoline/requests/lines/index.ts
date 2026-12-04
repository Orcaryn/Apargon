import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { OWN_FOLDERS } from '../../../shared/data/index.ts';
import type { PappProcess } from '../../platform/index.ts';

const LOG_BYTES = 1_000_000;

// onRequest: handles a line the process sent as a request. False when the line is no request, but the process's own output.
export function readLines(papp: string, pappId: string, child: PappProcess, onRequest: (line: Record<string, unknown>) => boolean) {
  // By papp-id, so an agent finds it in a later session. In Apargon's own folders, where no .papp file may write: none can swap the log for a link.
  const folder = path.join(OWN_FOLDERS, 'log');
  fs.mkdirSync(folder, { recursive: true });
  const file = path.join(folder, `${pappId}.log`);
  const fd = fs.openSync(file, 'a');
  child.on('close', () => fs.closeSync(fd));

  const writeLog = (line: string) => {
    if (fs.fstatSync(fd).size >= LOG_BYTES) {
      // By name: on Windows, a file opened to append may not be cut.
      fs.writeFileSync(file, '');
    }

    fs.writeSync(fd, `${line}\n`);
  };

  writeLog(`Apargon: opened ${new Date().toISOString()}`);
  // Its requests, and its output as plain text: given the terminal itself, it could type commands into the shell that started Apargon.
  new Set([child.requests, child.output, child.errors]).forEach(stream => {
    readline.createInterface({ input: stream }).on('line', line => {
      let handled = false;

      if (stream === child.requests && line.startsWith('{')) {
        try {
          handled = onRequest(parseLine(line));
        } catch (err) {
          handled = true;
          console.error(`Apargon: ${path.basename(papp)} sent a bad request: ${(err as Error).message}`);
        }
      }

      if (!handled && line.trim()) {
        const clean = line.replace(/[\p{Cc}\p{Cf}]/gu, '');
        (stream === child.errors ? console.error : console.log)(clean);
        writeLog(clean);
      }
    });
  });
}

// A line starting with { parses to an object, or to none: output, as a line with no event or call is.
function parseLine(line: string): Record<string, unknown> {
  try {
    return JSON.parse(line);
  } catch {
    return {};
  }
}
