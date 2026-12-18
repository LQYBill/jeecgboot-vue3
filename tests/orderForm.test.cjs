const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../src/utils/http/axios/orderForm.ts'), 'utf8');
const api = {};
new Function('exports', ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText)(api);

test('edit and detail share only in-flight requests and receive independent remote columns', async () => {
  const load = api.createOrderFormLoader();
  let requests = 0;
  const fetchSchema = async () => {
    requests++;
    const column = (dictTable, dictText) => ({
      type: 'sel_search', view: 'sel_search', dictTable, dictText, dictCode: 'id', options: [],
    });
    const columns = [column('platform_order', 'platform_order_id'), column('sku', 'erp_code'), column('shop', 'erp_code')];
    return { result: { schema: { properties: { platform_order_content: { columns } } } } };
  };
  const [a, b] = await Promise.all([load('one', fetchSchema), load('one', fetchSchema), load('two', fetchSchema)]);
  assert.equal(requests, 2);
  const columns = a.result.schema.properties.platform_order_content.columns;
  assert.deepEqual(columns.map(c => c.dict), ['platform_order,platform_order_id,id', 'sku,erp_code,id', undefined]);
  assert.deepEqual(columns.map(c => c.type), ['select-dict-search', 'select-dict-search', 'sel_search']);
  columns[0].type = 'changed';
  assert.equal(b.result.schema.properties.platform_order_content.columns[0].type, 'select-dict-search');
  await load('one', fetchSchema);
  assert.equal(requests, 3);
});

test('failed requests release the pending entry and other forms are unaffected', async () => {
  const load = api.createOrderFormLoader();
  assert.ok(api.isOrderForm('/online/cgform/api/getFormItem/40289fb48eecac03018eecac111e000f'));
  assert.ok(!api.isOrderForm('/online/cgform/api/getFormItem/other'));
  await assert.rejects(load('a', async () => { throw Error('offline'); }), /offline/);
  assert.deepEqual(await load('a', async () => ({ success: true })), { success: true });
});

test('VAxios merges the two Online modal calls, but not parameterized or authenticated overrides', async () => {
  const axiosSource = fs.readFileSync(path.join(__dirname, '../src/utils/http/axios/Axios.ts'), 'utf8');
  const js = ts.transpileModule(axiosSource, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  const exports = {};
  let tenant = 1;
  const deps = {
    './orderForm': api,
    '/@/utils/auth': { getToken: () => 'user', getTenantId: () => tenant },
    '/@/hooks/web/useMessage': { useMessage: () => ({}) },
  };
  new Function('exports', 'require', js)(exports, name => deps[name] || {});
  let requests = 0;
  const client = Object.assign(Object.create(exports.VAxios.prototype), {
    loadOrderForm: api.createOrderFormLoader(),
    request: async () => ({ id: ++requests }),
  });
  const url = '/online/cgform/api/getFormItem/40289fb48eecac03018eecac111e000f';
  const get = config => client.get({ url, params: {}, ...config }, { isTransformResponse: false });
  const edit = get();
  const detail = get();
  tenant++;
  const responses = await Promise.all([edit, detail, get(), get({ params: { taskId: 1 } }), get({ headers: { custom: 1 } })]);
  assert.deepEqual(responses.map(r => r.id), [1, 1, 2, 3, 4]);
});
