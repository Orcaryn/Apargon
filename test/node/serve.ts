import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { fileServer } from '../../src/papp/session/serve/index.ts';
import { declaredPermissions } from '../../src/permissions/tags/index.ts';

const dir = fs.realpathSync.native(fs.mkdtempSync(path.join(os.tmpdir(), 'apargon-serve-')));
const withSite = (site: string, title: string) =>
  `<!doctype html><meta name="papp-id" content="4f2c9a1e-7b3d-4c58-9e21-0a6d8f3b5c77"><meta name="papp-net" content="${site}"><title>${title}</title>`;
const papp = path.join(dir, 'papp.papp');
const clip = path.join(dir, 'clip.mp4');
fs.writeFileSync(papp, withSite('example.com', 'opened'));
fs.writeFileSync(clip, Buffer.from(Array.from({ length: 100 }, (_, i) => i)));
test.after(() => fs.rmSync(dir, { recursive: true }));

const dependencies = new Set<string>();
let restarts = 0;
const serve = fileServer(
  papp,
  declaredPermissions(papp, withSite('example.com', 'opened'), []).tags,
  file => {
    dependencies.add(file);
  },
  async () => new Response('from Chromium'),
  () => {
    restarts++;
  }
);
const get = (file: string, range?: string) => serve(new Request(pathToFileURL(file), { headers: range ? { range } : {} }));

test('the .papp file is served as HTML', async () => {
  const response = await get(papp);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(await response.text(), withSite('example.com', 'opened'));
});

test('a .papp file reloads after an edit until its tags change, then restarts when asked', async () => {
  const status = async (html: string) => {
    fs.writeFileSync(papp, html);

    return (await get(papp)).status;
  };

  assert.equal(await status(withSite('example.com', 'edited')), 200);
  assert.equal(await status(withSite('example.org', 'edited')), 409);
  assert.equal(await status(withSite('example.com', 'edited').replace('<title>', '<meta name="papp-window" size="900x600"><title>')), 409);
  assert.equal(restarts, 0);
  assert.equal((await serve(new Request(`${pathToFileURL(papp)}?restart`))).status, 204);
  assert.equal(restarts, 1);
});

test('any local file is served: every .papp file reads the local disks', async () => {
  fs.writeFileSync(path.join(dir, 'any.txt'), 'yes');
  assert.equal(await (await get(path.join(dir, 'any.txt'))).text(), 'from Chromium');
});

test('a range is streamed as 206', async () => {
  const response = await get(clip, 'bytes=10-19');
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), 'bytes 10-19/100');
  assert.deepEqual(
    [...new Uint8Array(await response.arrayBuffer())],
    Array.from({ length: 10 }, (_, i) => i + 10)
  );
  assert.equal((await get(clip, 'bytes=90-')).headers.get('content-range'), 'bytes 90-99/100');
});

test('no range, or one media never asks for, goes to Chromium', async () => {
  for (const range of [undefined, 'bytes=100-', 'bytes=5-3', 'bytes=-10', 'bytes=0-1,5-6']) {
    assert.equal(await (await get(clip, range)).text(), 'from Chromium', range);
  }
});

test('a missing file is a 404, not a failed load', async () => {
  assert.equal((await get(path.join(dir, 'missing.txt'))).status, 404);
  assert.equal((await get(path.join(dir, 'missing', 'below.txt'))).status, 404);
  assert.ok(dependencies.has(path.join(dir, 'missing.txt')));
  assert.ok(dependencies.has(path.join(dir, 'missing', 'below.txt')));
});
