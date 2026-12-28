import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createPortfolioDiskSync } from '../scripts/portfolioDiskSync.js';

test('an unchanged save does not write or trigger another HMR event', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-sync-'));
  try {
    const target = path.join(directory, 'data.js');
    const sync = createPortfolioDiskSync(target);
    const data = { projects: [{ id: 'one', isPinned: true }] };
    assert.equal(sync.write(data), true);
    assert.equal(sync.shouldIgnoreHotUpdate(target), true);
    const before = fs.statSync(target).mtimeMs;
    assert.equal(sync.write(data), false);
    assert.equal(fs.statSync(target).mtimeMs, before);
    assert.equal(sync.shouldIgnoreHotUpdate(target), false);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test('manual source changes and unrelated file updates retain normal HMR', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-sync-'));
  try {
    const target = path.join(directory, 'data.js');
    const sync = createPortfolioDiskSync(target);
    sync.write({ projects: [] });
    assert.equal(sync.shouldIgnoreHotUpdate(path.join(directory, 'App.jsx')), false);
    fs.writeFileSync(target, 'export const DEFAULT_PORTFOLIO_DATA = {};\n');
    assert.equal(sync.shouldIgnoreHotUpdate(target), false);
    assert.equal(sync.write({ projects: ['new'] }), true);
    assert.equal(sync.shouldIgnoreHotUpdate(target), true);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});
