<template>
  <PageWrapper v-if="clientInfoReady" title="Invoicing Page">
    <a-card>
      <a-form v-if="internalUse" ref="formRef" :model="formState" :label-col="labelCol" :wrapper-col="wrapperCol" :rules="validatorRules">
        <a-row>
          <a-col :span="6">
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
                :disabled="customerListDisabled"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
      <a-form ref="formRef" :model="formState" :label-col="labelCol" :wrapper-col="wrapperCol" :rules="validatorRules">
        <a-row id="shop-search">
          <a-col :span="6">
            <a-form-item
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              v-bind="validateInfos.name"
              name="shop"
            >
              <template #label>
                <span title="Shop">{{ t('data.invoice.shop') }}</span>
              </template>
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
          <a-col :span="8">
            <a-form-item
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              v-bind="validateInfos.name"
              name="date"
              style="margin-left: 1em;"
            >
              <template #label>
                <span title="Date" >{{ t('data.invoice.orderTime') }}</span>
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
          <a-col :span="5" v-if="invoiceEntityOptions.length > 1">
            <a-form-item
              :labelCol="labelCol"
              :wrapperCol="wrapperCol"
              name="invoiceEntity"
              style="margin-left: 1em;"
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
              />
            </a-form-item>
          </a-col>
          <a-col :span="5">
            <a-button type="primary" preIcon="ant-design:search-outlined" @click="loadOrders(1)" :disabled="searchDisabled || !isSkuCompareReady || !isInvoiceEntitySelected" :loading="!isSkuCompareReady">{{ t('common.operation.search') }}</a-button>
          </a-col>
        </a-row>
        <a-row>
          <estimation-by-shop-card :estimates-ready="estimatesReady" :estimation="estimation"/>
        </a-row>
      </a-form>
      <BasicTable v-if="client" @register="registerTable" id="orders-list-table" ref="tableRef">
        <template #tableTitle>
          <div class="flex item-center justify-start gap-2">
            <PopConfirmButton
              v-if="client && canSelfL"
              type="primary"
              title="Confirm making shipping invoice ?"
              preIcon="ant-design:rocket-outlined"
              @confirm="makeManualShippingInvoice"
              :disabled="makeShippingDisabled"
              okText="ok" :loading="makeShippingLoading"
              cancelText="Cancel"
            >
              {{ t("data.invoice.generateShippingInvoice") }}
            </PopConfirmButton>
            <PopConfirmButton
              v-if="client && canSelfP"
              type="success"
              title="Confirm making purchase invoice ?"
              preIcon="ant-design:shopping-outlined"
              @confirm="makeManualPurchaseInvoice"
              :disabled="makePurchaseDisabled"
              okText="ok" :loading="makePurchaseLoading"
              cancelText="Cancel"
            >
              {{ t("data.invoice.generatePurchaseInvoice") }}
            </PopConfirmButton>
            <PopConfirmButton
              v-if="client && canSelfPL"
              type="default"
              title="Confirm making purchase and shipping invoice ?"
              preIcon="ant-design:calculator-outlined"
              @confirm="makeCompleteManualInvoice"
              :disabled="makeCompleteDisabled"
              okText="ok" :loading="makeCompleteLoading"
              cancelText="Cancel"
            >
              {{ t("data.invoice.generateInvoice7pre") }}
            </PopConfirmButton>
          </div>
          <div class="flex item-center justify-start gap-2">
            <template v-if="isCopyMode">
              <a-button type="warning" @click="handleCopyOrderNumbers" preIcon="ant-design:copy-outlined" :disabled="copyDisabled">
                {{ t('common.operation.copy') + ' ' + t('data.invoice.platformOrderNumbers') }}
              </a-button>
              <a-button type="error" @click="handleChangeCopyMode(false)" preIcon="ant-design:close-outlined"/>
            </template>
            <a-button v-else type="primary" @click="handleChangeCopyMode(true)" preIcon="ant-design:select-outlined" :disabled="copyModeDisabled">
              select orders to copy
            </a-button>
            <a-button class="mr-2" type="default" preIcon="ant-design:sync-outlined" @click="handleSyncSkus" :disabled="Object.keys(client).length === 0 || !isSkuCompareReady" :loading="!isSkuCompareReady">
              {{ t("common.operation.compareSkus") }}
              <BasicHelp :text="t('data.tips.compareSkus')"/>
            </a-button>
            <a-button @click="openHelpModal" type="warning">Help</a-button>
          </div>
        </template>
        <template #platformOrderNumber="{record}">
          <a-button type="link"
                    postIcon="ant-design:search-outlined"
                    @click="openContentModal(true, {orderId: record?.id, orderNumber: record?.platformOrderNumber})">
            {{ record?.platformOrderNumber }}
          </a-button>
          <Icon icon="ant-design:copy-outlined" @click="handleCopy(record?.platformOrderNumber)" class="cursor-pointer"></Icon>
        </template>
        <template #productAvailability="{record}">
          <Badge
            :status="record?.productAvailable === '1' ? 'success' : record?.productAvailable === '2' ? 'processing' : 'error'"
            :text="record?.productAvailable === '1' ? t('data.order.inStock') : record?.productAvailable === '2' ? t('data.order.ordered') : t('data.order.outOfStock')"
          />
        </template>
        <template #shippingAvailability="{record}">
          <Tag
            :color="record?.shippingAvailable === '0' ? 'green' : record?.shippingAvailable === '1' ? 'yellow' : record?.shippingAvailable === '2' ? 'blue' : 'volcano'"
          >
            {{ record?.shippingAvailable === '0' ? t("common.available") : record?.shippingAvailable === '1' ? t('data.invoice.invoiced') : record?.shippingAvailable === '2' ? t("data.invoice.paid") : t("common.unavailable") }}
          </Tag>
        </template>
        <template #purchaseAvailability="{record}">
          <Tag
            :color="record?.purchaseAvailable === '0' ? 'green' : record?.purchaseAvailable === '1' ? 'yellow' : record?.purchaseAvailable === '2' ? 'blue' : 'volcano'"
          >
            {{ record?.purchaseAvailable === '0' ? t("common.available") : record?.purchaseAvailable === '1' ? t('data.invoice.invoiced') : record?.purchaseAvailable === '2' ? t("data.invoice.paid") : t("common.unavailable") }}
          </Tag>
        </template>
        <template #hasDesyncedSku="{text}">
          <Tag :color="text === 0 ? 'green' : 'volcano'">
            {{ text === 0 ? t("common.no") : t("common.yes") }}
          </Tag>
        </template>
        <template #orderEstimation="{ record, text }">
          <!-- TODO gérer les commandes avec erreurs -->
          <div>
            <div v-if="record?.shippingEstimation !== undefined">
              <span class="text-xs">{{ t('data.invoice.shippingFee') }}:</span> <span class="font-semibold color-blue-500">{{ record?.shippingEstimation.toFixed(2) }}</span>
            </div>
            <div v-if="record?.purchaseEstimation !== undefined">
              <span class="text-xs">{{ t('data.invoice.purchaseFee') }}:</span> <span class="font-semibold color-emerald-500">{{ record?.purchaseEstimation.toFixed(2) }}</span>
            </div>
          </div>
        </template>
        <template #customFilterDropdown="{ setSelectedKeys, selectedKeys, confirm, clearFilters, column }">
          <div class="p-2 flex flex-col items-center justify-between w-48 min-h-20 mb-1 gap-4">
            <div class=" w-full flex flex-no-wrap gap-1">
              <a-select
                v-model:value="formState[column.dataIndex]"
                ref="searchInput"
                mode="multiple"
                @change="e => handleFilterSelectChange(e, setSelectedKeys)"
                @pressEnter="handleSearch(selectedKeys, confirm, column?.dataIndex)"
                allowClear
                class="flex-1"
              >
                <a-select-option v-if="column?.dataIndex === 'productAvailable'" v-for="(value, _index) in inStockFilter" :value="value.value">{{ value.text }}</a-select-option>
                <a-select-option v-else v-for="(value, _index) in invoiceFilter" :value="value.value">{{ value.text }}</a-select-option>
              </a-select>
              <a-button type="primary" @click="handleSearch(selectedKeys, confirm, column?.dataIndex)" preIcon="ant-design:search-outlined" class=""/>
            </div>
            <div class="flex justify-between w-full">
              <a-button @click="handleReset(clearFilters)" preIcon="ic:baseline-restart-alt" class="flex-1"/>
            </div>
          </div>
        </template>
        <template #filterIcon="filtered">
          <SearchOutlined :style="{ color: filtered ? 'var(--primary-color)' : undefined }" />
        </template>
      </BasicTable>
    </a-card>
    <InvoicingHelpModal @register="registerModal" @success="" @guide="startGuide"/>
    <InvoicingOrderContentModal @register="registerContentModal"/>
  </PageWrapper>
  <Result v-else :status="Number(ExceptionEnum.PAGE_NOT_FOUND)" :title="ExceptionEnum.PAGE_NOT_FOUND" :sub-title="t('sys.exception.subTitle404')">
    <template #extra>
      <a-button key="console" type="primary" @click="returnHome()"> {{ t('sys.exception.backHome') }} </a-button>
    </template>
  </Result>
</template>
<script lang="ts" setup>
import { createEstimateQueue } from '../../estimateQueue';
import { onUnmounted as onEstimateUnmount } from 'vue';
const estimates = createEstimateQueue();
onEstimateUnmount(estimates.clear);

import {computed, onBeforeMount, reactive, ref, Ref, unref} from "vue";
import BasicTable from "/@/components/Table/src/BasicTable.vue";
import {useI18n} from "/@/hooks/web/useI18n";
import {useMessage} from "/@/hooks/web/useMessage";
import {SorterResult, useTable} from "/@/components/Table";
import {PageWrapper} from '/@/components/Page';
import {
  fetchValidPeriod,
  getColumns,
  inStockFilter,
  invoiceFilter
} from "/@/views/business/client/invoicing/data";
import {defHttp} from "/@/utils/http/axios";
import JSelectMultiple from "/@/components/Form/src/jeecg/components/JSelectMultiple.vue";
import {Badge, Form, Result, Tag} from "ant-design-vue";
import dayjs, {Dayjs} from "dayjs";
import {downloadFile} from "/@/api/common/api";
import {PopConfirmButton} from "/@/components/Button";
import JSearchSelect from "/@/components/Form/src/jeecg/components/JSearchSelect.vue";
import intro from "intro.js";
import {useModal} from "@/components/Modal";
import InvoicingHelpModal from "@/views/business/client/_components/InvoicingHelpModal.vue";
import {
  Estimation,
  ShopOptions,
  Client,
  InvoiceEntity,
  JSelectMultipleOptions,
  InvoiceMetaData,
  Response
} from "@/views/business/dto";
import EstimationByShopCard from "@/views/business/components/EstimationByShopCard.vue";
import {toUpper} from "lodash-es";
import {filterObj} from "@/utils/common/compUtils";
import {SearchOutlined} from "@ant-design/icons-vue";
import {Api} from "@/views/business/client/client.api";
import JRangeDate from "@/components/Form/src/jeecg/components/JRangeDate.vue";
import {InvoicingMethod} from "@/views/business/enum/InvoicingMethodEnum";
import {compareSku, editOrdersRemark} from "@/views/business/admin/shippingInvoice/api";
import InvoicingOrderContentModal
  from "@/views/business/client/_components/InvoicingOrderContentModal.vue";
import BasicHelp from "@/components/Basic/src/BasicHelp.vue";
import {ManualInvoiceParam} from "@/views/business/types/manualInvoiceParam";
import {useCopyToClipboard} from "@/hooks/web/useCopyToClipboard";
import {ExceptionEnum} from "@/enums/exceptionEnum";
import utc from 'dayjs/plugin/utc'
import timezone from 'dayjs/plugin/timezone'
import Icon from "@/components/Icon";
dayjs.extend(utc)
dayjs.extend(timezone)

const { t } = useI18n();
const { clipboardRef, copiedRef } = useCopyToClipboard();
const { createMessage } = useMessage();

onBeforeMount(() => {
  checkUser();
});

const tableRef = ref();
const useForm = Form.useForm;
const formRef = ref();
const labelCol = ref<any>({ xs: { span: 24 }, sm: { span: 6 } });
const wrapperCol = ref<any>({ xs: { span: 24 }, sm: { span: 18 } });
const validatorRules = ref({
  shop: [{required: true, message: t('component.searchForm.countryInputSearch'), trigger: 'change'}],
});
const formState = reactive<Record<string, any>>({
  shop: '',
  date: '',
  invoiceEntityId: '',
  shippingAvailable: [],
  purchaseAvailable: [],
  productAvailable: [],
});
const state = reactive({
  searchText: Array<any>(),
  searchedColumn: '',
});
const searchInput = ref();
const { validateInfos } = useForm(formState, validatorRules, { immediate: false });

const internalUse = ref<boolean>(false);

const customerList = ref<any[]>([]);
const customerSelectList = ref<any[]>([]);
const customerListDisabled = ref<boolean>(false);

const client: Ref<Client | null> = ref(null);
const invoiceEntityOptions = ref<any[]>([]);
const selectedInvoiceEntity: Ref<InvoiceEntity | null> = ref(null);
const isInvoiceEntitySelected = computed(() => invoiceEntityOptions.value.length === 0 || !!formState.invoiceEntityId);

const orderList = ref<Recordable[]>([]);
const shopList = ref<JSelectMultipleOptions[]>([]);
const shopOptions = ref<Record<string, ShopOptions>>({});
const selectedOrdersWithStock = ref<string[]>([]);
const clientInfoReady = ref<boolean>(false);

const selectedStartDate = ref<string>();
const selectedEndDate = ref<string>();
const startDate = ref<Dayjs>(dayjs('2024-01-01').startOf("day"));
const endDate = ref<Dayjs>(dayjs().endOf("day"));
const selectedShopIds = ref<string>('');
const dateDisabled = ref<boolean>(true);

const searchDisabled = ref<boolean>(true);
const shopDisabled = ref<boolean>(false);

const isSkuCompareReady = ref<boolean>(false);
const copyDisabled = ref<boolean>(true);
const copyModeDisabled = computed(() => {
  return orderList.value.length === 0;
});

const isCopyMode = ref<boolean>(false);

const makeShippingDisabled = ref<boolean>(true);
const makeShippingLoading = ref<boolean>(false);
const makePurchaseDisabled = ref<boolean>(true);
const makePurchaseLoading = ref<boolean>(false);
const makeCompleteDisabled = ref<boolean>(true);
const makeCompleteLoading = ref<boolean>(false);

const canSelfL = ref(false);
const canSelfP = ref(false);
const canSelfPL = ref(false);
const canIgnoreStock = ref(false);
const shopOptionError = ref<boolean>(false);

const estimatesReady = ref<boolean>(true);
const estimation = ref<any[]>([]);

const total = ref(0);
const page = ref(1);
const pageSize = ref(50);
const iSorter = ref({
  column: 'order_time',
  order: 'ASC'
});
let ipagination = ref({
  current: page,
  defaultPageSize: 50,
  pageSize,
  pageSizeOptions: ['50', '100', '200', '500'],
  showTotal: showPaginationTotal,
  showQuickJumper: true,
  showSizeChanger: true,
  total,
  onChange: handlePaginationChange,
  onShowSizeChange: handleShowSizeChange,
});
const [registerModal, {openModal}] = useModal();
const [registerContentModal, {openModal: openContentModal}] = useModal();
const [registerTable, { clearSelectedRowKeys, getSelectRows, getSelectRowKeys, setLoading }] = useTable({
  columns: getColumns(),
  dataSource: orderList,
  rowSelection: {
    type: 'checkbox',
    onChange: onSelectChange,
    getCheckboxProps: getCheckboxProps
  },
  pagination: ipagination,
  defSort: iSorter,
  // onChange: handleTableChange,
  bordered: false,
  striped: true,
  clickToRowSelect: true,
  showIndexColumn: true,
  ellipsis: false,
  indexColumnProps: {
    width: 60,
    title: "#"
  },
  canResize: false,
  rowKey: 'id',
  sortFn: handleSorterChange,
});

function checkUser() {
  shopDisabled.value = true;
  defHttp.get({url: Api.getClient})
    .then(res => {
      if(!!res.internal) {
        internalUse.value = true;
        customerList.value = res.internal;
        customerSelectList.value = res.internal.map(
          (client: Record<string, string>) => ({
            text: `${client.firstName} ${client.surname} (${client.internalCode})`,
            value: client.id,
          })
        );
        clientInfoReady.value = true;
      }
      else {
        client.value = res.client;
        loadInvoiceEntityOptions();
        loadShopList(client.value!.id);
        loadShopOptions(client.value!.id);
        syncSkus();
      }
      shopDisabled.value = false;
    })
    .catch(e => {
      console.error(e);
    });
}
async function handleClientChange(id: any) {
  client.value = null;
  isSkuCompareReady.value = false;
  clearField('shop');
  if (id) {
    let index = customerList.value.map(i => i.id).indexOf(id);
    client.value = customerList.value[index];
    loadInvoiceEntityOptions();
    await new Promise(resolve => {
      setTimeout(resolve, 100)
    });
    loadShopList(id);
    loadShopOptions(id);
    await syncSkus();
  }
}
function loadInvoiceEntityOptions() {
  formState.invoiceEntityId = '';
  selectedInvoiceEntity.value = null;
  const entities = client.value?.invoiceEntityList || [];
  invoiceEntityOptions.value = entities.map((entity: InvoiceEntity) => ({
    text: [entity.invoiceEntity, entity.country, entity.currency].filter(Boolean).join(' / '),
    value: entity.id,
    raw: entity,
  }));
  if (invoiceEntityOptions.value.length >= 1) {
    formState.invoiceEntityId = invoiceEntityOptions.value[0].value;
    selectedInvoiceEntity.value = invoiceEntityOptions.value[0].raw;
  }
}
function handleInvoiceEntityChange(id?: string) {
  const matched = invoiceEntityOptions.value.find((item) => item.value === id);
  selectedInvoiceEntity.value = matched?.raw || null;
}
function resetEstimate() {
  estimates.clear();
  estimatesReady.value = true;
  estimation.value = [];
}
function clearOrderSelection() {
  resetEstimate();
  clearSelectedRowKeys();
}
function loadShopList(clientID: string) {
  if (clientInfoReady.value)
    clearOrderSelection();
  defHttp.get({url : Api.getSelfInvoiceShops, params: {clientID}})
    .then(res => {
      shopList.value = res.map(
        shop => ({
          label: shop.name,
          value: shop.id,
        })
      );
      shopDisabled.value = false;
    })
    .catch(e => {
      console.error(e);
    })
    .finally(() => {
      if(localStorage.clientInvoicingGuideWatched !== 'true')
        startGuide();
    });
}
function loadShopOptions(clientID: string) {
  defHttp.get({url : Api.getShopOptions, params: {clientID}})
    .then(res => {
      shopOptions.value = res;
      clientInfoReady.value = true;
    })
    .catch(e => {
      createMessage.error("Error while loading shop infos, please contact a sales.");
      console.error(e);
    })
    .finally(() => {
      clientInfoReady.value = true;
      shopDisabled.value = false;
    });
}
function handleShopChange(shops: string) {
  clearField("date");
  page.value = 1;
  // pageSize.value = 50;
  total.value = 0;
  clearOrderSelection();
  orderList.value = [];
  selectedOrdersWithStock.value = [];
  selectedShopIds.value = shops;
  makeShippingDisabled.value = true;
  makeShippingLoading.value = false;
  makePurchaseDisabled.value = true;
  makePurchaseLoading.value = false;
  makeCompleteDisabled.value = true;
  makeCompleteLoading.value = false;
  shopOptionError.value = false;
  canSelfL.value = checkCanSelfInvoiceShippingFees();
  canSelfP.value = checkCanSelfInvoicePurchaseFees();
  canSelfPL.value = checkCanSelfInvoiceCompleteFees();
  canIgnoreStock.value = checkCanIgnoreStock();
  if(shopOptionError.value) {
    createMessage.error('Your shops has not been properly configured, please contact a sales person.');
  }
  searchDisabled.value = selectedShopIds.value.length === 0;
  if(selectedShopIds.value.length > 0) {
    loadAvailableDate();
  }
}

async function loadAvailableDate() {
  const params =  {
    shopIds: selectedShopIds.value.toString().split(","),
    erpStatuses:  [1],
  }
  await fetchValidPeriod(params)
    .then(res => {
      const start = new Date(res['start']);
      const end = new Date(res['end']);
      const startDateString = start.getFullYear() + '-' + (start.getMonth() + 1 < 10 ? '0' : '') + (start.getMonth() + 1) + '-' + (start.getDate() < 10 ? '0' : '') + start.getDate();
      const endDateString = end.getFullYear() + '-' + (end.getMonth() + 1 < 10 ? '0' : '') + (end.getMonth() + 1) + '-' + (end.getDate() < 10 ? '0' : '') + end.getDate();
      startDate.value = dayjs(startDateString).startOf("day");
      endDate.value = dayjs(endDateString).add(1,'day').startOf("day");

      dateDisabled.value = false;
    }).catch(error => {
      console.error("Error while loading available date : " + error);
      dateDisabled.value = true;
    });
}

function disabledDate(current: Dayjs) {
  if (!current) return false;
  const curCST   = dayjs(current).tz('Asia/Shanghai').startOf('day');
  const startCST = dayjs(startDate.value).tz('Asia/Shanghai').startOf('day');
  const endCST   = dayjs(endDate.value).tz('Asia/Shanghai').endOf('day');
  return curCST.isBefore(startCST, 'day') || curCST.isAfter(endCST, 'day');
}

function handleDateChange(dateRange: string) {
  const dateString = dateRange.split(',');
  selectedStartDate.value = dateString[0];
  selectedEndDate.value = dayjs(dateString[1]).add(1, 'day').format('YYYY-MM-DD');
}
function checkCanSelfInvoiceShippingFees() {
  for(const shop of shopList.value) {
    if(!shopOptions.value.hasOwnProperty(shop.value)) {
      shopOptionError.value = true;
      return false;
    }
    const options = shopOptions.value[shop.value];
    if(!options.canSelfL) return false
  }
  return true;
}
function checkCanSelfInvoicePurchaseFees() {
  for(const shop of shopList.value) {
    if(!shopOptions.value.hasOwnProperty(shop.value)) {
      shopOptionError.value = true;
      return false;
    }
    const options = shopOptions.value[shop.value];
    if(!options.canSelfP) return false
  }
  return true;
}
function checkCanSelfInvoiceCompleteFees() {
  for(const shop of shopList.value) {
    if(!shopOptions.value.hasOwnProperty(shop.value)) {
      shopOptionError.value = true;
      return false;
    }
    const options = shopOptions.value[shop.value];
    if(!options.canSelfPL) return false
  }
  return true;
}
function checkCanIgnoreStock() {
  for(const shop of shopList.value) {
    if(!shopOptions.value.hasOwnProperty(shop.value)) {
      shopOptionError.value = true;
      return false;
    }
    const options = shopOptions.value[shop.value];
    if(!options.isSelfIgnoreStock) return false
  }
  return true;
}
function clearField(field:any) {
  resetEstimate();
  let fields:any = {};
  switch (field) {
    case "shop":
      fields.shop = "";
      startDate.value = dayjs(undefined);
      endDate.value = dayjs(undefined);
      selectedShopIds.value = '';
      shopList.value = [];
      orderList.value = [];
      selectedOrdersWithStock.value = [];
      dateDisabled.value = true;
      searchDisabled.value = true;
      try{
        let shopCheckbox = <HTMLInputElement> document.querySelectorAll("label[for='form_item_shop']")[0].parentElement?.nextElementSibling?.getElementsByClassName("ant-checkbox-input")[0];
        if(typeof shopCheckbox !== 'undefined') {
          shopCheckbox.checked = false;
          shopCheckbox.parentElement?.classList.remove("ant-checkbox-checked");
        }
      } catch (e) {

      }
      break;
    case "date":
      fields.date = "";
      selectedStartDate.value = "";
      selectedEndDate.value = "";
      break;
  }
  Object.keys(fields).map((key) => {
    formState[key] = fields[key];
  });
}

function getQueryParams() {
  let params = Object.assign(iSorter.value);
  params.pageNo = ipagination.value.current;
  params.pageSize = ipagination.value.pageSize;
  params.order = toUpper(iSorter.value.order);
  params.column = iSorter.value.column;
  params.shopIds = selectedShopIds.value;
  params.shippingAvailable = formState.shippingAvailable.length === 0 ? null : formState.shippingAvailable;
  params.purchaseAvailable = formState.purchaseAvailable.length === 0 ? null : formState.purchaseAvailable;
  params.productAvailable = formState.productAvailable.length === 0 ? null : formState.productAvailable;
  params.startDate = selectedStartDate.value;
  params.endDate = selectedEndDate.value;
  return filterObj(params);
}
// function handleTableChange(pagination, sorter) {
  // ipagination.value = pagination;
  // if (Object.keys(sorter).length > 0) {
  //   iSorter.value.field = sorter.field
  //   iSorter.value.order = 'ascend' === sorter.order ? 'asc' : 'desc'
  // }
  // loadOrders();
// }
function handleSorterChange(sorter: SorterResult) {
  if(Object.keys(sorter).length === 0) {
    return;
  }
  const order = sorter.order === 'ascend' ? 'ASC' : 'DESC';
  if(iSorter.value.column === sorter.field && iSorter.value.order === order) {
    return;
  }
  iSorter.value.column = sorter.field;
  iSorter.value.order = order;
  loadOrders(1);
}
function handlePaginationChange(p:number, pz:number) {
  page.value = p;
  pageSize.value = pz;
  loadOrders();
}
function handleShowSizeChange(current:number, size:number) {
  page.value = current;
  pageSize.value = size;
  loadOrders(1);
}
async function handleSyncSkus() {
  await syncSkus().then(() => {
    loadOrders();
  });
}

async function syncSkus() {
  isSkuCompareReady.value = false;
  const params = {
    clientId: client.value!.id,
    erpStatuses: ['1'],
  }
  await compareSku(params).then(() => {
    isSkuCompareReady.value = true;
  }).catch(e => {
    console.error(e);
  });
}
async function loadOrders(arg?:number) {
  if(arg === 1) {
    ipagination.value.current = 1;
    clearOrderSelection();
    selectedOrdersWithStock.value = [];
  }
  const params = getQueryParams();
  orderList.value = [];
  makeShippingDisabled.value = true;
  makeShippingLoading.value = false;
  makePurchaseDisabled.value = true;
  makePurchaseLoading.value = false;
  makeCompleteDisabled.value = true;
  makeCompleteLoading.value = false;
  setLoading(true);
  await defHttp.get({url : Api.getOrderStatusByShop, params})
    .then(async (res) => {
      orderList.value = res.records;
      total.value = res.total;
      page.value = res.current;
      pageSize.value = res.size;
      tableRef.value.setPagination({
        current: page.value,
        pageSize: pageSize.value,
        total: total.value,
      });
      const orderIds = orderList.value.map(order => order.id);
      if (orderIds.length) await loadOrderEstimations({orderIds, clientID: client.value!.id});
    })
    .catch(e => {
      console.error(e);
    })
    .finally(() => {
      setLoading(false)
    });
}
async function loadOrderEstimations(params: {orderIds: string[], clientID: string}) {
  await defHttp.get({url: Api.getOrderEstimations, params})
    .then(res => {
      const estimations = res.reduce((acc, estimation) => {
        acc[estimation.orderId] = estimation
        return acc
      }, {})
      orderList.value = orderList.value.map(order => {
        if(estimations.hasOwnProperty(order.id)) {
          order.shippingEstimation = estimations[order.id].shippingEstimation;
          order.purchaseEstimation = estimations[order.id].purchaseEstimation || 0;
        } else {
          order.shippingEstimation = 0;
          order.purchaseEstimation = 0;
        }
        return order;
      });
    })
}
function showPaginationTotal(total: number, range: [number, number]) {
  return range[0] + '-' + range[1] + ' / ' + total;
}
function onSelectChange(selectedRowKeys: (string | number)[], selectionRows: Recordable[]) {
  resetEstimate();
  makeShippingDisabled.value = true;
  makePurchaseDisabled.value = true;
  makeCompleteDisabled.value = true;
  if(selectedRowKeys.length == 0) {
    estimation.value = [];
    copyDisabled.value = true;
    return;
  }
  estimatesReady.value = false;
  copyDisabled.value = false;
  if(isCopyMode.value) {
    estimatesReady.value = true;
    return;
  }
  // deactivate undesired checked keys and buttons
  let uncheckableRowKeys:any[] = [];
  let shippingInvoiceAvailable = true;
  let purchaseInvoiceAvailable = true;
  for(let row of selectionRows){
    if(['-1','1','2'].indexOf(row.shippingAvailable) > -1 && ['-1', '1', '2'].indexOf(row.purchaseAvailable) > -1) {
      uncheckableRowKeys.push(row.id);
    }
    if(['-1','1','2'].indexOf(row.shippingAvailable) > -1)
      shippingInvoiceAvailable = false;
    if(['-1', '1', '2'].indexOf(row.purchaseAvailable) > -1)
      purchaseInvoiceAvailable = false;
    if(row.productAvailable == '1') {// product already in stock
      purchaseInvoiceAvailable = false;
      if(!selectedOrdersWithStock.value.includes(row.id))
        selectedOrdersWithStock.value.push(row.id);
    }
  }
  for(let idx of uncheckableRowKeys) {
    let index = selectedRowKeys.indexOf(idx);
    selectedRowKeys.splice(index, 1);
  }
  if (!selectedRowKeys.length) {
    estimatesReady.value = true;
    return;
  }
  let param = {
    clientID: client.value!.id,
    orderIds: [...selectedRowKeys],
    type: "preshipping",
  };
  estimates.schedule(async (current) => {
    try {
      const result = await defHttp.post({url: Api.completeFeesEstimation, params: param});
      if (!current()) return;
      estimation.value = Object.values(result);
      makeShippingDisabled.value = !shippingInvoiceAvailable;
      makePurchaseDisabled.value = !purchaseInvoiceAvailable;
      makeCompleteDisabled.value = canIgnoreStock.value
        ? !shippingInvoiceAvailable
        : !(shippingInvoiceAvailable && purchaseInvoiceAvailable);
    } finally {
      if (current()) estimatesReady.value = true;
    }
  });
}
function getShopName(shopId: string) {
  for(let shopDict of shopList.value) {
    if(shopDict.value == shopId) {
      return shopDict.label;
    }
  }
}
function getCheckboxProps(record: Recordable) {
  // -1 : unavailable, 0 : available, 1 : invoiced, 2 : paid
  if(isCopyMode.value) {
    return { disabled: false };
  }
  if ((['-1','1','2'].indexOf(record.shippingAvailable) > -1 && ['-1', '1', '2'].indexOf(record.purchaseAvailable) > -1) || record.hasDesyncedSku === 1) {
    return { disabled: true };
  } else {
    return { disabled: false };
  }
}
function getPeriod() {
  let tmpStart = dayjs(getSelectRows()[0].orderTime);
  let start = getSelectRows()[0].orderTime.slice(0, -9);
  let tmpEnd = dayjs(getSelectRows()[0].orderTime);
  let end = getSelectRows()[0].orderTime.slice(0, -9);
  for(let order of getSelectRows()) {
    if(dayjs(order.orderTime).isBefore(tmpStart)) {
      tmpStart = dayjs(order.orderTime);
      start = order.orderTime.slice(0, -9);
    }
    if(dayjs(order.orderTime).isAfter(tmpEnd)) {
      tmpEnd = dayjs(order.orderTime);
      end = order.orderTime.slice(0, -9);
    }
  }
  end = dayjs(end).add(1, 'days').format('YYYY-MM-DD').toString();
  return {
    start: start,
    end: end,
  }
}
function makeManualShippingInvoice() {
  const period = getPeriod();
  const params: ManualInvoiceParam = {
    clientID: client.value!.id,
    invoiceEntityId: formState.invoiceEntityId,
    orderIds: getSelectRowKeys(),
    type: InvoicingMethod.PRESHIPPING,
    start: period.start,
    end: period.end,
  };
  shopDisabled.value = true;
  searchDisabled.value = true;
  makeShippingDisabled.value = true;
  makePurchaseDisabled.value = true;
  makeCompleteDisabled.value = true;
  setLoading(true);
  makeShippingLoading.value = true;
  defHttp.post({url: Api.makeManualShippingInvoice, params})
    .then(res => {
      createMessage.success(t('sys.invoice.success'));

      const filename = res.filename;
      const code = res.invoiceCode;
      downloadInvoice(code, filename);
      downloadDetailFile(code);
      editInvoiceOrdersRemark(code, InvoicingMethod.PRESHIPPING);
    })
    .catch(e => {
      console.error(e);
    })
    .finally(() => {
      clearOrderSelection();
      shopDisabled.value = false;
      searchDisabled.value = false;
      loadOrders(1);
      makeShippingLoading.value = false;
    });
}
function makeManualPurchaseInvoice() {
  const period = getPeriod();
  const params: ManualInvoiceParam = {
    clientID: client.value!.id,
    invoiceEntityId: formState.invoiceEntityId,
    orderIds: getSelectRowKeys(),
    type: InvoicingMethod.PRESHIPPING,
    start: period.start,
    end: period.end,
  };
  shopDisabled.value = true;
  searchDisabled.value = true;
  makeShippingDisabled.value = true;
  makePurchaseDisabled.value = true;
  makeCompleteDisabled.value = true;
  setLoading(true);
  makePurchaseLoading.value = true;
  defHttp.post({url: Api.makeManualPurchaseInvoice, params})
    .then(res => {
      createMessage.success("Orders have been invoiced successfully");

      const filename = res.filename;
      const code = res.invoiceCode;
      downloadInvoice(code, filename);
      editInvoiceOrdersRemark(code, InvoicingMethod.PRESHIPPING);
    })
    .catch(e => {
      console.error(e);
    })
    .finally(() => {
      clearOrderSelection();
      shopDisabled.value = false;
      searchDisabled.value = false;
      loadOrders(1);
      makePurchaseLoading.value = false;
    });
}
function makeCompleteManualInvoice() {
  const period = getPeriod();
  let params: ManualInvoiceParam = {
    clientID: client.value!.id,
    invoiceEntityId: formState.invoiceEntityId,
    orderIds: getSelectRowKeys(),
    type: InvoicingMethod.PRESHIPPING,
    start: period.start,
    end: period.end,
  };
  if(canIgnoreStock.value && selectedOrdersWithStock.value.length > 0) {
    params.ordersWithStock = selectedOrdersWithStock.value;
  }
  shopDisabled.value = true;
  searchDisabled.value = true;
  makeShippingDisabled.value = true;
  makePurchaseDisabled.value = true;
  makeCompleteDisabled.value = true;
  setLoading(true);
  makeCompleteLoading.value = true;
  defHttp.post({url: Api.makeCompleteManualInvoice, params})
    .then((res:Response<InvoiceMetaData, Response<string, string>[]>) => {
      createMessage.success("Orders have been invoiced successfully");
      const filename = res.data.filename;
      const code = res.data.invoiceCode;
      downloadInvoice(code, filename);
      downloadDetailFile(code);
      editInvoiceOrdersRemark(code, InvoicingMethod.PRESHIPPING);
    })
    .catch(e => {
      console.error(e);
    })
    .finally(() => {
      clearOrderSelection();
      shopDisabled.value = false;
      searchDisabled.value = false;
      loadOrders();
      makeCompleteLoading.value = false;
    });
}
function downloadInvoice(invoiceNumber: string, invoiceFilename: string) {
  const filename = invoiceFilename.slice(0, -4) + 'pdf';
  const param = {invoiceNumber};
  downloadFile(Api.downloadPdf, filename, param).then(() => {
    createMessage.info("Download successful.")
  }).catch(e => {
    console.error(`Download invoice fail : ${e}`);
  });
}
function downloadDetailFile(invoiceNumber: string) {
  const invoiceEntityName = selectedInvoiceEntity.value?.invoiceEntity || '';
  const param =
    {
      invoiceNumber: invoiceNumber,
      invoiceEntityId: formState.invoiceEntityId,
      invoiceEntity: invoiceEntityName,
      internalCode: client.value!.internalCode
    }
  let now = dayjs().format("YYYYMMDD");
  let detailFilename = client.value?.internalCode + "_(" + invoiceEntityName + ")_" + invoiceNumber + '_Invoice_calculation_details_' + now + '.xlsx';
  downloadFile(Api.downloadInvoiceDetail, detailFilename, param).then(() => {
    createMessage.info("Download successful.")
  }).catch(e => {
    console.error(`Download invoice detail fail : ${e}`);
  });
}
function editInvoiceOrdersRemark(invoiceNumber:string, invoicingMethod: InvoicingMethod | null) {
  editOrdersRemark({invoiceNumber, invoicingMethod}).then((res) => {
    if(Object.keys(res.failures).length > 0) {
      createMessage.error(`Error while writing invoice number in orders on Mabang: ${res.mabangResponses.failures}`);
    }
  });
}
function startGuide() {
  intro().
  setOptions({
    steps: [
      {
        title: 'Invoicing guide',
        intro: `Hello <b>${client.value!.firstName}</b>!👋<br/> Here is a guide to help you invoice your orders.`,
      },
      {
        title: 'First step',
        element: <HTMLElement> document.querySelector(`#shop-search`)!,
        intro: 'First select the shop(s) you want to invoice.',
      },
      {
        title: 'List of orders to invoice',
        element: <HTMLElement> document.querySelector(`#orders-list-table`)!,
        intro: 'Orders that are available to be invoiced will be listed here.<br/> It may take a few seconds to load the orders, so be patient ;).',
      },
      {
        title: 'Estimation of fees',
        element: <HTMLElement> document.querySelector(`.cardGridContainer`)!,
        intro: 'Fees estimation for the selected orders will be displayed here.',
      },
    ],
  })
    .start();
  localStorage.clientInvoicingGuideWatched = 'true';
}
function openHelpModal() {
  openModal(true, { })
}
const handleFilterSelectChange = (e, setSelectedKeys) => {
  setSelectedKeys(e ? [e] : [])
}
const handleSearch = (selectedKeys, _confirm, dataIndex) => {
  // confirm();
  state.searchText = selectedKeys;
  state.searchedColumn = dataIndex;
  loadOrders(1);
};
const handleReset = (clearFilters) => {
  clearFilters({ confirm: true });
  formState.shippingAvailable = [];
  formState.purchaseAvailable = [];
  formState.productAvailable = [];
};
function handleChangeCopyMode(v: boolean) {
  isCopyMode.value = v;
  clipboardRef.value = '';
  clearOrderSelection();
}
function handleCopyOrderNumbers() {
  const selectedRows = getSelectRows();
  clipboardRef.value = selectedRows.map(row => row.platformOrderNumber).join(',');
  if(unref(copiedRef)) {
    createMessage.warning(t('component.copy.success'));
  }
}
function handleCopy(text: string) {
  clipboardRef.value = text;
  if(unref(copiedRef)) {
    createMessage.warning(t('component.copy.success'));
  }
}
</script>
<style lang="less">
@geekBlue: #1d39c4;
@geekBlueBg : #F0F5FF;
@lightGeekBlue : lighten(@geekBlue, 15%);
@balancePositive : #5cc290;
@volcano: #c73333;

.ant-btn-primary,.ant-pagination.mini .ant-pagination-item-active {
  border-color: @geekBlue !important;
  background-color: @geekBlue !important;
  color: @geekBlueBg !important;
  &:hover {
    background-color: @lightGeekBlue !important;
    border-color: @lightGeekBlue !important;
  }
}
.ant-checkbox-disabled .ant-checkbox-inner{
  background-color: fade(@error-color, 10%);
  border-color: @error-color!important;
}
.ant-tag {
  border-radius: 1em;
  &.num-tag {
    font-size: 1em;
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
  min-height: 170px;
  .fee-card {
    min-height: 170px;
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
.ant-card-loading-content {
  min-height: 170px;
}
.ant-skeleton.ant-skeleton-active{
  min-height: 171.33px;
}
</style>
