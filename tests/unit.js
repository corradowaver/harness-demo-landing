import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import {messages} from '../src/main.js';
test('CTA response',()=>assert.equal(messages.cta,'Заявка принята'));

test('only verified deployments share the Pages queue', () => {
  const workflow = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  const [beforeDeploy, deploy] = workflow.split(/^  deploy: *\r?$/m);
  assert.doesNotMatch(beforeDeploy, /^ *concurrency:/m);
  assert.match(beforeDeploy, /test "\$GITHUB_REF" = "refs\/heads\/\$DEFAULT_BRANCH"/);
  assert.match(deploy, /^    needs: build\r?$/m);
  assert.match(deploy, /^    concurrency:\r?\n      group: pages\r?\n      cancel-in-progress: false\r?$/m);
});

test('late build B cannot evict pending C while A deploys', () => {
  const workflow = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  const [build, deploy] = workflow.replaceAll('\r', '').split('\n  deploy:\n');
  assert.match(build, /^    outputs:\n      head: \$\{\{ steps\.head\.outputs\.sha \}\}$/m);
  const afterUpload = build.split('          path: dist\n')[1];
  assert.ok(afterUpload.startsWith('      - id: head\n'));
  assert.ok(afterUpload.includes(`sha=$(gh api "repos/$GITHUB_REPOSITORY/commits/HEAD" --jq '.sha')`));
  assert.ok(afterUpload.includes('echo "sha=$sha" >> "$GITHUB_OUTPUT"'));

  // The build output is a snapshot. Admission can happen after another push.
  const preservePending = /^    concurrency:\n      group: pages\n      cancel-in-progress: false\n      queue: max$/m.test(deploy);
  const condition = deploy.match(/^    if: (.+)$/m)?.[1];
  let head = 'A';
  let active;
  const pending = [];
  function finishBuild(sha) {
    return { sha, savedHead: head };
  }
  function admit({ sha, savedHead }) {
    if (condition) {
      const values = { 'needs.build.outputs.head': savedHead, 'github.sha': sha };
      const [left, right] = condition.split(' == ');
      assert.ok(Object.hasOwn(values, left) && Object.hasOwn(values, right));
      if (values[left] !== values[right]) return;
    }
    if (!active) active = sha;
    else {
      if (!preservePending) pending.length = 0;
      pending.push(sha);
    }
  }

  admit(finishBuild('A'));
  head = 'B';
  const delayedB = finishBuild('B');
  head = 'C';
  admit(finishBuild('C'));
  assert.deepEqual(pending, ['C']);
  admit(finishBuild('B')); // B already sees C and must be filtered.
  assert.deepEqual(pending, ['C']);
  admit(delayedB); // B read HEAD before C but joins after C.
  assert.equal(active, 'A');
  assert.deepEqual(pending, ['C', 'B']);
  const published = [active];
  for (const sha of pending) {
    if (sha === head) published.push(sha);
  }
  assert.deepEqual(published, ['A', 'C']);
});

test('a build finishing after a newer deployment cannot overwrite it', () => {
  const workflow = readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  const deploy = workflow.split(/^  deploy: *\r?$/m)[1].replaceAll('\r', '');
  assert.match(deploy, /^      contents: read$/m);
  const [setup, publish] = deploy.split('      - id: deployment\n');
  assert.ok(setup.includes('      - id: head\n'));
  assert.ok(setup.includes(`sha=$(gh api "repos/$GITHUB_REPOSITORY/commits/HEAD" --jq '.sha')`));
  assert.ok(setup.includes('echo "sha=$sha" >> "$GITHUB_OUTPUT"'));
  assert.match(publish, /^        if: steps\.head\.outputs\.sha == github\.sha\n        uses: actions\/deploy-pages@v4\n?$/);
  assert.equal(workflow.match(/uses: actions\/deploy-pages@/g)?.length, 1);
});
