import test from 'node:test';
import assert from 'node:assert/strict';
import {messages} from '../src/main.js';
test('CTA response',()=>assert.equal(messages.cta,'Заявка принята'));
