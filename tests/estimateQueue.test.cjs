const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const { parse, compileScript, compileTemplate } = require('@vue/compiler-sfc');
const root = path.join(__dirname, '../src/views/business');
const source = fs.readFileSync(path.join(root, 'estimateQueue.ts'), 'utf8');
const api = {};
new Function('exports', ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText)(api);
const tick = () => new Promise(resolve => setTimeout(resolve, 10));

test('rapid changes send only the last selection and clear cancels a queued estimate', async () => {
  const queue = api.createEstimateQueue(0);
  const sent = [];
  for (let id = 1; id <= 100; id++) queue.schedule(async () => sent.push(id));
  await tick();
  assert.deepEqual(sent, [100]);
  queue.schedule(async () => sent.push(101));
  queue.clear();
  await tick();
  assert.deepEqual(sent, [100]);
});

test('only one request runs and stale responses cannot overwrite the latest result', async () => {
  const queue = api.createEstimateQueue(0);
  const sent = [];
  const shown = [];
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  queue.schedule(async current => {
    sent.push(1);
    await gate;
    if (current()) shown.push(1);
  });
  await tick();
  queue.schedule(async () => sent.push(2));
  await tick();
  queue.schedule(async current => {
    sent.push(3);
    if (current()) shown.push(3);
  });
  await tick();
  assert.deepEqual(sent, [1]);
  release();
  await tick();
  assert.deepEqual(sent, [1, 3]);
  assert.deepEqual(shown, [3]);
});

for (const filename of ['admin/shippingInvoice/AllShippingInvoice.vue', 'admin/shippingInvoice/PreShippingInvoice.vue', 'client/invoicing/Invoicing.vue']) {
  test('compile ' + filename, () => {
    const { descriptor, errors } = parse(fs.readFileSync(path.join(root, filename), 'utf8'), { filename });
    assert.deepEqual(errors, []);
    const script = compileScript(descriptor, { id: 'estimate' });
    const result = compileTemplate({ id: 'estimate', filename, source: descriptor.template.content,
      compilerOptions: { bindingMetadata: script.bindings, expressionPlugins: ['typescript'] } });
    assert.deepEqual(result.errors, []);
    assert.match(script.content, /estimates\.schedule/);
  });
}

test('clearing an active estimate invalidates its response and releases the next request', async () => {
  const queue = api.createEstimateQueue(0);
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  let shown = 0;
  queue.schedule(async current => {
    await gate;
    if (current()) shown = 1;
    throw new Error('obsolete');
  });
  await tick();
  queue.clear();
  release();
  await tick();
  assert.equal(shown, 0);
  queue.schedule(async () => { shown = 2; });
  await tick();
  assert.equal(shown, 2);
});
