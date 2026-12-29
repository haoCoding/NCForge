import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { codeFixture } from '../code-workbench-fixture.mjs';

test('code fixture returns a valid empty SVN commit list for retained file trees', () => {
  // A null list makes the query selector throw on every retry and can starve lazy settings rendering.
  const commits = runInNewContext(codeFixture + '\ncodeMock("svn_file_commits", {})', { window: {} });
  assert.ok(Array.isArray(commits));
  assert.equal(commits.length, 0);
  assert.equal(commits.map(file => file.path).length, 0);
});

test('material fixture returns a valid SVN commit list for inherited acceptance fixtures', () => {
  const source = readFileSync(new URL('../material-workbench-acceptance.mjs', import.meta.url), 'utf8');
  const memory = source.match(/\.replace\('mockIPC\(\(cmd,args\)=>\{', `([\s\S]*?)`\)/)?.[1];
  assert.ok(memory);
  const context = { localStorage: { setItem() {} } };
  const commits = runInNewContext(memory + '\n})', {
    ...context, mockIPC: handler => handler('svn_file_commits', {}),
  });
  assert.ok(Array.isArray(commits));
  assert.equal(commits.length, 0);
});
