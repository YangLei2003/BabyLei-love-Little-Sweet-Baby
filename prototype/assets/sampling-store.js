(function () {
  'use strict';

  var STORE_KEY = 'jplims_sampling_prototype_v3';
  var MEMORY_KEY = 'jplims_sampling_form_memory_v1';
  var SEED_VERSION = 3;

  var STATUS = {
    draft: {
      key: 'draft',
      label: '草稿',
      tone: 'neutral',
      tab: 'pending',
      hint: '未提交，可编辑或删除',
    },
    returned: {
      key: 'returned',
      label: '已退回',
      tone: 'danger',
      tab: 'pending',
      hint: '接样退回，可修改后重新提交',
    },
    pending: {
      key: 'pending',
      label: '待接样',
      tone: 'primary',
      tab: 'processed',
      hint: '已发号，等待接样员接收',
    },
    received: {
      key: 'received',
      label: '已接样',
      tone: 'success',
      tab: 'processed',
      hint: '接样完成，本页只读',
    },
  };

  var AREAS = ['采矿场', '选矿厂', '尾矿库', '化验室'];
  var LINES = ['1号生产线', '2号生产线', '3号生产线'];
  var DOMAINS = ['环境监测', '选矿生产', '地质勘探', '固废鉴别', '产品销售'];
  var CATEGORIES = [
    '铜硫组',
    '多元素分析',
    '粒度及浓度检测',
    '重金属检测',
    '常规理化指标',
  ];

  var AREA_WORKSHOPS = {
    采矿场: [
      '采矿车间 / 取样一班',
      '采矿车间 / 取样四班',
      '采矿车间 / 综合组',
    ],
    选矿厂: [
      '磨浮车间 / 取样二班',
      '磨浮车间 / 取样三班',
      '精矿车间 / 取样四班',
    ],
    尾矿库: ['尾矿车间 / 综合组', '尾矿车间 / 尾矿班'],
    化验室: ['制样班 / 综合组', '化验室 / 检测班'],
  };

  var USERS = [
    '李水香',
    '刘雅飞',
    '吴建涛',
    '祝寿根',
    '徐小芳',
    '周兴明',
    '祝启航',
  ];

  var OPTIONAL_FIELDS = [
    {
      key: 'sampleType',
      label: '样品类型',
      type: 'chips',
      options: ['固体', '液体', '气体'],
    },
    {
      key: 'sampleMethod',
      label: '采样方法',
      type: 'text',
      placeholder: '如：五点取样、瞬时采样',
    },
    {
      key: 'weight',
      label: '重量及单位',
      type: 'text',
      placeholder: '如：2 kg',
    },
    {
      key: 'priority',
      label: '优先级',
      type: 'chips',
      options: ['紧急', '常规'],
    },
    {
      key: 'storage',
      label: '保存条件',
      type: 'text',
      placeholder: '如：常温避光、4℃冷藏',
    },
    {
      key: 'processStage',
      label: '工艺环节',
      type: 'text',
      placeholder: '如：磨浮、脱水、包装',
    },
    {
      key: 'requirement',
      label: '检测要求',
      type: 'textarea',
      placeholder: '填写本次检测或留存要求',
    },
  ];

  var DOMAIN_FIELDS = {
    环境监测: [
      { key: 'lnglat', label: '经纬度', type: 'text', placeholder: '经度, 纬度' },
      { key: 'weather', label: '气象条件', type: 'text', placeholder: '天气、温度、风向' },
      { key: 'medium', label: '水/气/土类型', type: 'chips', options: ['地表水', '地下水', '废水', '废气', '土壤'] },
      { key: 'pointName', label: '采样点位', type: 'text', placeholder: '如：MW-03 监测井' },
      { key: 'environment', label: '采样环境', type: 'text', placeholder: '如：尾矿库坝前' },
      { key: 'container', label: '容器类型', type: 'chips', options: ['棕色玻璃瓶', '聚乙烯瓶', '气袋', '采样袋'] },
      { key: 'preservative', label: '保存剂', type: 'text', placeholder: '如：硝酸、无' },
    ],
    选矿生产: [
      { key: 'area', label: '采样区域', type: 'readonly' },
      { key: 'workshop', label: '车间/工段/班组', type: 'readonly' },
      { key: 'line', label: '生产线', type: 'readonly' },
      { key: 'pointName', label: '采样点', type: 'readonly' },
    ],
    地质勘探: [
      { key: 'mineCoord', label: '矿区坐标', type: 'text', placeholder: '如：X=..., Y=...' },
      { key: 'holeNo', label: '钻孔号', type: 'text', placeholder: '如：ZK-1203' },
      { key: 'rock', label: '岩性', type: 'text', placeholder: '如：花岗闪长岩' },
      { key: 'depth', label: '深度起止', type: 'text', placeholder: '如：120.5–123.0 m' },
      { key: 'sampleState', label: '样品状态', type: 'chips', options: ['岩芯', '岩屑', '粉末', '块样'] },
      { key: 'deliveryNo', label: '送样单号', type: 'text', placeholder: '如：YS-20261207-01' },
    ],
    固废鉴别: [
      { key: 'wasteSource', label: '固废来源/产生工序', type: 'text', placeholder: '如：尾矿脱水工序' },
      { key: 'samplePosition', label: '取样位置', type: 'text', placeholder: '如：尾矿库坝前' },
      { key: 'sampleState', label: '样品状态', type: 'chips', options: ['块状', '粉状', '泥状', '混合'] },
      { key: 'projectUnit', label: '项目名称/委托单位', type: 'text', placeholder: '项目或委托单位名称' },
    ],
    产品销售: [
      { key: 'productName', label: '产品名称/牌号', type: 'text', placeholder: '如：铜精矿 Cu 20%' },
      { key: 'contractNo', label: '合同号', type: 'text', placeholder: '如：HT-2026-1207' },
      { key: 'customer', label: '客户/收货单位', type: 'text', placeholder: '收货单位名称' },
      { key: 'vehicleNo', label: '车/船号', type: 'text', placeholder: '如：赣A·12345' },
      { key: 'settlementBatch', label: '结算批次号', type: 'text', placeholder: '结算批次号' },
      { key: 'samplingPlace', label: '取样地点', type: 'text', placeholder: '如：精矿仓 3 号位' },
    ],
  };

  var TEST_CATALOG = [
    {
      id: 'au',
      category: '金银分析',
      name: '金',
      methods: [
        { id: 'au-fire', name: '火试金-重量法', basis: 'GB/T 3884.1-2012', labDept: '贵金属检测室' },
        { id: 'au-aas', name: '火焰原子吸收法', basis: 'GB/T 3884.2-2012', labDept: '贵金属检测室' },
      ],
    },
    {
      id: 'ag',
      category: '金银分析',
      name: '银',
      methods: [
        { id: 'ag-fire', name: '火试金-重量法', basis: 'GB/T 3884.2-2012', labDept: '贵金属检测室' },
      ],
    },
    {
      id: 'cu',
      category: '铜硫分析',
      name: '铜',
      methods: [
        { id: 'cu-iod', name: '碘量法', basis: 'GB/T 3884.1-2012', labDept: '铜硫检测室' },
        { id: 'cu-icp', name: 'ICP-OES', basis: 'GB/T 3884.3-2012', labDept: '铜硫检测室' },
      ],
    },
    {
      id: 's',
      category: '铜硫分析',
      name: '硫',
      methods: [
        { id: 's-comb', name: '燃烧中和法', basis: 'GB/T 3884.3-2012', labDept: '铜硫检测室' },
      ],
    },
    {
      id: 'fe',
      category: '铜硫分析',
      name: '铁',
      methods: [
        { id: 'fe-titration', name: '重铬酸钾滴定法', basis: 'GB/T 6730.5-2016', labDept: '岩矿检测室' },
      ],
    },
    {
      id: 'size',
      category: '粒度检测',
      name: '粒度',
      methods: [
        { id: 'size-laser', name: '激光粒度法', basis: 'GB/T 19077-2016', labDept: '铜硫检测室' },
      ],
    },
    {
      id: 'moisture',
      category: '粒度检测',
      name: '水分',
      methods: [
        { id: 'moisture-oven', name: '烘干法', basis: 'GB/T 6284-2016', labDept: '常规检测室' },
      ],
    },
    {
      id: 'ph',
      category: '环境水质',
      name: 'pH',
      methods: [
        { id: 'ph-electrode', name: '玻璃电极法', basis: 'HJ 1147-2020', labDept: '环境检测室' },
      ],
    },
    {
      id: 'as',
      category: '环境水质',
      name: '砷',
      methods: [
        { id: 'as-afs', name: '原子荧光法', basis: 'HJ 694-2014', labDept: '环境检测室' },
      ],
    },
    {
      id: 'heavy-metal',
      category: '环境水质',
      name: '重金属',
      methods: [
        { id: 'heavy-icpms', name: 'ICP-MS', basis: 'HJ 700-2014', labDept: '环境检测室' },
      ],
    },
    {
      id: 'leaching',
      category: '固废浸出',
      name: '浸出毒性',
      methods: [
        { id: 'leaching-hj557', name: '硫酸硝酸法', basis: 'HJ 557-2010', labDept: '环境检测室' },
      ],
    },
    {
      id: 'pb',
      category: '固废浸出',
      name: '铅',
      methods: [
        { id: 'pb-icpms', name: 'ICP-MS', basis: 'HJ 766-2015', labDept: '环境检测室' },
      ],
    },
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function pad(value, size) {
    var text = String(value);
    while (text.length < size) {
      text = '0' + text;
    }
    return text;
  }

  function nowString(date) {
    var d = date || new Date();
    return (
      d.getFullYear() +
      '-' +
      pad(d.getMonth() + 1, 2) +
      '-' +
      pad(d.getDate(), 2) +
      ' ' +
      pad(d.getHours(), 2) +
      ':' +
      pad(d.getMinutes(), 2)
    );
  }

  function minuteString(date) {
    return nowString(date).replace(' ', 'T');
  }

  function uid(prefix) {
    return (
      (prefix || 'id') +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 7)
    );
  }

  function methodToItem(item, method) {
    return {
      catalogId: item.id,
      category: item.category,
      name: item.name,
      method: method.name,
      basis: method.basis,
      labDept: method.labDept,
    };
  }

  function findCatalogItem(id) {
    for (var i = 0; i < TEST_CATALOG.length; i += 1) {
      if (TEST_CATALOG[i].id === id) {
        return TEST_CATALOG[i];
      }
    }
    return null;
  }

  function findMethod(itemId, methodId) {
    var item = findCatalogItem(itemId);
    if (!item) {
      return null;
    }
    for (var i = 0; i < item.methods.length; i += 1) {
      if (item.methods[i].id === methodId) {
        return item.methods[i];
      }
    }
    return null;
  }

  function catalogItem(catalogId, methodId) {
    var item = findCatalogItem(catalogId);
    var method = findMethod(catalogId, methodId);
    if (!item || !method) {
      return null;
    }
    return methodToItem(item, method);
  }

  function fieldConfigFrom(keys) {
    var config = {};
    (keys || []).forEach(function (entry) {
      config[entry.key] = {
        show: true,
        required: !!entry.required,
      };
    });
    return config;
  }

  var seed = {
    seedVersion: SEED_VERSION,
    nextSeq: 20,
    usage: {
      point: {},
      template: {},
      item: {},
    },
    points: [
      {
        id: 'pt-1',
        code: 'CYD-001',
        name: '1号采场东帮',
        area: '采矿场',
        workshop: '采矿车间 / 取样一班',
        line: '1号生产线',
        sampleName: '原矿',
        sampleType: '固体',
        method: '五点取样',
        weight: '2 kg',
        priority: '高',
        storage: '常温避光',
        remark: '采场东帮固定取样点',
        status: 'enabled',
        authorizedUsers: ['李水香', '刘雅飞', '吴建涛'],
        updatedAt: '2026-12-07 08:40',
      },
      {
        id: 'pt-2',
        code: 'CYD-002',
        name: '1号皮带',
        area: '选矿厂',
        workshop: '磨浮车间 / 取样二班',
        line: '1号生产线',
        sampleName: '铜精矿',
        sampleType: '固体',
        method: '皮带全断面取样',
        weight: '1.5 kg',
        priority: '高',
        storage: '常温避光',
        remark: '磨浮铜精矿皮带取样点',
        status: 'enabled',
        authorizedUsers: ['李水香', '刘雅飞'],
        updatedAt: '2026-12-07 08:35',
      },
      {
        id: 'pt-3',
        code: 'CYD-003',
        name: '2号球磨排矿',
        area: '选矿厂',
        workshop: '磨浮车间 / 取样三班',
        line: '2号生产线',
        sampleName: '尾矿',
        sampleType: '固体',
        method: '截取法',
        weight: '1 kg',
        priority: '中',
        storage: '常温',
        remark: '2号球磨排矿口',
        status: 'enabled',
        authorizedUsers: ['吴建涛', '祝寿根'],
        updatedAt: '2026-12-06 16:10',
      },
      {
        id: 'pt-4',
        code: 'CYD-004',
        name: '尾矿库坝前',
        area: '尾矿库',
        workshop: '尾矿车间 / 综合组',
        line: '3号生产线',
        sampleName: '尾矿',
        sampleType: '固体',
        method: '多点混合取样',
        weight: '2 kg',
        priority: '中',
        storage: '常温',
        remark: '坝前沉积滩取样点',
        status: 'enabled',
        authorizedUsers: ['徐小芳', '李水香'],
        updatedAt: '2026-12-06 14:25',
      },
      {
        id: 'pt-5',
        code: 'CYD-005',
        name: '样品制备间',
        area: '化验室',
        workshop: '制样班 / 综合组',
        line: '1号生产线',
        sampleName: '试样',
        sampleType: '固体',
        method: '缩分取样',
        weight: '500 g',
        priority: '低',
        storage: '干燥器保存',
        remark: '制样间留样点',
        status: 'enabled',
        authorizedUsers: ['周兴明', '徐小芳'],
        updatedAt: '2026-12-05 11:20',
      },
      {
        id: 'pt-6',
        code: 'CYD-006',
        name: '2号采场西帮',
        area: '采矿场',
        workshop: '采矿车间 / 取样四班',
        line: '2号生产线',
        sampleName: '原矿',
        sampleType: '固体',
        method: '五点取样',
        weight: '2 kg',
        priority: '中',
        storage: '常温避光',
        remark: '西帮爆破后临时取样点',
        status: 'enabled',
        authorizedUsers: ['祝寿根'],
        updatedAt: '2026-12-04 09:45',
      },
      {
        id: 'pt-7',
        code: 'CYD-007',
        name: '旧选矿厂取样点',
        area: '选矿厂',
        workshop: '磨浮车间 / 取样二班',
        line: '2号生产线',
        sampleName: '原矿',
        sampleType: '固体',
        method: '人工取样',
        weight: '1 kg',
        priority: '低',
        storage: '常温',
        remark: '旧流程点位，已停用，不参与登记。',
        status: 'disabled',
        authorizedUsers: [],
        updatedAt: '2026-12-01 10:20',
      },
    ],
    templates: [
      {
        id: 'tpl-1',
        code: 'TPL-XK-001',
        name: '选二铜精矿-多元素分析',
        domain: '选矿生产',
        category: '铜硫组',
        defaultSample: '铜精矿',
        defaultSampleType: '固体',
        defaultSampleMethod: '皮带全断面取样',
        defaultWeight: '1.5',
        defaultWeightUnit: 'kg',
        defaultPriority: '常规',
        defaultStorage: '常温避光',
        defaultProcessStage: '磨浮',
        defaultQty: 1,
        defaultLabDept: '铜硫检测室',
        pointIds: ['pt-2', 'pt-3'],
        enabled: true,
        items: [
          {
            catalogId: 'cu',
            category: '铜硫分析',
            name: '铜',
            method: '碘量法',
            basis: 'GB/T 3884.1-2012',
            labDept: '铜硫检测室',
          },
          {
            catalogId: 's',
            category: '铜硫分析',
            name: '硫',
            method: '燃烧中和法',
            basis: 'GB/T 3884.3-2012',
            labDept: '铜硫检测室',
          },
          {
            catalogId: 'au',
            category: '金银分析',
            name: '金',
            method: '火试金-重量法',
            basis: 'GB/T 3884.1-2012',
            labDept: '贵金属检测室',
          },
        ],
        optionalConfig: fieldConfigFrom([
          { key: 'sampleType' },
          { key: 'sampleMethod' },
          { key: 'weight' },
          { key: 'storage' },
          { key: 'processStage' },
          { key: 'requirement' },
        ]),
        domainConfig: fieldConfigFrom([
          { key: 'area' },
          { key: 'workshop' },
          { key: 'line' },
          { key: 'pointName' },
        ]),
        defaultPhoto: '',
        remark: '选二系列铜精矿常规多元素分析模板。',
        updatedAt: '2026-12-06 16:20',
        updatedBy: '王军宏',
      },
      {
        id: 'tpl-2',
        code: 'TPL-HJ-002',
        name: '尾矿库地下水监测',
        domain: '环境监测',
        category: '重金属检测',
        defaultSample: '地下水',
        defaultSampleType: '液体',
        defaultSampleMethod: '瞬时采样',
        defaultWeight: '500',
        defaultWeightUnit: 'mL',
        defaultPriority: '常规',
        defaultStorage: '4℃冷藏',
        defaultProcessStage: '',
        defaultQty: 1,
        defaultLabDept: '环境检测室',
        pointIds: [],
        enabled: true,
        items: [
          {
            catalogId: 'ph',
            category: '环境水质',
            name: 'pH',
            method: '玻璃电极法',
            basis: 'HJ 1147-2020',
            labDept: '环境检测室',
          },
          {
            catalogId: 'as',
            category: '环境水质',
            name: '砷',
            method: '原子荧光法',
            basis: 'HJ 694-2014',
            labDept: '环境检测室',
          },
          {
            catalogId: 'heavy-metal',
            category: '环境水质',
            name: '重金属',
            method: 'ICP-MS',
            basis: 'HJ 700-2014',
            labDept: '环境检测室',
          },
        ],
        optionalConfig: fieldConfigFrom([
          { key: 'sampleType' },
          { key: 'sampleMethod' },
          { key: 'weight' },
          { key: 'storage' },
          { key: 'requirement' },
        ]),
        domainConfig: {
          lnglat: { show: true, required: false },
          weather: { show: true, required: true },
          medium: { show: true, required: true },
          pointName: { show: true, required: true },
          environment: { show: true, required: false },
          container: { show: true, required: true },
          preservative: { show: true, required: false },
        },
        defaultPhoto: '',
        remark: '尾矿库地下水例行监测模板，气象条件和容器类型必填。',
        updatedAt: '2026-12-06 10:05',
        updatedBy: '胡棱华',
      },
      {
        id: 'tpl-3',
        code: 'TPL-DZ-003',
        name: '钻孔岩芯全分析',
        domain: '地质勘探',
        category: '常规理化指标',
        defaultSample: '岩芯',
        defaultSampleType: '固体',
        defaultSampleMethod: '岩芯劈样',
        defaultQty: 1,
        defaultLabDept: '岩矿检测室',
        pointIds: [],
        enabled: true,
        items: [
          {
            catalogId: 'cu',
            category: '铜硫分析',
            name: '铜',
            method: '碘量法',
            basis: 'GB/T 3884.1-2012',
            labDept: '铜硫检测室',
          },
          {
            catalogId: 'fe',
            category: '铜硫分析',
            name: '铁',
            method: '重铬酸钾滴定法',
            basis: 'GB/T 6730.5-2016',
            labDept: '岩矿检测室',
          },
        ],
        optionalConfig: fieldConfigFrom([
          { key: 'sampleType' },
          { key: 'sampleMethod' },
          { key: 'weight' },
          { key: 'storage' },
          { key: 'requirement' },
        ]),
        domainConfig: {
          mineCoord: { show: true, required: false },
          holeNo: { show: true, required: true },
          rock: { show: true, required: false },
          depth: { show: true, required: true },
          sampleState: { show: true, required: false },
          deliveryNo: { show: true, required: false },
        },
        defaultPhoto: '',
        remark: '地质钻孔岩芯编录后送检模板。',
        updatedAt: '2026-12-05 15:40',
        updatedBy: '王军宏',
      },
      {
        id: 'tpl-4',
        code: 'TPL-CP-004',
        name: '铜精矿销售批次',
        domain: '产品销售',
        category: '粒度及浓度检测',
        defaultSample: '铜精矿',
        defaultSampleType: '固体',
        defaultSampleMethod: '皮带全断面取样',
        defaultQty: 1,
        defaultLabDept: '铜硫检测室',
        pointIds: ['pt-2'],
        enabled: true,
        items: [
          {
            catalogId: 'cu',
            category: '铜硫分析',
            name: '铜',
            method: '碘量法',
            basis: 'GB/T 3884.1-2012',
            labDept: '铜硫检测室',
          },
          {
            catalogId: 'moisture',
            category: '粒度检测',
            name: '水分',
            method: '烘干法',
            basis: 'GB/T 6284-2016',
            labDept: '常规检测室',
          },
        ],
        optionalConfig: fieldConfigFrom([
          { key: 'sampleType' },
          { key: 'sampleMethod' },
          { key: 'weight' },
          { key: 'storage' },
          { key: 'requirement' },
        ]),
        domainConfig: {
          productName: { show: true, required: true },
          contractNo: { show: true, required: true },
          customer: { show: true, required: true },
          vehicleNo: { show: true, required: false },
          settlementBatch: { show: true, required: false },
          samplingPlace: { show: true, required: true },
        },
        defaultPhoto: '',
        remark: '精矿销售装车批次取样模板。',
        updatedAt: '2026-12-04 17:15',
        updatedBy: '王军宏',
      },
      {
        id: 'tpl-5',
        code: 'TPL-GF-005',
        name: '尾矿固废浸出毒性',
        domain: '固废鉴别',
        category: '重金属检测',
        defaultSample: '尾矿固废',
        defaultSampleType: '固体',
        defaultSampleMethod: '多点混合取样',
        defaultQty: 1,
        defaultLabDept: '环境检测室',
        pointIds: [],
        enabled: true,
        items: [
          {
            catalogId: 'leaching',
            category: '固废浸出',
            name: '浸出毒性',
            method: '硫酸硝酸法',
            basis: 'HJ 557-2010',
            labDept: '环境检测室',
          },
          {
            catalogId: 'pb',
            category: '固废浸出',
            name: '铅',
            method: 'ICP-MS',
            basis: 'HJ 766-2015',
            labDept: '环境检测室',
          },
        ],
        optionalConfig: fieldConfigFrom([
          { key: 'sampleType' },
          { key: 'sampleMethod' },
          { key: 'weight' },
          { key: 'storage' },
          { key: 'requirement' },
        ]),
        domainConfig: {
          wasteSource: { show: true, required: true },
          samplePosition: { show: true, required: true },
          sampleState: { show: true, required: false },
          projectUnit: { show: true, required: false },
        },
        defaultPhoto: '',
        remark: '尾矿固废属性鉴别浸出毒性模板。',
        updatedAt: '2026-12-04 11:30',
        updatedBy: '胡棱华',
      },
      {
        id: 'tpl-6',
        code: 'TPL-XK-006',
        name: '原矿皮带常规检测',
        domain: '选矿生产',
        category: '常规理化指标',
        defaultSample: '原矿',
        defaultSampleType: '固体',
        defaultSampleMethod: '五点取样',
        defaultQty: 1,
        defaultLabDept: '铜硫检测室',
        pointIds: ['pt-1', 'pt-6'],
        enabled: false,
        items: [
          {
            catalogId: 'cu',
            category: '铜硫分析',
            name: '铜',
            method: '碘量法',
            basis: 'GB/T 3884.1-2012',
            labDept: '铜硫检测室',
          },
        ],
        optionalConfig: fieldConfigFrom([
          { key: 'sampleType' },
          { key: 'weight' },
          { key: 'requirement' },
        ]),
        domainConfig: fieldConfigFrom([
          { key: 'area' },
          { key: 'workshop' },
          { key: 'line' },
          { key: 'pointName' },
        ]),
        defaultPhoto: '',
        remark: '停用模板，用于演示启用前必须完成检测项目和采样点配置。',
        updatedAt: '2026-12-03 09:20',
        updatedBy: '王军宏',
      },
    ],
    records: [],
  };

  function makeItems(catalogId, methodId) {
    var item = catalogItem(catalogId, methodId);
    return item ? [item] : [];
  }

  function historyEntry(label, at, by, note, tone) {
    return {
      label: label,
      at: at,
      by: by,
      note: note || '',
      tone: tone || 'neutral',
    };
  }

  function makeRecord(data) {
    return Object.assign(
      {
        id: uid('rec'),
        sampleNo: '',
        status: 'draft',
        mode: 'temp',
        methodLabel: '临时登样',
        templateId: '',
        templateName: '',
        domain: '',
        category: '',
        sampleName: '',
        samplingAt: '',
        registeredAt: '',
        registeredBy: '李水香',
        registeredDept: '选矿厂 / 取样二班',
        pointId: '',
        pointName: '',
        area: '',
        workshop: '',
        team: '',
        line: '',
        shift: '',
        labDept: '',
        items: [],
        sampler: '',
        photos: [],
        optionalValues: {},
        domainValues: {},
        templateSnapshot: null,
        processStage: '',
        requirement: '',
        remark: '',
        auto: false,
        history: [],
      },
      data,
    );
  }

  var T = '2026-12-07 ';

  seed.records = [
    makeRecord({
      id: 'rec-draft-1',
      status: 'draft',
      mode: 'template',
      methodLabel: '选二铜精矿-多元素分析',
      templateId: 'tpl-1',
      templateName: '选二铜精矿-多元素分析',
      domain: '选矿生产',
      category: '铜硫组',
      sampleName: '铜精矿',
      samplingAt: T + '10:12',
      registeredAt: T + '10:18',
      registeredBy: '李水香',
      registeredDept: '选矿厂 / 取样二班',
      pointId: 'pt-2',
      pointName: '1号皮带',
      area: '选矿厂',
      workshop: '磨浮车间 / 取样二班',
      team: '取样二班',
      line: '1号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [
        catalogItem('cu', 'cu-iod'),
        catalogItem('s', 's-comb'),
        catalogItem('au', 'au-fire'),
      ],
      sampler: '李水香',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '皮带全断面取样',
        weight: '1.5 kg',
        storage: '常温避光',
        processStage: '磨浮',
      },
      requirement: '按批取样，混匀后四分法缩分。',
      domainValues: {
        line: '1号生产线',
        workshop: '磨浮车间',
        team: '取样二班',
        pointName: '1号皮带',
      },
      history: [
        historyEntry('保存草稿', T + '10:18', '李水香', '生成 1 条草稿，尚未发号'),
      ],
    }),
    makeRecord({
      id: 'rec-draft-2',
      status: 'draft',
      mode: 'template',
      methodLabel: '尾矿库地下水监测',
      templateId: 'tpl-2',
      templateName: '尾矿库地下水监测',
      domain: '环境监测',
      category: '重金属检测',
      sampleName: '地下水',
      samplingAt: T + '09:35',
      registeredAt: T + '09:42',
      registeredBy: '徐小芳',
      registeredDept: '尾矿库 / 综合组',
      pointName: 'MW-03 监测井',
      area: '尾矿库',
      workshop: '尾矿车间 / 综合组',
      line: '',
      shift: '早班',
      labDept: '环境检测室',
      items: [
        catalogItem('ph', 'ph-electrode'),
        catalogItem('as', 'as-afs'),
        catalogItem('heavy-metal', 'heavy-icpms'),
      ],
      sampler: '徐小芳',
      optionalValues: {
        sampleType: '液体',
        sampleMethod: '潜水采样泵',
        weight: '1 L',
        storage: '4℃冷藏',
      },
      domainValues: {
        lnglat: '117.8216, 30.9104',
        weather: '晴，22℃，东南风 2 级',
        medium: '地下水',
        pointName: 'MW-03 监测井',
        environment: '尾矿库坝前',
        container: '棕色玻璃瓶',
        preservative: '硝酸',
      },
      history: [
        historyEntry('保存草稿', T + '09:42', '徐小芳', '环境监测模板草稿，未发号'),
      ],
    }),
    makeRecord({
      id: 'rec-draft-3',
      status: 'draft',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '原矿',
      samplingAt: T + '08:20',
      registeredAt: T + '08:26',
      registeredBy: '刘雅飞',
      registeredDept: '采矿场 / 取样一班',
      pointId: 'pt-1',
      pointName: '1号采场东帮',
      area: '采矿场',
      workshop: '采矿车间 / 取样一班',
      team: '取样一班',
      line: '1号生产线',
      shift: '早班',
      items: [],
      sampler: '刘雅飞',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '五点取样',
        weight: '2 kg',
        priority: '高',
        storage: '常温避光',
      },
      requirement: '',
      domainValues: {},
      history: [
        historyEntry('保存草稿', T + '08:26', '刘雅飞', '临时登记草稿，检测项目待接样补充'),
      ],
    }),
    makeRecord({
      id: 'rec-returned-1',
      status: 'returned',
      sampleNo: 'CY20261206008',
      mode: 'template',
      methodLabel: '钻孔岩芯全分析',
      templateId: 'tpl-3',
      templateName: '钻孔岩芯全分析',
      domain: '地质勘探',
      category: '常规理化指标',
      sampleName: '岩芯',
      samplingAt: '2026-12-06 16:42',
      registeredAt: '2026-12-06 16:50',
      registeredBy: '祝寿根',
      registeredDept: '采矿场 / 取样四班',
      pointName: 'ZK-1203 钻孔',
      area: '采矿场',
      workshop: '采矿车间 / 取样四班',
      line: '',
      shift: '中班',
      labDept: '岩矿检测室',
      items: [
        catalogItem('cu', 'cu-iod'),
        catalogItem('fe', 'fe-titration'),
      ],
      sampler: '祝寿根',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '岩芯劈样',
        weight: '3 kg',
        storage: '常温',
      },
      domainValues: {
        mineCoord: 'X=324501.28, Y=3328790.61',
        holeNo: 'ZK-1203',
        rock: '花岗闪长岩',
        depth: '120.5–123.0 m',
        sampleState: '岩芯',
        deliveryNo: 'YS-20261206-03',
      },
      history: [
        historyEntry('提交', '2026-12-06 16:55', '祝寿根', '生成正式样品编号'),
        historyEntry('接样退回', '2026-12-07 08:10', '周兴明', '钻孔号与送样单不一致，请核对后重新提交', 'danger'),
      ],
    }),
    makeRecord({
      id: 'rec-pending-1',
      status: 'pending',
      sampleNo: 'CY20261207001',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '原矿',
      samplingAt: '2026-12-07 08:05',
      registeredAt: '2026-12-07 08:12',
      registeredBy: '李水香',
      registeredDept: '采矿场 / 取样一班',
      pointId: 'pt-1',
      pointName: '1号采场东帮',
      area: '采矿场',
      workshop: '采矿车间 / 取样一班',
      team: '取样一班',
      line: '1号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [catalogItem('cu', 'cu-iod'), catalogItem('s', 's-comb')],
      sampler: '李水香',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '五点取样',
        weight: '2 kg',
        priority: '高',
        storage: '常温避光',
      },
      history: [
        historyEntry('提交', '2026-12-07 08:12', '李水香', '生成正式样品编号'),
        historyEntry('待接样', '2026-12-07 08:12', '系统', '等待接样员接收'),
      ],
    }),
    makeRecord({
      id: 'rec-pending-2',
      status: 'pending',
      sampleNo: 'CY20261207002',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '原矿',
      samplingAt: '2026-12-07 08:05',
      registeredAt: '2026-12-07 08:12',
      registeredBy: '李水香',
      registeredDept: '采矿场 / 取样一班',
      pointId: 'pt-1',
      pointName: '1号采场东帮',
      area: '采矿场',
      workshop: '采矿车间 / 取样一班',
      team: '取样一班',
      line: '1号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [catalogItem('cu', 'cu-iod'), catalogItem('s', 's-comb')],
      sampler: '李水香',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '五点取样',
        weight: '2 kg',
        priority: '高',
        storage: '常温避光',
      },
      history: [
        historyEntry('提交', '2026-12-07 08:12', '李水香', '生成正式样品编号'),
        historyEntry('待接样', '2026-12-07 08:12', '系统', '等待接样员接收'),
      ],
    }),
    makeRecord({
      id: 'rec-pending-3',
      status: 'pending',
      sampleNo: 'CY20261207003',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '原矿',
      samplingAt: '2026-12-07 08:05',
      registeredAt: '2026-12-07 08:12',
      registeredBy: '李水香',
      registeredDept: '采矿场 / 取样一班',
      pointId: 'pt-1',
      pointName: '1号采场东帮',
      area: '采矿场',
      workshop: '采矿车间 / 取样一班',
      team: '取样一班',
      line: '1号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [catalogItem('cu', 'cu-iod'), catalogItem('s', 's-comb')],
      sampler: '李水香',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '五点取样',
        weight: '2 kg',
        priority: '高',
        storage: '常温避光',
      },
      history: [
        historyEntry('提交', '2026-12-07 08:12', '李水香', '生成正式样品编号'),
        historyEntry('待接样', '2026-12-07 08:12', '系统', '等待接样员接收'),
      ],
    }),
    makeRecord({
      id: 'rec-pending-4',
      status: 'pending',
      sampleNo: 'CY20261207004',
      mode: 'template',
      methodLabel: '选二铜精矿-多元素分析',
      templateId: 'tpl-1',
      templateName: '选二铜精矿-多元素分析',
      domain: '选矿生产',
      category: '铜硫组',
      sampleName: '铜精矿',
      samplingAt: '2026-12-07 09:50',
      registeredAt: '2026-12-07 09:58',
      registeredBy: '刘雅飞',
      registeredDept: '选矿厂 / 取样二班',
      pointId: 'pt-2',
      pointName: '1号皮带',
      area: '选矿厂',
      workshop: '磨浮车间 / 取样二班',
      team: '取样二班',
      line: '1号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [
        catalogItem('cu', 'cu-iod'),
        catalogItem('s', 's-comb'),
        catalogItem('au', 'au-fire'),
      ],
      sampler: '刘雅飞',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '皮带全断面取样',
        weight: '1.5 kg',
        storage: '常温避光',
        processStage: '磨浮',
      },
      requirement: '按批取样，混匀后四分法缩分。',
      domainValues: {
        line: '1号生产线',
        workshop: '磨浮车间',
        team: '取样二班',
        pointName: '1号皮带',
      },
      history: [
        historyEntry('提交', '2026-12-07 09:58', '刘雅飞', '生成正式样品编号'),
        historyEntry('待接样', '2026-12-07 09:58', '系统', '等待接样员接收'),
      ],
    }),
    makeRecord({
      id: 'rec-pending-5',
      status: 'pending',
      sampleNo: 'CY20261207005',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '尾矿',
      samplingAt: '2026-12-07 10:25',
      registeredAt: '2026-12-07 10:25',
      registeredBy: '自动登样',
      registeredDept: '尾矿车间 / 综合组',
      pointId: 'pt-4',
      pointName: '尾矿库坝前',
      area: '尾矿库',
      workshop: '尾矿车间 / 综合组',
      team: '综合组',
      line: '3号生产线',
      shift: '早班',
      labDept: '环境检测室',
      items: [catalogItem('leaching', 'leaching-hj557')],
      sampler: '',
      auto: true,
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '多点混合取样',
        weight: '2 kg',
        priority: '中',
        storage: '常温',
      },
      history: [
        historyEntry('自动登样', '2026-12-07 10:25', '自动下样规则', '规则 R-07 自动生成记录'),
        historyEntry('待接样', '2026-12-07 10:25', '系统', '自动记录仅管理员可撤回'),
      ],
    }),
    makeRecord({
      id: 'rec-received-1',
      status: 'received',
      sampleNo: 'CY20261206001',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '原矿',
      samplingAt: '2026-12-06 14:20',
      registeredAt: '2026-12-06 14:26',
      registeredBy: '吴建涛',
      registeredDept: '采矿场 / 取样一班',
      pointId: 'pt-6',
      pointName: '2号采场西帮',
      area: '采矿场',
      workshop: '采矿车间 / 取样四班',
      team: '取样四班',
      line: '2号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [catalogItem('cu', 'cu-iod'), catalogItem('s', 's-comb')],
      sampler: '吴建涛',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '五点取样',
        weight: '2 kg',
        priority: '中',
        storage: '常温避光',
      },
      history: [
        historyEntry('提交', '2026-12-06 14:26', '吴建涛', '生成正式样品编号'),
        historyEntry('已接样', '2026-12-06 15:02', '周兴明', '接样员确认接收'),
      ],
    }),
    makeRecord({
      id: 'rec-received-2',
      status: 'received',
      sampleNo: 'CY20261206002',
      mode: 'template',
      methodLabel: '铜精矿销售批次',
      templateId: 'tpl-4',
      templateName: '铜精矿销售批次',
      domain: '产品销售',
      category: '粒度及浓度检测',
      sampleName: '铜精矿',
      samplingAt: '2026-12-06 15:10',
      registeredAt: '2026-12-06 15:18',
      registeredBy: '徐小芳',
      registeredDept: '选矿厂 / 精矿车间',
      pointId: 'pt-2',
      pointName: '1号皮带',
      area: '选矿厂',
      workshop: '磨浮车间 / 取样二班',
      team: '取样二班',
      line: '1号生产线',
      shift: '早班',
      labDept: '铜硫检测室',
      items: [catalogItem('cu', 'cu-iod'), catalogItem('moisture', 'moisture-oven')],
      sampler: '徐小芳',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '装车取样',
        weight: '1 kg',
        storage: '常温',
      },
      domainValues: {
        productName: '铜精矿 Cu 20%',
        contractNo: 'HT-2026-1201',
        customer: '华东有色贸易有限公司',
        vehicleNo: '赣A·12345',
        settlementBatch: 'JS-20261206-02',
        samplingPlace: '精矿仓 3 号位',
      },
      history: [
        historyEntry('提交', '2026-12-06 15:18', '徐小芳', '生成正式样品编号'),
        historyEntry('已接样', '2026-12-06 16:05', '方张君妮', '接样员确认接收'),
      ],
    }),
    makeRecord({
      id: 'rec-received-3',
      status: 'received',
      sampleNo: 'CY20261205003',
      mode: 'template',
      methodLabel: '尾矿固废浸出毒性',
      templateId: 'tpl-5',
      templateName: '尾矿固废浸出毒性',
      domain: '固废鉴别',
      category: '重金属检测',
      sampleName: '尾矿固废',
      samplingAt: '2026-12-05 20:30',
      registeredAt: '2026-12-05 20:38',
      registeredBy: '徐小芳',
      registeredDept: '尾矿库 / 综合组',
      pointName: '尾矿库坝前',
      area: '尾矿库',
      workshop: '尾矿车间 / 综合组',
      line: '',
      shift: '中班',
      labDept: '环境检测室',
      items: [catalogItem('leaching', 'leaching-hj557'), catalogItem('pb', 'pb-icpms')],
      sampler: '徐小芳',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '多点混合取样',
        weight: '2 kg',
        storage: '常温',
      },
      domainValues: {
        wasteSource: '尾矿脱水工序',
        samplePosition: '尾矿库坝前',
        sampleState: '泥状',
        projectUnit: '尾矿库闭库项目',
      },
      history: [
        historyEntry('提交', '2026-12-05 20:38', '徐小芳', '生成正式样品编号'),
        historyEntry('已接样', '2026-12-06 08:20', '程俊杰', '接样员确认接收'),
      ],
    }),
    makeRecord({
      id: 'rec-received-4',
      status: 'received',
      sampleNo: 'CY20261205001',
      mode: 'temp',
      methodLabel: '临时登样',
      sampleName: '原矿',
      samplingAt: '2026-12-05 07:30',
      registeredAt: '2026-12-05 07:36',
      registeredBy: '祝寿根',
      registeredDept: '采矿场 / 取样四班',
      pointId: 'pt-6',
      pointName: '2号采场西帮',
      area: '采矿场',
      workshop: '采矿车间 / 取样四班',
      team: '取样四班',
      line: '2号生产线',
      shift: '晚班',
      labDept: '铜硫检测室',
      items: [catalogItem('cu', 'cu-iod')],
      sampler: '祝寿根',
      optionalValues: {
        sampleType: '固体',
        sampleMethod: '五点取样',
        weight: '2 kg',
        priority: '中',
        storage: '常温避光',
      },
      history: [
        historyEntry('提交', '2026-12-05 07:36', '祝寿根', '生成正式样品编号'),
        historyEntry('已接样', '2026-12-05 08:15', '袁琦', '接样员确认接收'),
      ],
    }),
  ];

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) {
        return clone(seed);
      }
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.seedVersion !== SEED_VERSION) {
        return clone(seed);
      }
      return parsed;
    } catch (error) {
      return clone(seed);
    }
  }

  var state = loadState();

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (error) {
      /* prototype storage can be unavailable in private mode */
    }
  }

  function getRecord(id) {
    for (var i = 0; i < state.records.length; i += 1) {
      if (state.records[i].id === id) {
        return state.records[i];
      }
    }
    return null;
  }

  function getPoint(id) {
    for (var i = 0; i < state.points.length; i += 1) {
      if (state.points[i].id === id) {
        return state.points[i];
      }
    }
    return null;
  }

  function getTemplate(id) {
    for (var i = 0; i < state.templates.length; i += 1) {
      if (state.templates[i].id === id) {
        return state.templates[i];
      }
    }
    return null;
  }

  function nextSampleNo() {
    var date = new Date();
    var ymd =
      date.getFullYear() +
      pad(date.getMonth() + 1, 2) +
      pad(date.getDate(), 2);
    var seq = state.nextSeq;
    state.nextSeq += 1;
    return 'CY' + ymd + pad(seq, 3);
  }

  function addHistory(record, label, by, note, tone) {
    record.history = record.history || [];
    record.history.push(historyEntry(label, nowString(), by || record.registeredBy, note, tone));
  }

  function createRecords(payload, count, status) {
    var quantity = Math.max(1, Math.floor(Number(count) || 1));
    var created = [];
    for (var i = 0; i < quantity; i += 1) {
      var record = clone(payload);
      record.id = uid('rec');
      record.status = status;
      record.sampleNo = status === 'pending' ? nextSampleNo() : '';
      record.registeredAt = nowString();
      record.history = [];
      record.history.push(
        historyEntry(
          status === 'pending' ? '提交' : '保存草稿',
          record.registeredAt,
          record.registeredBy,
          status === 'pending'
            ? '生成正式样品编号，进入待接样'
            : '生成草稿，尚未发号',
          status === 'pending' ? 'primary' : 'neutral',
        ),
      );
      if (status === 'pending') {
        record.history.push(
          historyEntry('待接样', record.registeredAt, '系统', '等待接样员接收', 'primary'),
        );
      }
      state.records.push(record);
      created.push(record);
    }
    persist();
    return created;
  }

  function updateRecord(id, payload, submit) {
    var record = getRecord(id);
    if (!record || (record.status !== 'draft' && record.status !== 'returned')) {
      return null;
    }
    var statusBefore = record.status;
    Object.keys(payload).forEach(function (key) {
      if (key !== 'id' && key !== 'sampleNo' && key !== 'history') {
        record[key] = clone(payload[key]);
      }
    });
    if (submit) {
      record.status = 'pending';
      if (!record.sampleNo) {
        record.sampleNo = nextSampleNo();
      }
      addHistory(
        record,
        statusBefore === 'returned' ? '重新提交' : '提交',
        record.registeredBy,
        '生成正式样品编号，进入待接样',
        'primary',
      );
      addHistory(record, '待接样', '系统', '等待接样员接收', 'primary');
    } else {
      addHistory(
        record,
        '保存修改',
        record.registeredBy,
        statusBefore === 'returned' ? '已退回记录修改后保存' : '更新草稿内容',
        'neutral',
      );
    }
    persist();
    return record;
  }

  function submitRecords(ids) {
    var changed = [];
    (ids || []).forEach(function (id) {
      var record = getRecord(id);
      if (!record || (record.status !== 'draft' && record.status !== 'returned')) {
        return;
      }
      var statusBefore = record.status;
      record.status = 'pending';
      if (!record.sampleNo) {
        record.sampleNo = nextSampleNo();
      }
      addHistory(
        record,
        statusBefore === 'returned' ? '重新提交' : '提交',
        record.registeredBy,
        '生成正式样品编号，进入待接样',
        'primary',
      );
      addHistory(record, '待接样', '系统', '等待接样员接收', 'primary');
      changed.push(record);
    });
    persist();
    return changed;
  }

  function withdrawRecords(ids) {
    var changed = [];
    (ids || []).forEach(function (id) {
      var record = getRecord(id);
      if (!record || record.status !== 'pending') {
        return;
      }
      record.status = 'draft';
      addHistory(record, '撤回', '管理员', '撤回为草稿，样品编号保留', 'neutral');
      changed.push(record);
    });
    persist();
    return changed;
  }

  function deleteRecords(ids) {
    var idMap = {};
    (ids || []).forEach(function (id) {
      idMap[id] = true;
    });
    var removed = state.records.filter(function (record) {
      return idMap[record.id] && record.status === 'draft';
    });
    state.records = state.records.filter(function (record) {
      return !(idMap[record.id] && record.status === 'draft');
    });
    persist();
    return removed;
  }

  function addPoint(data) {
    var code = String(data.code || '').trim();
    var name = String(data.name || '').trim();
    if (!code || !name) {
      return { ok: false, error: '请填写采样点编号和采样点名称' };
    }
    var duplicateCode = state.points.some(function (point) {
      return point.code === code && point.id !== data.id;
    });
    if (duplicateCode) {
      return { ok: false, error: '采样点编号在租户内已存在' };
    }
    var duplicateName = state.points.some(function (point) {
      return (
        point.id !== data.id &&
        point.area === data.area &&
        point.workshop === data.workshop &&
        point.line === data.line &&
        point.name === name
      );
    });
    if (duplicateName) {
      return { ok: false, error: '同一采样区域、车间和生产线内名称重复' };
    }
    if (data.id) {
      var existing = getPoint(data.id);
      if (!existing) {
        return { ok: false, error: '采样点不存在' };
      }
      Object.assign(existing, clone(data), { updatedAt: nowString() });
      persist();
      return { ok: true, point: existing };
    }
    var point = Object.assign(
      {
        id: uid('pt'),
        code: code,
        name: name,
        status: 'enabled',
        authorizedUsers: ['李水香'],
        updatedAt: nowString(),
      },
      clone(data),
    );
    state.points.push(point);
    persist();
    return { ok: true, point: point };
  }

  function updatePointStatus(id, status) {
    var point = getPoint(id);
    if (!point) {
      return null;
    }
    point.status = status;
    point.updatedAt = nowString();
    persist();
    return point;
  }

  function saveTemplate(template) {
    var code = String(template.code || '').trim();
    var name = String(template.name || '').trim();
    if (!code || !name) {
      return { ok: false, error: '请填写模板编码和模板名称' };
    }
    var duplicateCode = state.templates.some(function (item) {
      return item.code === code && item.id !== template.id;
    });
    if (duplicateCode) {
      return { ok: false, error: '模板编码已存在' };
    }
    if (template.enabled && (!template.items || !template.items.length)) {
      return { ok: false, error: '启用模板前至少配置一项检测项目' };
    }
    if (
      template.enabled &&
      template.domain === '选矿生产' &&
      (!template.pointIds || !template.pointIds.length)
    ) {
      return { ok: false, error: '选矿生产模板启用前必须关联至少一个采样点' };
    }
    if (template.id) {
      var existing = getTemplate(template.id);
      if (!existing) {
        return { ok: false, error: '模板不存在' };
      }
      Object.assign(existing, clone(template), {
        updatedAt: nowString(),
        updatedBy: '管理员',
      });
      persist();
      return { ok: true, template: existing };
    }
    var created = Object.assign(
      {
        id: uid('tpl'),
        enabled: false,
        items: [],
        pointIds: [],
        optionalConfig: {},
        domainConfig: {},
        defaultPhoto: '',
        remark: '',
        updatedAt: nowString(),
        updatedBy: '管理员',
      },
      clone(template),
    );
    state.templates.push(created);
    persist();
    return { ok: true, template: created };
  }

  function toggleTemplate(id) {
    var template = getTemplate(id);
    if (!template) {
      return { ok: false, error: '模板不存在' };
    }
    if (!template.enabled && (!template.items || !template.items.length)) {
      return { ok: false, error: '至少配置一项检测项目后才能启用' };
    }
    if (
      !template.enabled &&
      template.domain === '选矿生产' &&
      (!template.pointIds || !template.pointIds.length)
    ) {
      return { ok: false, error: '选矿生产模板至少关联一个采样点后才能启用' };
    }
    template.enabled = !template.enabled;
    template.updatedAt = nowString();
    template.updatedBy = '管理员';
    persist();
    return { ok: true, template: template };
  }

  function bumpUsage(type, key) {
    if (!type || !key) {
      return;
    }
    state.usage[type] = state.usage[type] || {};
    state.usage[type][key] = (state.usage[type][key] || 0) + 1;
    persist();
  }

  function usageOf(type, key) {
    return (state.usage[type] && state.usage[type][key]) || 0;
  }

  function sortedByUsage(items, type, keyFn) {
    return items.slice().sort(function (a, b) {
      var ak = keyFn ? keyFn(a) : a.id;
      var bk = keyFn ? keyFn(b) : b.id;
      return usageOf(type, bk) - usageOf(type, ak);
    });
  }

  function saveMemory(data) {
    try {
      localStorage.setItem(MEMORY_KEY, JSON.stringify(data));
    } catch (error) {
      /* noop */
    }
  }

  function loadMemory() {
    try {
      var raw = localStorage.getItem(MEMORY_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function clearMemory() {
    try {
      localStorage.removeItem(MEMORY_KEY);
    } catch (error) {
      /* noop */
    }
  }

  function getShift(timeText) {
    var text = String(timeText || '');
    var match = text.match(/(\d{1,2}):(\d{2})/);
    if (!match) {
      return '';
    }
    var hour = Number(match[1]);
    if (hour >= 8 && hour < 16) {
      return '早班';
    }
    if (hour >= 16 && hour < 24) {
      return '中班';
    }
    return '晚班';
  }

  function workshopsForArea(area) {
    return (AREA_WORKSHOPS[area] || []).slice();
  }

  function pointsForArea(area, workshop) {
    return state.points.filter(function (point) {
      return (
        point.status === 'enabled' &&
        (!area || point.area === area) &&
        (!workshop || point.workshop === workshop)
      );
    });
  }

  function publicTemplates(domain, category) {
    return state.templates.filter(function (template) {
      return (
        template.enabled &&
        (!domain || template.domain === domain) &&
        (!category || template.category === category)
      );
    });
  }

  function csvDownload(filename, headers, rows) {
    var lines = [headers.join(',')];
    rows.forEach(function (row) {
      lines.push(
        row
          .map(function (cell) {
            var text = String(cell == null ? '' : cell).replace(/"/g, '""');
            return '"' + text + '"';
          })
          .join(','),
      );
    });
    var blob = new Blob(['\ufeff' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  function reset() {
    state = clone(seed);
    window.SamplingStore.state = state;
    persist();
  }

  function reload() {
    state = loadState();
    window.SamplingStore.state = state;
    return state;
  }

  window.SamplingStore = {
    state: state,
    STATUS: STATUS,
    AREAS: AREAS,
    LINES: LINES,
    DOMAINS: DOMAINS,
    CATEGORIES: CATEGORIES,
    AREA_WORKSHOPS: AREA_WORKSHOPS,
    USERS: USERS,
    OPTIONAL_FIELDS: OPTIONAL_FIELDS,
    DOMAIN_FIELDS: DOMAIN_FIELDS,
    TEST_CATALOG: TEST_CATALOG,
    persist: persist,
    now: nowString,
    minuteInput: minuteString,
    uid: uid,
    getRecord: getRecord,
    getPoint: getPoint,
    getTemplate: getTemplate,
    nextSampleNo: nextSampleNo,
    createRecords: createRecords,
    updateRecord: updateRecord,
    submitRecords: submitRecords,
    withdrawRecords: withdrawRecords,
    deleteRecords: deleteRecords,
    addPoint: addPoint,
    updatePointStatus: updatePointStatus,
    saveTemplate: saveTemplate,
    toggleTemplate: toggleTemplate,
    bumpUsage: bumpUsage,
    usageOf: usageOf,
    sortedByUsage: sortedByUsage,
    saveMemory: saveMemory,
    loadMemory: loadMemory,
    clearMemory: clearMemory,
    getShift: getShift,
    workshopsForArea: workshopsForArea,
    pointsForArea: pointsForArea,
    publicTemplates: publicTemplates,
    catalogItem: catalogItem,
    findCatalogItem: findCatalogItem,
    findMethod: findMethod,
    parseStatus: function (key) {
      return STATUS[key] || STATUS.draft;
    },
    tabCounts: function () {
      var counts = {
        pending: 0,
        processed: 0,
        draft: 0,
        returned: 0,
        pendingSample: 0,
        received: 0,
      };
      state.records.forEach(function (record) {
        if (!STATUS[record.status]) {
          return;
        }
        counts[record.status] = (counts[record.status] || 0) + 1;
      });
      counts.pendingSample = counts.pending;
      counts.pending = counts.draft + counts.returned;
      counts.processed = counts.pendingSample + counts.received;
      return counts;
    },
    pendingCount: function () {
      return state.records.filter(function (record) {
        return record.status === 'draft' || record.status === 'returned';
      }).length;
    },
    exportCsv: csvDownload,
    reload: reload,
    reset: reset,
  };
})();
