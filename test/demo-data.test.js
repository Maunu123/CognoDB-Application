import test from 'node:test';
import assert from 'node:assert/strict';
import { findPaths, findMentors } from '../server/demo-data.js';

test('finds a multi-hop route from analyst to ML engineer', () => {
  const paths = findPaths('data-analyst', 'ml-engineer');
  assert.ok(paths.length > 0);
  assert.ok(paths[0].roles.length >= 3);
  assert.equal(paths[0].roles.at(-1).id, 'ml-engineer');
});

test('mentor recommendations use role and shared-skill relationships', () => {
  const results = findMentors('data-engineer');
  assert.equal(results[0].name, 'Maya Chen');
  assert.equal(results[0].directMatch, true);
});
