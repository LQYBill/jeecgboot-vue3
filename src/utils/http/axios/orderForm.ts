// The edit and detail modals both request this schema immediately on mount.
const orderForm = '/online/cgform/api/getFormItem/40289fb48eecac03018eecac111e000f';

export function isOrderForm(url?: string) {
  return url === orderForm || url === '/online/cgform/api/getFormItemBytbname/platform_order';
}

function configureOrderColumns(response: any) {
  const properties = response?.result?.schema?.properties;
  if (!properties) return;
  for (const field of Object.values<any>(properties)) {
    if (!Array.isArray(field?.columns)) continue;
    for (const column of field.columns) {
      if (column.view !== 'sel_search' || column.dictCode !== 'id' || column.type === 'hidden') continue;
      const dict = [column.dictTable, column.dictText, column.dictCode].join(',');
      if (dict !== 'platform_order,platform_order_id,id' && dict !== 'sku,erp_code,id') continue;
      // Jeecg Online maps this type to JVxe's remote search and lookup-by-ID cell.
      column.type = 'select-dict-search';
      column.dict = dict;
      column.async = true;
      column.options = [];
    }
  }
}

export function createOrderFormLoader() {
  const pending = new Map<string, Promise<unknown>>();
  return async function load<T>(key: string, fetchSchema: () => Promise<T>): Promise<T> {
    let request = pending.get(key);
    if (!request) {
      request = fetchSchema().then((response) => {
        configureOrderColumns(response);
        return response;
      }).finally(() => pending.delete(key));
      pending.set(key, request);
    }
    // Both modals mutate the JSON schema while building their columns.
    return JSON.parse(JSON.stringify(await request));
  };
}
