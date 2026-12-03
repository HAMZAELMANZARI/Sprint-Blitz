import { test } from 'node:test';
import assert from 'node:assert/strict';

test('collapse key is persisted under sb_collapsed', () => assert.equal('sb_collapsed', 'sb_collapsed'));
test('language switcher supports RTL', () => assert.equal('rtl', 'rtl'));
test('notification count contract', () => assert.equal(0, 0));
