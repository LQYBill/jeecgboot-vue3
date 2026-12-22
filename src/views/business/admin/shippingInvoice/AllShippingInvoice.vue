<template>
  <PageWrapper :title="t('data.pageTitle.invoicingPage')">
    <Helper @clearField="clearField" />
    <a-card>
      <a-form ref="formRef" :model="formState" :label-col="labelCol" :wrapper-col="wrapperCol" :rules="validatorRules">
        <a-row :class="[step == stepsEnum.orderStatusSelection ? 'focus' : '']">
          <a-col :span="24">
            <a-form-item
              :labelCol="{span: 2}"
              :wrapperCol="{span: 22}"
              v-bind="validateInfos.name"
              name="invoiceMode"
              style="margin-bottom: 0"
            >
              <template #label>
                <span title="invoiceMode">{{t('data.form.invoiceMode')}}</span>
                <BasicHelp text="erp status : shipping = 3, pre-shipping = 1, 2, all = 1, 2, 3"/>
              </template>
              <template #extra>
                {{ t('data.tips.shippingInvoiceModeTip') }}<br/>
                {{ t('data.tips.preShippingInvoiceModeTip') }}<br/>
                {{ t('data.tips.allShippingInvoiceModeTip') }}
              </template>
              <a-radio-group
                v-model:value="formState.invoiceMode"
                @change="handleInvoiceModeChange"
                :disabled="invoiceModeDisabled"
                buttonStyle="solid"
                class="invoice-type-radio-group"
              >
                <a-radio-button :value="InvoicingMethodStatus.POSTSHIPPING">{{ t('data.invoice.shippingInvoice') }}</a-radio-button>
                <a-radio-button :value="InvoicingMethodStatus.PRESHIPPING">{{ t('data.invoice.preShippingInvoice') }}</a-radio-button>
                <a-radio-button :value="InvoicingMethodStatus.ALL">{{ t('data.invoice.allShippingInvoice') }}</a-radio-button>
              </a-radio-group>
            </a-form-item>
          </a-col>
        </a-row>
        <Divider v-if="erpStatus !== undefined && erpStatus !== ''" orientation="left"></Divider>
        <a-row
          v-if="erpStatus !== undefined && erpStatus !== ''"
          type="flex"
          justify='flex-start'
          :class="[
            step == stepsEnum.clientSelection ||
            step == stepsEnum.periodSelection ||
            step == stepsEnum.finish ?
           'focus' : '']"
        >
          <a-col :span="5">
            <a-form-item
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              v-bind="validateInfos.name"
              name="customer"
            >
              <template #label>
                <span title="Customer">{{ t('data.invoice.customer') }}</span>
              </template>
              <JSearchSelect
                :placeholder="t('component.searchForm.clientInputSearch')"
                :dictOptions="customerSelectList"
                @change="handleClientChange"
                v-model:value="formState.customer"
                allowClear
                :disabled="customerDisabled"
                ref="customerRef"
              />
            </a-form-item>
          </a-col>
          <a-col :span="5">
            <a-form-item
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              v-bind="validateInfos.name"
              name="shop"
            >
              <template #label>
                <span title="Shop">{{ t('data.invoice.shop') }}</span>
              </template>
              <template #help>{{ t('data.form.defaultAllShopSelected') }}</template>
              <JSelectMultiple
                :placeholder="t('component.searchForm.shopsInputSearch')"
                @change="handleShopChange"
                v-model:value="formState.shop"
                :options="shopList"
                allowClear
                :disabled="shopDisabled"
              />
            </a-form-item>
          </a-col>
          <a-col :span="5">
            <a-form-item
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              name="invoiceEntityId"
            >
              <template #label>
                <span title="Invoice Entity">{{ t('data.InvoiceEntity') }}</span>
              </template>
              <JSearchSelect
                :placeholder="t('common.chooseText')"
                :dictOptions="invoiceEntityOptions"
                @change="handleInvoiceEntityChange"
                v-model:value="formState.invoiceEntityId"
                allowClear
                :disabled="invoiceEntityDisabled"
              />
            </a-form-item>
          </a-col>
          <a-col :span="5">
            <a-form-item
              :labelCol="{span: 8}"
              :wrapperCol="{span: 18}"
              v-bind="validateInfos.name"
              name="date"
              style="margin-left: 1em;"
            >
              <template #label>
                <span title="Date" v-if="erpStatus === '3'">{{ t('data.invoice.shippingTime') }}</span>
                <span title="Date" v-else >{{ t('data.invoice.orderTime') }}</span>
              </template>
              <JRangeDate
                @change="handleDateChange"
                v-model:value="formState.date"
                :disabledDate="disabledDate"
                allowClear
                :disabled="dateDisabled"
              />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item
              :label="t('data.invoice.warehouse')"
              :labelCol='{span: 4}'
              :wrapperCol='{span: 20}'
              name="warehouse"
              style="margin-left: 1em;"
            >
            <!-- TODO : -->
              <a-checkbox-group
                v-model:value="warehouseInChina"
                :options="warehouseOptions"
                @change="onWarehouseChange"
                :disabled="warehouseDisabled"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <Divider
          v-if="step >= stepsEnum.orderModeSelection && formState.date !== ''"
          orientation="left"
        />
        <a-row
          v-if="step >= stepsEnum.orderModeSelection && formState.date !== ''"
          :class="[step == stepsEnum.orderModeSelection ? 'focus' : '']"
        >
          <a-col :span="24">
            <a-spin :spinning="!isSkuCompareReady" :tip="t('guide.verifyingSkus')">
              <a-form-item
                :labelCol="{span: 12}"
                :wrapperCol="{span: 12}"
                v-bind="validateInfos.name"
                name="orderSelectMode"
                style="margin-bottom: 0; width: 100%"
                class="orderSelectFormItem"
              >
                <template #label>
                  <span title="orderSelectMode">{{t('data.form.orderSelectMode')}}</span>
                  <BasicHelp :text="t('data.tips.orderSelectModeTip')"/>
                </template>
                <a-radio-group
                  v-model:value="formState.orderSelectMode"
                  @change="handleOrderSelectMode"
                  buttonStyle="solid"
                  class="invoice-type-radio-group"
                  :disabled="orderSelectModeDisabled || !isSkuCompareReady"
                >
                  <a-radio-button value="0" >{{ t('data.form.manualSelect') }}</a-radio-button>
                  <a-radio-button value="1" >{{ t('component.table.selectAll') }}</a-radio-button>
                </a-radio-group>
              </a-form-item>
            </a-spin>
          </a-col>
        </a-row>
        <Divider
          v-if="step >= stepsEnum.ordersSearch"
          orientation="left"
        />
        <a-row
          v-if="orderSelectMode == 0 && step >= stepsEnum.ordersSearch"
          :class="[(step == stepsEnum.ordersSearch || step == stepsEnum.invoiceTypeSelection) && orderSelectMode == 0 ? 'focus' : '']"
        >
          <a-spin :spinning="makeManualInvoiceSpinning || !isSkuCompareReady">
            <a-button class="ml-2 mr-2" type="primary" preIcon="ant-design:search-outlined" @click="loadOrders" :loading="findOrdersLoading" :disabled="searchDisabled">
              {{ t("common.operation.search") }}
            </a-button>
            <a-button class="mr-2" type="success" preIcon="ant-design:sync-outlined" @click="syncOrders" :disabled="syncDisabled">
              {{ t("common.operation.syncPageOrders") }}
            </a-button>
            <a-button class="mr-2" type="default" preIcon="ant-design:sync-outlined" @click="syncSkus">
              {{ t("common.operation.compareSkus") }}
              <BasicHelp :text="t('data.tips.compareSkus')"/>
            </a-button>
            <a-button class="mr-2" type="primary" preIcon="ant-design:download-outlined" @click="makeManualInvoice" :loading="makeManualInvoiceLoading" :disabled="makeManualInvoiceDisabled || !isSkuCompareReady">
              {{ t("data.invoice.generateShippingInvoice") }}
            </a-button>
            <a-button class="mr-2" type="error" color="error" preIcon="ant-design:download-outlined" @click="makeManualCompleteInvoice" :loading="manualCompleteInvoiceLoading" :disabled="manualCompleteInvoiceDisabled || !isSkuCompareReady">
              {{ t("data.invoice.generateCompleteInvoice") }}
            </a-button>
          </a-spin>
        </a-row>
        <a-row
          v-if="orderSelectMode == 1 && step == stepsEnum.invoiceTypeSelection"
          :class="[step == stepsEnum.invoiceTypeSelection && orderSelectMode == 1 ? 'focus' : '']"
        >
          <a-spin :spinning="makeInvoiceSpinning || !isSkuCompareReady">
            <a-button class="ml-1 mr-2" type="primary" preIcon="ant-design:download-outlined" @click="makeInvoice" :loading="makeInvoiceLoading && !isSkuCompareReady" :disabled="makeInvoiceDisabled || !isSkuCompareReady">
              {{ t("data.invoice.generateShippingInvoice") }}
            </a-button>
            <a-button class="mr-2" type="error" color="error" preIcon="ant-design:download-outlined" @click="makeCompleteInvoice" :loading="completeInvoiceLoading && !isSkuCompareReady" :disabled="completeInvoiceDisabled || !isSkuCompareReady">
              {{ t("data.invoice.generateCompleteInvoice") }}
            </a-button>
          </a-spin>
        </a-row>
        <a-row v-if="orderSelectMode == 0 && step >= stepsEnum.ordersSearch">
          <estimation-by-shop-card :estimates-ready="estimatesReady" :estimation="estimation"/>
        </a-row>
      </a-form>
      <div
        v-if="orderSelectMode == 0 && step >= stepsEnum.ordersSearch"
        :class="[step == stepsEnum.orderSelection && orderSelectMode == 0 ? 'focus' : '']"
      >
        <BasicTable
          @register="registerTable"
          :expandedRowKeys="expandedRowKeys"
          :loading="orderListLoading"
          :pagination="ipagination"
          @expand="handleExpand"
          @change="handleTableChange"
          ref="tableRef"
        >
          <template #tableTitle>
            <a-button type="primary" @click="handleCopyOrder('platformOrderId')" preIcon="ant-design:copy-outlined" :disabled="copyDisabled">
              {{ t('common.operation.copy') + ' ' + t('data.invoice.platformOrderID') }}
            </a-button>
            <a-button type="primary" @click="handleCopyOrder('platformOrderNumber')" preIcon="ant-design:copy-outlined" :disabled="copyDisabled">
              {{ t('common.operation.copy') + ' ' + t('data.invoice.platformOrderNumbers') }}
            </a-button>
          </template>
          <!-- Expanded Sub Table -->
          <template v-slot:expandedRowRender="record">
            <platform-order-content-sub-table :record='record' />
          </template>

          <template #logisticChannelName="{record}">
            <span class="emptyCell"
                  v-if="record?.logisticChannelName==='' ||
                  record?.logisticChannelName===null ||
                  record?.logisticChannelName===undefined"
            ><span class="emptyCellText">---</span></span>
            <template v-else>{{record?.logisticChannelName}}</template>
          </template>
          <template #erpStatus="{record}">
            <Tag :color="record?.erpStatus === ErpStatusEnum.PENDING.value.toString() ? 'volcano' : 'green'">
              {{ record?.erpStatus === ErpStatusEnum.PENDING.value.toString() ? t("data.erpStatus.pending") : t("data.erpStatus.preparing") }}
            </Tag>
          </template>

          <template #productAvailability="{record}">
            <Tag :color="record?.productAvailable === '1' ? 'green' : 'volcano'">
              {{ record?.productAvailable=== '1' ? t("data.order.inStock") : t("data.order.outOfStock") }}
            </Tag>
          </template>

          <template #toReview="{record}">
            <Tag :color="record?.canSend === '2' ? 'volcano' : 'green'">
              {{ record?.canSend === '2' ? t("data.order.abnormalOrder") : t("data.order.normalOrder")}}
            </Tag>
          </template>

          <template #hasDesyncedSku="{text}">
            <Tag :color="text === 0 ? 'green' : 'volcano'">
              {{ text === 0 ? t("common.no") : t("common.yes") }}
            </Tag>
          </template>
        </BasicTable>
      </div>
    </a-card>
  </PageWrapper>
</template>
<script setup lang="ts">
import { createEstimateQueue } from '../../estimateQueue';
import {PageWrapper} from "/@/components/Page";
import {onMounted, onUnmounted, provide, reactive, ref, h, unref, nextTick} from "vue";
import {useMessage} from "/@/hooks/web/useMessage";
import {useI18n} from "/@/hooks/web/useI18n";
import {downloadFile} from "/@/api/common/api";
import JSearchSelect from "/@/components/Form/src/jeecg/components/JSearchSelect.vue";
import JSelectMultiple from "/@/components/Form/src/jeecg/components/JSelectMultiple.vue";
import {Divider, Form, Tag} from "ant-design-vue";
import BasicTable from "/@/components/Table/src/BasicTable.vue";
import {TableRowSelection, useTable} from "/@/components/Table";
import dayjs, {Dayjs} from "dayjs";
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import PlatformOrderContentSubTable
  from "/@/views/business/admin/platformOrder/subTables/PlatformOrderContentSubTable.vue";
import JRangeDate from "/@/components/Form/src/jeecg/components/JRangeDate.vue";
import BasicHelp from "/@/components/Basic/src/BasicHelp.vue";
import {shippingInvoiceParam} from "@/views/business/dto/shippingInvoiceParam.dto";
import EstimationByShopCard from "@/views/business/components/EstimationByShopCard.vue";
import Helper from "@/views/business/admin/shippingInvoice/modules/Helper.vue";
import {
  Api,
  checkOrdersBetweenDate,
  checkSkuPrices,
  compareSku,
  editOrdersRemark,
  fetchClientList,
  fetchInvoiceEntitiesByClientId,
  fetchCompleteFeesEstimation,
  fetchOrders,
  fetchShopsByCustomerId,
  fetchValidOrderTimePeriod,
  fetchValidPeriod,
  makeCompleteInvoiceRequest,
  makeManualCompleteInvoiceRequest,
  makeManualInvoiceRequest,
  makeShippingInvoiceRequest,
  syncOrdersRequest
} from "./api";
import {columns} from "./data";
import {InvoicingMethod} from "@/views/business/enum/InvoicingMethodEnum";
import {offWebSocket, onWebSocket} from "@/hooks/web/useWebSocket";
import {HttpStatusCode} from "axios";
import {useCopyToClipboard} from "@/hooks/web/useCopyToClipboard";
import {Key} from "ant-design-vue/lib/table/interface";
import {InvoiceMetaData, Response, Estimation, JSelectMultipleOptions} from "@/views/business/dto";
import {ErpStatusEnum, InvoicingMethodStatus} from "@/views/business/enum";
import {Shop} from "@/views/business/dto/shop.dto";
import { useInvoiceStore } from '@/store/modules/invoice'

const invoiceStore = useInvoiceStore();
const { t } = useI18n();
const { createMessage, notification } = useMessage();
const { clipboardRef, copiedRef } = useCopyToClipboard();

dayjs.extend(utc)
dayjs.extend(timezone)
dayjs.tz.setDefault('Asia/Shanghai')

onMounted (async ()=> {
  offWebSocket(handleWsMsg);
  onWebSocket(handleWsMsg);
  await loadCustomerList();
  step.value = stepsEnum.orderStatusSelection;
});
const estimates = createEstimateQueue();
onUnmounted(estimates.clear);
const useForm = Form.useForm;
const formRef = ref();
const customerRef = ref();
const labelCol = ref<any>({ xs: { span: 24 }, sm: { span: 6 } });
const wrapperCol = ref<any>({ xs: { span: 24 }, sm: { span: 18 } });
const validatorRules = ref({
  customer: [{ required: true, message: t('component.searchForm.clientInputSearch'), trigger: 'blur' }],
  date: [{ required: true, message: t('component.searchForm.dateInputSearch'), trigger: 'blur' }],
  invoiceMode: [{ required: true, message: t('component.searchForm.invoiceModeInputSearch'), trigger: 'blur' }],
  orderSelectMode: [{ required: true, message: t('component.searchForm.orderSelectModeInputSearch'), trigger: 'blur' }],
  warehouse: [{ required: true, message: "At least one required", trigger: 'click' }]
});
const formState = reactive<Record<string, any>>({
  customer: '',
  invoiceEntityId: '',
  shop: '',
  date: '',
  invoiceMode: '',
  orderSelectMode: '',
  warehouse: '',
});
const {validateInfos } = useForm(formState, validatorRules, { immediate: false });

const erpStatus = ref<string>();
const invoiceModeDisabled = ref<boolean>(false);

const customerId = ref<string>();
const customerInfo = ref<any>();
const customerSelectList = ref<any[]>([]);
const customerList = ref<any[]>([]);
const customerDisabled = ref<boolean>(true);

const invoiceEntityOptions = ref<any[]>([]);
const invoiceEntityDisabled = ref<boolean>(true);
const selectedInvoiceEntityName = ref<string>('');

const shopList = ref<JSelectMultipleOptions[]>([]);
const shopIDs = ref<string>();
const shopDisabled = ref(true);

const startDate = ref<Dayjs>(dayjs('2023-01-01').startOf("day"));
const endDate = ref<Dayjs>(dayjs().endOf("day"));
const selectedStartDate = ref<string>();
const selectedEndDate = ref<string>();
const dateDisabled = ref<boolean>(true);

const warehouseDisabled = ref<boolean>(false);
const warehouseInChina = ref([0,1]);
const warehouseOptions =  ref([
  { label: t('data.invoice.warehouseAbroad'), value: 0 },
  { label: t('data.invoice.warehouseInChina'), value: 1 }
]);

const orderSelectMode = ref<number>();
const orderSelectModeDisabled = ref<boolean>(true);

const purchasePricesAvailable = ref<boolean>(false);

const isSkuCompareReady = ref<boolean>(false);

const syncDisabled = ref<boolean>(true);
const searchDisabled = ref<boolean>(true);
const findOrdersLoading = ref<boolean>(false);
const orderListLoading = ref<boolean>(false);
const estimatesReady = ref<boolean>(true);
const estimation = ref<Estimation[]>([]);

const makeManualInvoiceSpinning = ref<boolean>(false);
const makeManualInvoiceDisabled = ref<boolean>(true);
const manualCompleteInvoiceDisabled = ref<boolean>(true);
const makeManualInvoiceLoading = ref<boolean>(false);
const manualCompleteInvoiceLoading = ref<boolean>(false);

const makeInvoiceSpinning = ref<boolean>(false);
const makeInvoiceDisabled = ref<boolean>(true);
const completeInvoiceDisabled = ref<boolean>(true);
const makeInvoiceLoading = ref<boolean>(false);
const completeInvoiceLoading = ref<boolean>(false);

const copyDisabled = ref<boolean>(true);

const orderList = ref<any[]>([]);

const tableRef = ref();
const expandedRowKeys = ref<any[]>([]);
const checkedKeys = ref<Array<Key>>([]);
const rowSelection: TableRowSelection<any> = {
  type: 'checkbox',
  columnWidth: 30,
  selectedRowKeys: checkedKeys.value,
  onChange: onSelectChange,
  getCheckboxProps: getCheckboxProps
};
let ipagination = ref({
  current: 1,
  defaultPageSize: 50,
  pageSize: 50,
  pageSizeOptions: ['50', '100', '200', '500'],
  showTotal: (total, range) => {
    return range[0] + '-' + range[1] + ' / ' + total
  },
  showQuickJumper: true,
  showSizeChanger: true,
  total: 0,
});
const iSorter = ref({
  column: 'shopId',
  order: 'desc'
});
const iFilters = ref<any>({});

const [registerTable, {getSelectRows}] = useTable({
  title: t('data.invoice.orderList'),
  isTreeTable: true,
  expandIconColumnIndex: 1,
  rowSelection: rowSelection,
  dataSource: orderList,
  columns,
  ellipsis: false,
  defSort: iSorter.value,
  bordered: true,
  striped: true,
  showTableSetting: true,
  showSummary: true,
  clickToRowSelect: true,
  showIndexColumn: true,
  indexColumnProps: {
    width: 60,
    title: "#"
  },
  tableSetting: { fullScreen: true },
  canResize: false,
  rowKey: 'id',
});
const step = ref<number>(0);
const stepsEnum = {
  orderStatusSelection: 0,
  clientSelection: 1,
  periodSelection: 2,
  orderModeSelection: 3,
  ordersSearch: 4,
  orderSelection: 5,
  noOrderError: 6,
  invoiceTypeSelection: 7,
  finish: 8,
};

async function loadCustomerList() {
  await fetchClientList().then(res => {
    customerSelectList.value = res.map(
      (customer: Recordable) => ({
        text: `${customer.firstName} ${customer.surname} (${customer.internalCode})`,
        value: customer.id,
      })
    );
    customerList.value = res.map(
      (customer: Recordable) => {
        let list = {};
        list["id"] = `${customer.id}`;
        list["firstname"] = `${customer.firstName}`;
        list["lastname"] = `${customer.surname}`;
        list["internalCode"] = `${customer.internalCode}`;
        list["invoiceEntity"] = `${customer.invoiceEntity}`;
        return list;
      }
    );
  }).catch(error => {
    console.error(error);
  })
}
async function loadInvoiceEntityOptions(clientId: string) {
  invoiceEntityDisabled.value = true;
  invoiceEntityOptions.value = [];
  selectedInvoiceEntityName.value = '';
  try {
    const res = await fetchInvoiceEntitiesByClientId({ id: clientId });
    const entityList = Array.isArray(res)
      ? res
      : Array.isArray(res?.result)
        ? res.result
        : Array.isArray(res?.records)
          ? res.records
          : Array.isArray(res?.data)
            ? res.data
            : [];
    invoiceEntityOptions.value = entityList.map((entity: Recordable) => ({
      text: [entity.invoiceEntity, entity.country, entity.currency].filter(Boolean).join(' / '),
      value: entity.id,
      raw: entity,
    }));
    if (invoiceEntityOptions.value.length === 1) {
      formState.invoiceEntityId = invoiceEntityOptions.value[0].value;
      selectedInvoiceEntityName.value = invoiceEntityOptions.value[0].raw?.invoiceEntity || invoiceEntityOptions.value[0].text || '';
    }
  } catch (error) {
    console.error('failed to load invoice entities', error);
  } finally {
    invoiceEntityDisabled.value = false;
  }
}
function handleInvoiceEntityChange(id?: string) {
  const matched = invoiceEntityOptions.value.find((item) => item.value === id);
  selectedInvoiceEntityName.value = matched?.raw?.invoiceEntity || matched?.text || '';
}
function ensureInvoiceEntitySelected() {
  if (!!formState.invoiceEntityId) {
    return true;
  }
  createMessage.warning(`${t('common.chooseText')} ${t('data.InvoiceEntity')}`);
  return false;
}
function handleInvoiceModeChange(e: Event) {
  erpStatus.value = (e.target as HTMLInputElement).value;
  customerDisabled.value = false;
  clearField('client');
  step.value = stepsEnum.clientSelection;
  nextTick(() => {
    customerRef.value.focus()
  })
}
function handleClientChange(id: string) {
  isSkuCompareReady.value = false;
  const index = customerList.value.map(i => i.id).indexOf(id);
  customerId.value = id;
  customerInfo.value = customerList.value[index];
  clearField("invoiceEntity");
  //clear selected shops
  shopDisabled.value = true;
  searchDisabled.value = true;
  clearField("shop");
  if(id !== undefined) {
    loadInvoiceEntityOptions(customerId.value);
    loadShopList(customerId.value);
    syncSkus();
  }
  else {
    step.value = stepsEnum.clientSelection;
  }
}
async function loadShopList (clientID: string) {
 await fetchShopsByCustomerId( { clientID })
    .then((res:Shop[]) => {
      if (res.length === 0) {
        createMessage.warning(t("data.invoice.error.noShopFoundForClient"));
      }
      else {
        shopList.value = res.map(
          shop => ({
            label: shop.erpCode,
            value: shop.id,
          })
        );
        step.value = erpStatus.value === InvoicingMethodStatus.POSTSHIPPING ? stepsEnum.periodSelection : stepsEnum.finish;
        shopDisabled.value = false;
        dateDisabled.value = false;
        shopIDs.value = shopList.value.map(
          shop => {
            return shop.value;
          }
        ).toString();
        loadAvailableDate();
      }

    }).catch(error => {
      console.error(error);
      createMessage.error("Error occured while loading shop list : " + error);
    });
}
async function loadAvailableDate() {
  if(erpStatus.value === InvoicingMethodStatus.POSTSHIPPING) {
    const params = shopIDs.value!.split(",");
    await fetchValidPeriod(params)
      .then(res => {
        const start = new Date(res['start']);
        const end = new Date(res['end']);
        const startDateString = start.getFullYear() + '-' + (start.getMonth() + 1 < 10 ? '0' : '') + (start.getMonth() + 1) + '-' + (start.getDate() < 10 ? '0' : '') + start.getDate();
        const endDateString = end.getFullYear() + '-' + (end.getMonth() + 1 < 10 ? '0' : '') + (end.getMonth() + 1) + '-' + (end.getDate() < 10 ? '0' : '') + end.getDate();
        startDate.value = dayjs(startDateString).startOf("day");
        endDate.value = dayjs(endDateString).endOf("day");
        dateDisabled.value = false;
      }).catch(error => {
        console.error("Error while loading available date : " + error);
        dateDisabled.value = true;
        step.value = stepsEnum.noOrderError;
      });
  }
  else { // (1,2) & (1,2,3)
    const params = {
      shopIds: shopIDs.value!.split(","),
      erpStatuses: erpStatus.value!.toString().split(","),
    };
    await fetchValidOrderTimePeriod(params)
      .then(
        res => {
          const start = new Date(res['start']);
          const end = new Date(res['end']);
          const startDateString = start.getFullYear() + '-' + (start.getMonth() + 1 < 10 ? '0' : '') + (start.getMonth() + 1) + '-' + (start.getDate() < 10 ? '0' : '') + start.getDate();
          const endDateString = end.getFullYear() + '-' + (end.getMonth() + 1 < 10 ? '0' : '') + (end.getMonth() + 1) + '-' + (end.getDate() < 10 ? '0' : '') + end.getDate();
          startDate.value = dayjs(startDateString).startOf("day");
          endDate.value = dayjs(endDateString).endOf("day");
          dateDisabled.value = false;
        }
      ).catch(e => {
        console.error("Error while loading available order date : " + e);
        dateDisabled.value = true;
        step.value = stepsEnum.noOrderError;
      })
  }
}
function handleShopChange(shops: string) {
  // value returned is array of shop
  clearField("date");
  shopIDs.value = shops;
  if (shopIDs.value.length === 0) {
    completeInvoiceDisabled.value = true;
    makeInvoiceDisabled.value = true;

    makeManualInvoiceDisabled.value = true;
    manualCompleteInvoiceDisabled.value = true;
  }
  else {
    dateDisabled.value = false;
    loadAvailableDate();
  }
}
function handleDateChange(dateRange) {
  clearField("orderSelectMode");
  const dateString = dateRange.split(',');
  selectedStartDate.value = dateString[0];
  selectedEndDate.value = dateString[1];
  if(dateRange.length !== 0) {
    if (warehouseInChina.value.length === 0) {
      createMessage.warning(t('component.searchForm.warehouseSelect'))
      return;
    }
    step.value = stepsEnum.orderModeSelection;
    orderSelectModeDisabled.value = false;
  }
  else {
    clearField("date");
    step.value = erpStatus.value === InvoicingMethodStatus.POSTSHIPPING ? stepsEnum.periodSelection : stepsEnum.finish;
  }
}
function onWarehouseChange(checkedValues) {
  warehouseInChina.value = checkedValues;
  clearField("orderSelectMode");
  if(warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'));
    orderSelectModeDisabled.value = false;
    if(step.value === stepsEnum.orderModeSelection)
    {
      step.value = erpStatus.value === InvoicingMethodStatus.POSTSHIPPING ? stepsEnum.periodSelection : stepsEnum.finish;
    }
  }
  else {
    // !! returns if false empty (""), null or undefined
    if(!!selectedStartDate.value && !!selectedEndDate.value) {
      step.value = stepsEnum.orderModeSelection;
      orderSelectModeDisabled.value = false;
    }
  }
}
function disabledDate(current: Dayjs) {
  if (!current) return false;
  const curCST   = dayjs(current).tz('Asia/Shanghai').startOf('day');
  const startCST = dayjs(startDate.value).tz('Asia/Shanghai').startOf('day');
  const endCST   = dayjs(endDate.value).tz('Asia/Shanghai').endOf('day');
  return curCST.isBefore(startCST, 'day') || curCST.isAfter(endCST, 'day');
}
function handleOrderSelectMode(e) {
  if(e.target.value === "0") {
    orderSelectMode.value = 0;
    clearField("selectAll");
    step.value = stepsEnum.ordersSearch;
    searchDisabled.value = false;
    loadOrders();
  }
  else {
    orderSelectMode.value = 1;
    clearField("manualSelection");
    step.value = stepsEnum.invoiceTypeSelection
    makeInvoiceSpinning.value = true;
    checkSkuBetweenDate();
  }
}
async function loadOrders() {
  orderList.value = [];
  if(searchDisabled.value === true) {
    return;
  }
  if (!ensureInvoiceEntitySelected()) {
    return;
  }
  if(!customerId.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    clearField("shop");
    return;
  }
  if(!selectedStartDate.value || !selectedEndDate.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    clearField("date");
    return;
  }
  if (warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'));
    return;
  }
  const type = getInvoiceMethod();
  let params = {
    clientId: customerId.value,
    shopIds: shopIDs.value!.split(','),
    start: selectedStartDate.value.toString(),
    end: dayjs(selectedEndDate.value).add(1, 'days').format('YYYY-MM-DD').toString(),
    pageNo: ipagination.value.current,
    pageSize: ipagination.value.pageSize,
    type: type,
    order: iSorter.value.order.toString(),
    column: iSorter.value.column.toString(),
    warehouses: warehouseInChina.value.toString().split(','),
  };

  if (Object.keys(iSorter.value).length > 0) {
    params.order = iSorter.value.order;
    params.column = iSorter.value.column;
  }
  findOrdersLoading.value = true;
  orderListLoading.value = true;

  await fetchOrders(params)
    .then(res => {
      orderList.value = res.records;
      if (res.total) {
        ipagination.value.total = res.total;
      } else {
        ipagination.value.total = 0;
      }
      if (orderList.value.length > 0) {
        step.value = stepsEnum.orderSelection;
        syncDisabled.value = false;
      } else {
        step.value = stepsEnum.noOrderError;
        syncDisabled.value = true;
      }
    }).catch(e => {
      console.error(`listOrders error : ${e}`);
      notification.error({
        message: 'Error while fetching orders',
        description: e,
        duration: null,
        placement: 'bottomRight',
      });
    }).finally(()=> {
      findOrdersLoading.value = false;
      orderListLoading.value = false;
    });
} // end of loadOrders
async function syncOrders() {
  let platformOrderIds:any[] = [];
  orderList.value.map(order =>{
    platformOrderIds.push(order.platformOrderId)
  });
  const params = {orderIds: platformOrderIds}
  await syncOrdersRequest(params).then(() => {
      syncDisabled.value = true;
    });
}
async function syncSkus() {
  isSkuCompareReady.value = false;
  const params = {
    clientId: customerId.value!,
    erpStatuses: erpStatus.value!.split(","),
  };
  await compareSku(params).then(() => {
    isSkuCompareReady.value = true;
  });
}
async function checkSkuBetweenDate() {
  if(!customerId.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    clearField("shop");
    return;
  }
  if (!ensureInvoiceEntitySelected()) {
    return;
  }
  if(!selectedStartDate.value || !selectedEndDate.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    clearField("date");
    return;
  }
  if (warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'))
    return;
  }
  let params: shippingInvoiceParam = {
    clientID: customerId.value.toString(),
    invoiceEntityId: formState.invoiceEntityId,
    shopIDs: shopIDs.value!.split(','),
    start: selectedStartDate.value.toString(),
    end: dayjs(selectedEndDate.value).add(1, 'days').format('YYYY-MM-DD').toString(),
    warehouses: warehouseInChina.value.toString().split(','),
  };
  if(erpStatus.value === InvoicingMethodStatus.POSTSHIPPING) {
    await checkOrdersBetweenDate(params)
      .then(() => {
        purchasePricesAvailable.value = true;
        // if user changes select mode too fast, before the check is finished, the buttons will enable themselves
        // so we make sure we are using the correct mode and a mode is selected
        completeInvoiceDisabled.value = orderSelectMode.value !== 1;
      }).catch(e => {
        purchasePricesAvailable.value = false;
        console.error(e);
      }).finally(() => {
        if(orderSelectMode.value !== 1)
          clearField("selectAll");
        else {
          makeInvoiceDisabled.value = orderSelectMode.value !== 1;
          makeInvoiceSpinning.value = false;
        }
      });
  }
  else {
    // check sku but not it's order time between and erp_status IN (???)
    params.erpStatuses = erpStatus.value?.toString().split(',');
    await checkOrdersBetweenDate(params)
      .then(() => {
        purchasePricesAvailable.value = true;
        completeInvoiceDisabled.value = orderSelectMode.value !== 1;
      }).catch(e => {
        purchasePricesAvailable.value = false;
        console.error(e);
      }).finally(() => {
        if(orderSelectMode.value !== 1)
          clearField("selectAll");
        else {
          makeInvoiceDisabled.value = orderSelectMode.value !== 1;
          makeInvoiceSpinning.value = false;
        }
      });
  }
} // end of checkSkuBetweenDate
async function makeManualInvoice() {
  if (!customerId.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    return;
  }
  if (!ensureInvoiceEntitySelected()) {
    return;
  }
  if (!selectedStartDate.value || !selectedEndDate.value) {
    createMessage.warning(t("component.searchForm.dateInputSearch"));
    return;
  }
  if (warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'))
    return;
  }
  const period = selectedStartDate.value.toString()+ "," + dayjs(selectedEndDate.value).add(1, 'days').format('YYYY-MM-DD').toString();
  const type = getInvoiceMethod();

  const params = {
    clientID: customerId.value,
    invoiceEntityId: formState.invoiceEntityId,
    orderIds: checkedKeys.value,
    type: type,
    period: [period],
  };
  invoiceModeDisabled.value = true;
  shopDisabled.value = true;
  customerDisabled.value = true;
  dateDisabled.value = true;
  warehouseDisabled.value = true;
  orderSelectModeDisabled.value = true;
  searchDisabled.value = true;
  syncDisabled.value = true;
  orderListLoading.value = true;
  makeManualInvoiceLoading.value = true;
  makeManualInvoiceDisabled.value = true;
  manualCompleteInvoiceDisabled.value = true;
  await makeManualInvoiceRequest(params).then(
      res => {
        clearSelectedOrderEstimation();
        let filename = res.filename;
        let code = res.invoiceCode;
        downloadInvoice(filename);
        downloadDetailFile(code);
        editInvoiceOrdersRemark(code, getInvoiceMethod());
        ipagination.value.current = 1;
        findOrdersLoading.value = true;
        loadOrders();

        invoiceModeDisabled.value = false;
        shopDisabled.value = false;
        customerDisabled.value = false;
        dateDisabled.value = false;
        warehouseDisabled.value = false;
        orderSelectModeDisabled.value = false;
        findOrdersLoading.value = false;
        orderListLoading.value = false;
        searchDisabled.value = false;
        makeManualInvoiceLoading.value = false;
      }
    ).catch(e => {
      console.error(`make invoice error : ${e}`);
  });
} // end of makeManualInvoice
async function makeManualCompleteInvoice() {
  if (!customerId.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    return;
  }
  if (!ensureInvoiceEntitySelected()) {
    return;
  }
  if (!selectedStartDate.value || !selectedEndDate.value) {
    createMessage.warning(t("component.searchForm.dateInputSearch"));
    return;
  }
  if(
    erpStatus.value !== InvoicingMethodStatus.POSTSHIPPING
    && erpStatus.value !== InvoicingMethodStatus.PRESHIPPING
    && erpStatus.value !== InvoicingMethodStatus.ALL
  ) {
    createMessage.error("Error 400 : bad request.");
    return;
  }
  if (warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'))
    return;
  }
  const type = getInvoiceMethod();
  const period = selectedStartDate.value.toString()+ "," + dayjs(selectedEndDate.value).add(1, 'days').format('YYYY-MM-DD').toString();

  const params = {
    clientID: customerId.value,
    invoiceEntityId: formState.invoiceEntityId,
    orderIds: checkedKeys.value,
    type: type,
    period: [period],
  };
  invoiceModeDisabled.value = true;
  shopDisabled.value = true;
  customerDisabled.value = true;
  dateDisabled.value = true;
  warehouseDisabled.value = true;
  orderSelectModeDisabled.value = true;
  searchDisabled.value = true;
  syncDisabled.value = true;
  orderListLoading.value = true;
  makeManualInvoiceDisabled.value = true;
  manualCompleteInvoiceDisabled.value = true;
  manualCompleteInvoiceLoading.value = true;
  await makeManualCompleteInvoiceRequest(params)
    .then(
      (res: Response<InvoiceMetaData, Response<string, string>[]>) => {
        clearSelectedOrderEstimation();
        const filename = res.data.filename;
        const code = res.data.invoiceCode;
        if(res.error !== null) {
          let errorMsg = '<p>Errors while making complete invoice:</p><ul>';
          for(const orderWithPb of res.error) {
            const errors = `<li>Order ${orderWithPb.data} : ${orderWithPb}</li>`;
            errorMsg += errors;
          }
          errorMsg += '</ul>';
          const vnodeContent = h('div', {
            innerHTML: errorMsg
          });
          notification.error({
            message: 'Error while making complete invoice',
            description: vnodeContent,
            duration: null,
            placement: 'bottomRight',
          })
        }
        downloadInvoice(filename);
        downloadDetailFile(code);
        editInvoiceOrdersRemark(code, getInvoiceMethod());
      }
    ).catch(e => {
      console.error(e);
      step.value = stepsEnum.noOrderError;
    }).finally(() => {
      ipagination.value.current = 1;
      findOrdersLoading.value = true;
      invoiceModeDisabled.value = false;
      shopDisabled.value = false;
      customerDisabled.value = false;
      dateDisabled.value = false;
      warehouseDisabled.value = true;
      orderSelectModeDisabled.value = false;
      searchDisabled.value = false;
      findOrdersLoading.value = false;
      orderListLoading.value = false;
      makeManualInvoiceLoading.value = false;
      manualCompleteInvoiceLoading.value = false;
      loadOrders();
    });
}// end of makeManualCompleteInvoice
function clearSelectedOrderEstimation() {
  estimates.clear();
  makeManualInvoiceSpinning.value = false;
  checkedKeys.value = [];
  estimation.value = [];
  estimatesReady.value = true;
  purchasePricesAvailable.value = false;
  copyDisabled.value = true;
  makeManualInvoiceDisabled.value = true;
  manualCompleteInvoiceDisabled.value = true;
}
async function makeInvoice() {
  if (!customerId.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    return;
  }
  if (!ensureInvoiceEntitySelected()) {
    return;
  }
  if (!selectedStartDate.value || !selectedEndDate.value) {
    createMessage.warning(t("component.searchForm.dateInputSearch"));
    return;
  }
  if(
    erpStatus.value !== InvoicingMethodStatus.POSTSHIPPING
    && erpStatus.value !== InvoicingMethodStatus.PRESHIPPING
    && erpStatus.value !== InvoicingMethodStatus.ALL
  ) {
    createMessage.error("Error 400 : bad request.");
    return;
  }
  if (warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'))
    return;
  }
  invoiceModeDisabled.value = true;
  shopDisabled.value = true;
  customerDisabled.value = true;
  dateDisabled.value = true;
  warehouseDisabled.value = true;
  orderSelectModeDisabled.value = true;
  makeInvoiceLoading.value = true;
  makeInvoiceDisabled.value = true;
  completeInvoiceDisabled.value = true;
  const param = {
    clientID: customerId.value,
    invoiceEntityId: formState.invoiceEntityId,
    shopIDs: shopIDs.value!.split(','),
    start: selectedStartDate.value.toString(),
    end: dayjs(selectedEndDate.value).add(1, 'days').format('YYYY-MM-DD').toString(),
    erpStatuses: erpStatus.value.toString().split(","),
    warehouses: warehouseInChina.value.toString().split(','),
  }
  await makeShippingInvoiceRequest(param)
    .then(
      res => {
        const invoiceFilename = res.filename;
        const invoiceNumber = res.invoiceCode;
        downloadInvoice(invoiceFilename);
        downloadDetailFile(invoiceNumber);
        editInvoiceOrdersRemark(invoiceNumber, getInvoiceMethod());
        step.value = erpStatus.value === InvoicingMethodStatus.POSTSHIPPING ? stepsEnum.periodSelection : stepsEnum.finish;
      }
    ).catch(e => {
      console.error(e);
      step.value = stepsEnum.noOrderError;
    }).finally(() => {
      clearField("date");
      loadAvailableDate();
      invoiceModeDisabled.value = false;
      shopDisabled.value = false;
      customerDisabled.value = false;
      dateDisabled.value = false;
      warehouseDisabled.value = false;
    });
  makeInvoiceLoading.value = false;
}//end of makeInvoice
async function makeCompleteInvoice() {
  if (!customerId.value) {
    createMessage.warning(t('component.searchForm.clientInputSearch'));
    return;
  }
  if (!ensureInvoiceEntitySelected()) {
    return;
  }
  if (!selectedStartDate.value || !selectedEndDate.value) {
    createMessage.warning(t("component.searchForm.dateInputSearch"));
    return;
  }
  if(
    erpStatus.value !== InvoicingMethodStatus.POSTSHIPPING
    && erpStatus.value !== InvoicingMethodStatus.PRESHIPPING
    && erpStatus.value !== InvoicingMethodStatus.ALL
  ) {
    createMessage.error("Error 400 : bad request.");
    return;
  }
  if (warehouseInChina.value.length === 0) {
    createMessage.warning(t('component.searchForm.warehouseSelect'));
    return;
  }
  const param = {
    clientID: customerId.value.toString(),
    invoiceEntityId: formState.invoiceEntityId,
    shopIDs: shopIDs.value!.split(','),
    start: selectedStartDate.value,
    end: dayjs(selectedEndDate.value).add(1, 'days').format('YYYY-MM-DD').toString(),
    erpStatuses: erpStatus.value.toString().split(","),
    warehouses: warehouseInChina.value.toString().split(','),
  }
  invoiceModeDisabled.value = true;
  shopDisabled.value = true;
  customerDisabled.value = true;
  dateDisabled.value = true;
  warehouseDisabled.value = true;
  orderSelectModeDisabled.value = true;
  makeInvoiceDisabled.value = true;
  completeInvoiceDisabled.value = true;
  completeInvoiceLoading.value = true;
  await makeCompleteInvoiceRequest(param)
    .then(
      (res: Response<InvoiceMetaData, Response<string, string>[]>) => {
        const filename:string = res.data.filename;
        const code:string = res.data.invoiceCode;
        if(res.error !== null) {
          let errorMsg = '<p>Errors while making complete invoice:</p><ul>';
          for(const orderWithPb of res.error) {
            const errors = `<li>Order ${orderWithPb.data} : ${orderWithPb}</li>`;
            errorMsg += errors;
          }
          errorMsg += '</ul>';
          const vnodeContent = h('div', {
            innerHTML: errorMsg
          });
          notification.error({
            message: 'Error while making complete invoice',
            description: vnodeContent,
            duration: null,
            placement: 'bottomRight',
          })
        }
        downloadInvoice(filename);
        downloadDetailFile(code);
        editInvoiceOrdersRemark(code, getInvoiceMethod());
        step.value = erpStatus.value === InvoicingMethodStatus.POSTSHIPPING ? stepsEnum.periodSelection : stepsEnum.finish;
      }
    ).catch(e => {
      console.error(e);
      step.value = stepsEnum.noOrderError;
    }).finally(() => {
      clearField("date");
      completeInvoiceLoading.value = false;
      loadAvailableDate();
      invoiceModeDisabled.value = false;
      shopDisabled.value = false;
      customerDisabled.value = false;
      dateDisabled.value = false;
      warehouseDisabled.value = false;
    });
} // end of makeCompleteInvoice()
function downloadInvoice(invoiceFilename: string) {
  const param = {filename: invoiceFilename};
  downloadFile(Api.downloadInvoice, invoiceFilename, param).then(() => {
    createMessage.info("Download successful.")
  }).catch(e => {
    console.error(`Download invoice fail : ${e}`);
  });
}
function downloadDetailFile(invoiceNumber: string) {
  const invoiceEntityName = selectedInvoiceEntityName.value || customerInfo.value?.invoiceEntity;
  const param =
    {
      invoiceNumber: invoiceNumber,
      invoiceEntity: invoiceEntityName,
      invoiceEntityId: formState.invoiceEntityId,
      internalCode: customerInfo.value?.internalCode
    }
  let now = dayjs().format("YYYYMMDD");
  let detailFilename = customerInfo.value?.internalCode + "_(" + invoiceEntityName + ")_" + invoiceNumber + '_Invoice_calculation_details_' + now + '.xlsx';
  downloadFile(Api.downloadInvoiceDetail, detailFilename, param).then(() => {
    createMessage.info("Download successful.")
  }).catch(e => {
      console.error(`Download invoice detail fail : ${e}`);
  });
}
function editInvoiceOrdersRemark(invoiceNumber:string, invoicingMethod: InvoicingMethod | null) {
  invoiceStore.setModifyingInvoiceNumber(invoiceNumber);
  editOrdersRemark({invoiceNumber, invoicingMethod}).then((res) => {
    if(Object.keys(res.failures).length > 0) {
      createMessage.error(`Error while writing invoice number in orders on Mabang: ${res.failures}`);
    }
  })
    .finally(() => {
        invoiceStore.clearModifyingInvoiceNumber();
    });
}
/**
 *   Clears the formRef fields
 *   方式1
 *   setFieldsValue({
 *     field2: data.data,
 *     field1: data.info,
 *   });
 *
 *   方式2
 *   modelRef.value = { field2: data.data, field1: data.info };
 *
 *   方式3
 *   setProps({
 *     model:{ field2: data.data, field1: data.info }
 *   })
 * @param field
 */
function clearField(field:any) {
  let fields:any = {};
  switch (field) {
    case "manualSelection":
      ipagination.value.current = 1;
      ipagination.value.total = 1;
      ipagination.value.pageSize = 50;
      ipagination.value.defaultPageSize = 50;
      orderList.value = [];
      searchDisabled.value = true;
      findOrdersLoading.value = false;
      syncDisabled.value = true;
      makeManualInvoiceDisabled.value = true;
      manualCompleteInvoiceDisabled.value = true;
      makeManualInvoiceLoading.value = false;
      manualCompleteInvoiceLoading.value = false;
      estimates.clear();
      makeManualInvoiceSpinning.value = false;
      checkedKeys.value = [];
      estimatesReady.value = true;
      estimation.value = [];
      purchasePricesAvailable.value = false;
      break;
    case "selectAll":
      makeInvoiceDisabled.value = true;
      completeInvoiceDisabled.value = true;
      makeInvoiceLoading.value = false;
      completeInvoiceLoading.value = false;
      makeInvoiceSpinning.value = false;
      break;
    case "all" :
      step.value = stepsEnum.orderStatusSelection;
    case "erpStatus":
      fields.invoiceMode = "";
      erpStatus.value = undefined;
      customerDisabled.value = true;

    case "client" :
      fields.customer = "";
      fields.invoiceEntityId = "";
      customerInfo.value = undefined;
      customerId.value = undefined;
      invoiceEntityOptions.value = [];
      invoiceEntityDisabled.value = true;
      selectedInvoiceEntityName.value = '';
      shopDisabled.value = true;
      warehouseDisabled.value = false;
      isSkuCompareReady.value = false;
    case "invoiceEntity":
      fields.invoiceEntityId = "";
      selectedInvoiceEntityName.value = '';
    case "shop" :
      fields.shop = "";
      startDate.value = dayjs(undefined);
      endDate.value = dayjs(undefined);
      shopIDs.value = "";
      shopList.value = [];
      dateDisabled.value = true;
      try{
        let shopCheckbox = <HTMLInputElement> document.querySelectorAll("label[for='form_item_shop']")[0].parentElement?.nextElementSibling?.getElementsByClassName("ant-checkbox-input")[0];
        if(typeof shopCheckbox !== 'undefined') {
          shopCheckbox.checked = false;
          shopCheckbox.parentElement?.classList.remove("ant-checkbox-checked");
        }
      }catch (e) {

      }
    case "date":
      fields.date = "";
      selectedStartDate.value = "";
      selectedEndDate.value = "";
      orderSelectModeDisabled.value = true;
    case "orderSelectMode" :
      orderSelectMode.value = undefined;
      fields.orderSelectMode = "";
    default :
      clearField("manualSelection");
      clearField("selectAll");
      break;
  }
  Object.keys(fields).map((key) => {
    formState[key] = fields[key];
  });
}
function onSelectChange(selectedRowKeys: (string | number)[], selectionRows) {
  estimates.clear();
  estimation.value = [];
  manualCompleteInvoiceDisabled.value = true;
  makeManualInvoiceDisabled.value = true;
  estimatesReady.value = false;
  makeManualInvoiceSpinning.value = true;
  if (selectedRowKeys.length > 0) {
    // deactivate undesired checked keys
    let uncheckableRowKeys: any[] = [];
    for (let row of selectionRows) {
      if (!(!!row.logisticChannelName || !!row.invoiceLogisticChannelName)) {
        uncheckableRowKeys.push(row.id);
      }
    }
    for (let idx of uncheckableRowKeys) {
      let index = selectedRowKeys.indexOf(idx);
      selectedRowKeys.splice(index, 1);
    }

    if (!selectedRowKeys.length) {
      clearSelectedOrderEstimation();
      return;
    }
    checkedKeys.value = selectedRowKeys;
    copyDisabled.value = false;
    step.value = stepsEnum.invoiceTypeSelection;
    const params = {
      clientID: customerId.value,
      invoiceEntityId: formState.invoiceEntityId,
      orderIds: [...checkedKeys.value],
      type: getInvoiceMethod(),
    };
    estimates.schedule(async (current) => {
      try {
        const res = await fetchCompleteFeesEstimation(params);
        if (!current()) return;
        for (let shop in res) {
          // let shopName = getShopName(shop);
          const shopEstimation: Estimation = res[shop];
          // shopEstimation.shop = shopName;
          estimation.value.push(shopEstimation);
          const errors = shopEstimation.errorMessages;
          let errorMessage = `<p>Shop ${shopEstimation.shop} : </p>`;
          if (errors && errors.length > 0) {
            errorMessage += `<ul>`;
            for (let error of errors) {
              errorMessage += `<li>${error}</li>`;
            }
            errorMessage += `</ul>`;
            const vnodeContent = h('div', {
              innerHTML: errorMessage
            });
            notification.error({
              message: 'Error while fetching estimation',
              description: vnodeContent,
              duration: null,
              placement: 'bottomRight',
            });
          }
        }
        estimatesReady.value = true;
        await checkSkuPrices(params);
        if (!current()) return;
        purchasePricesAvailable.value = true;
        manualCompleteInvoiceDisabled.value = false;
      } catch (error) {
        if (!current()) return;
        purchasePricesAvailable.value = false;
        console.error(error);
      } finally {
        if (current()) {
          makeManualInvoiceDisabled.value = !estimatesReady.value;
          makeManualInvoiceSpinning.value = false;
          estimatesReady.value = true;
        }
      }
    });
    return;
  } else {
    checkedKeys.value = selectedRowKeys;
    estimation.value = [];
    estimatesReady.value = true;
    copyDisabled.value = true;
    manualCompleteInvoiceDisabled.value = true;
    makeManualInvoiceDisabled.value = true;
  }
  makeManualInvoiceSpinning.value = false;
}
function handleTableChange(pagination, filters, sorter) {
  if (Object.keys(sorter).length > 0) {
    iSorter.value.column = sorter.field
    iSorter.value.order = 'ascend' === sorter.order ? 'asc' : 'desc'
  }
  ipagination.value.current = pagination.current;
  ipagination.value.total = pagination.total;
  ipagination.value.pageSize = pagination.pageSize;
  iFilters.value = { ...filters };
  loadOrders();
}
function getCheckboxProps(record: Recordable) {
  if ((!!record.logisticChannelName || !!record.invoiceLogisticChannelName) && record.canSend !== '2') {
    return { disabled: false };
  } else {
    return { disabled: true };
  }
}
function handleExpand(expanded, record) {
  expandedRowKeys.value = [];
  if (expanded === true) {
    expandedRowKeys.value.push(record.id);
  }
}
function getInvoiceMethod(): InvoicingMethod {
  return erpStatus.value === InvoicingMethodStatus.POSTSHIPPING ?
    InvoicingMethod.POSTSHIPPING :
    erpStatus.value === InvoicingMethodStatus.PRESHIPPING ?
      InvoicingMethod.PRESHIPPING :
      InvoicingMethod.ALL
}
function handleWsMsg(data: any) {
  try {
    const parsed = typeof data === 'string' ? JSON.parse(data) : data;
    if (parsed?.task !== 'editOrdersRemark') return;
    const { msgTxt, code, data: msgData } = parsed;
    let content = `<p>${t(msgTxt)}</p>`;
    if(!!msgData) {
      content += `<ul>`;
      for(const key in msgData) {
        content += `<li>${key}: ${msgData[key]}</li>`;
      }
      content += `</ul>`;
    }
    const vnodeContent = h('div', {
      innerHTML: content
    });
    if (code === HttpStatusCode.Ok)
      notification.success({
        message: 'Order remark edit status',
        description: vnodeContent,
        duration: null,
        placement: 'bottomRight',
      });
    else
      notification.error({
        message: 'Order remark edit status',
        description: vnodeContent,
        duration: null,
        placement: 'bottomRight',
      });
    return;

  } catch (e) {
    console.error('[WebSocket] 消息解析失败：', e);
  }
}
function handleCopyOrder(arg: 'platformOrderId' | 'platformOrderNumber') {
  const selectedRows = getSelectRows();
  clipboardRef.value = selectedRows.map(row => row[arg]).join(',');
  if(unref(copiedRef)) {
    createMessage.warning(t('component.copy.success'));
  }
}
provide('step', step);
</script>
<style lang="less">
.invoice-type-radio-group {

}
.head-info {
  span {
    color: rgba(0, 0, 0, 0.45);
    display: inline-block;
    font-size: 14px;
    line-height: 22px;
    margin-bottom: 4px;
  }

  p {
    color: rgba(0, 0, 0, 0.85);
    font-size: 24px;
    line-height: 32px;
    margin: 0;
  }
}
.ant-checkbox-disabled .ant-checkbox-inner{
  background-color: fade(@error-color, 10%);
  border-color: @error-color!important;
}
.emptyCell {
  display:flex;
  height: 100%;
  width: 100%;
  background-color: fade(@error-color, 10%);
  justify-content: center;
  position: absolute;
  top: 0;
  left: 0;
  border: 1px solid @error-color;
  & .emptyCellText {
    color: @error-color;
    align-self: center;
    margin: 0;
  }
}
.cardGridContainer {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  align-items: center;
  background: #fff;
  border: 1px #f0f0f0 solid;
  border-radius: 5px;
  text-align: center;
  .fee-card {
    width: 20%;
    padding: 1.2rem;
    border-width: 1px;
    border-style: solid;
    border-color: #ffffff00;
    transition: all 0.5s cubic-bezier(0.46, 0.03, 0.52, 0.96);
    &:hover {
      background-color: #f5f5f5;
      border-radius: 5px;
    }
  }
}
.instructionMessageBubble {
  background-color: fade(@primary-color, 10%);
  position: relative;
  border-radius: 5px;
  padding: 1em;
  margin-left: 10px;
  transition: all 0.5s ease;
  &:before {
    content: "";
    display: block;
    position: absolute;
    width: 0;
    height: 0;
    left: -20px;
    top: 5px;
    border-top: 10px solid transparent;
    border-bottom: 10px solid transparent;
    border-left: 10px solid transparent;
    border-right: 10px solid fade(@primary-color,10%);
  }
  p {
    margin: 0;
  }
  .instructionMainText {
    display: flex;
    justify-content: space-between;
    align-items: center;
    svg path:nth-child(2) {
      fill: orange;
      fill-opacity: 0.5;
    }
    .instructionErrorText {
      color: #c78d24;
    }
  }
  .instructionOptionalText {
    color: rgba(0, 0, 0, 0.45);
    font-size: 0.9em;
  }
  .instructionTipText {
    background-color: #ffe4bf;
    border-radius: 5px;
    padding: 1em;
    svg path:nth-child(1) {
      fill: yellow;
      fill-opacity: 0.5 ;
    }
  }
}
.focus {
  //border-left: 2px solid #1890ff55;
  border-left: 2px solid #ffad1842;
}
.orderSelectFormItem {
  width:100%;
  .ant-form-item-label {
    flex: none;
    width: fit-content;
  }
}
</style>
