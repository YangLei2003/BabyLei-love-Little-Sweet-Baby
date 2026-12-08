(function () {
  'use strict';

  var STORE = SamplingStore;
  var esc = SamplingCommon.esc;
  var CURRENT_USER = '李水香';
  var WEIGHT_UNITS = {
    固体: ['kg', 'g', 't'],
    液体: ['L', 'mL'],
    气体: ['m³', 'L'],
  };
  var ALL_WEIGHT_UNITS = ['kg', 'g', 't', 'L', 'mL', 'm³'];
  var PRIORITY_OPTIONS = ['紧急', '常规'];
  var TEMPLATE_PLACEHOLDER_KEYS = [
    'sampleType',
    'sampleMethod',
    'weight',
    'priority',
    'storage',
    'processStage',
  ];
  var params = new URLSearchParams(window.location.search);
  var EMBEDDED = params.get('embed') === '1';
  var editingId = params.get('id') || '';
  var editingRecord = editingId ? STORE.getRecord(editingId) : null;
  var sourcePanel = document.getElementById('source-panel');
  var optionalFields = document.getElementById('optional-fields');
  var optionalLongFields = document.getElementById('optional-long-fields');
  var domainFields = document.getElementById('domain-fields');
  var selectedItemsBody = document.getElementById('selected-items-body');
  var photoPreview = document.getElementById('photo-preview');

  var state = {
    mode: 'temp',
    area: '',
    workshop: '',
    pointId: '',
    pointName: '',
    line: '',
    team: '',
    domain: '选矿生产',
    category: '铜硫组',
    templateId: '',
    templateName: '',
    sampleName: '',
    samplingAt: SamplingCommon.nowInput(),
    quantity: 1,
    shift: '',
    items: [],
    labDept: '',
    sampler: CURRENT_USER,
    photos: [],
    optionalValues: {},
    domainValues: {},
    remark: '',
    itemCategory: '',
    itemName: '',
    itemMethodId: '',
  };

  if (editingRecord) {
    if (editingRecord.status !== 'draft' && editingRecord.status !== 'returned') {
      if (EMBEDDED) {
        window.parent.postMessage(
          {
            type: 'sampling-register:close',
            message: '该记录当前状态不可编辑',
          },
          '*',
        );
        return;
      }
      window.location.replace(
        'sampling-samples.html?flash=' +
          encodeURIComponent('该记录当前状态不可编辑'),
      );
      return;
    }
    state.mode = editingRecord.mode;
    state.area = editingRecord.area || '';
    state.workshop = editingRecord.workshop || '';
    state.pointId = editingRecord.pointId || '';
    state.pointName = editingRecord.pointName || '';
    state.line = editingRecord.line || '';
    state.team = editingRecord.team || '';
    state.domain = editingRecord.domain || '';
    state.category = editingRecord.category || '';
    state.templateId = editingRecord.templateId || '';
    state.templateName = editingRecord.templateName || '';
    state.sampleName = editingRecord.sampleName || '';
    state.samplingAt = String(editingRecord.samplingAt || '').replace(' ', 'T');
    state.quantity = 1;
    state.items = JSON.parse(JSON.stringify(editingRecord.items || []));
    state.labDept = editingRecord.labDept || '';
    state.sampler = editingRecord.sampler || CURRENT_USER;
    state.photos = (editingRecord.photos || []).slice();
    state.optionalValues = JSON.parse(
      JSON.stringify(editingRecord.optionalValues || {}),
    );
    state.domainValues = JSON.parse(
      JSON.stringify(editingRecord.domainValues || {}),
    );
    state.remark = editingRecord.remark || '';
    if (editingRecord.processStage) {
      state.optionalValues.processStage = editingRecord.processStage;
    }
    if (editingRecord.requirement) {
      state.optionalValues.requirement = editingRecord.requirement;
    }
  }

  function $(id) {
    return document.getElementById(id);
  }

  function unique(values) {
    var seen = {};
    return values.filter(function (value) {
      if (!value || seen[value]) {
        return false;
      }
      seen[value] = true;
      return true;
    });
  }

  function categoriesForDomain(domain) {
    if (!domain) {
      return [];
    }
    return unique(
      (STORE.state.templates || [])
        .filter(function (template) {
          return template.domain === domain;
        })
        .map(function (template) {
          return template.category;
        }),
    );
  }

  function empty(value) {
    return value == null || String(value).trim() === '';
  }

  function unitsForSampleType(sampleType) {
    return WEIGHT_UNITS[sampleType] || ALL_WEIGHT_UNITS;
  }

  function parseWeightText(value) {
    var text = String(value == null ? '' : value).trim();
    var match = text.match(/^([\d.]+)\s*(.*)$/);
    if (!match) {
      return { amount: '', unit: text };
    }
    return { amount: match[1], unit: match[2].trim() };
  }

  function normalizePriority(value) {
    if (value === '紧急' || value === '高') {
      return '紧急';
    }
    if (value === '常规' || value === '中' || value === '低') {
      return '常规';
    }
    return value || '';
  }

  function normalizeWeightState() {
    var rawWeight = state.optionalValues.weight;
    if (
      rawWeight != null &&
      String(rawWeight).trim() !== '' &&
      !state.optionalValues.weightUnit
    ) {
      var parsed = parseWeightText(rawWeight);
      if (parsed.unit) {
        state.optionalValues.weight = parsed.amount;
        state.optionalValues.weightUnit = parsed.unit;
      }
    }
    var units = unitsForSampleType(state.optionalValues.sampleType);
    if (units.indexOf(state.optionalValues.weightUnit) === -1) {
      state.optionalValues.weightUnit = units[0];
    }
    state.optionalValues.priority = normalizePriority(
      state.optionalValues.priority,
    );
  }

  function currentPoint() {
    return state.pointId ? STORE.getPoint(state.pointId) : null;
  }

  function currentTemplate() {
    return state.templateId ? STORE.getTemplate(state.templateId) : null;
  }

  function publicConfigFor(key) {
    var template = currentTemplate();
    if (
      state.mode !== 'template' ||
      !template ||
      !template.publicConfig ||
      !template.publicConfig[key]
    ) {
      return null;
    }
    return template.publicConfig[key];
  }

  function publicRequired(key, fallback) {
    var config = publicConfigFor(key);
    if (!config) {
      return !!fallback;
    }
    return !!config.required;
  }

  function isAuthorizedPoint(point) {
    return (
      point &&
      point.status === 'enabled' &&
      (point.authorizedUsers || []).indexOf(CURRENT_USER) !== -1
    );
  }

  function pointName(point) {
    return point ? point.name : '';
  }

  function teamOf(workshop) {
    var parts = String(workshop || '').split('/');
    return parts[parts.length - 1].trim();
  }

  function fillOptionalFromPoint(point, onlyMissing) {
    if (!point) {
      return;
    }
    var values = state.optionalValues;
    if (!onlyMissing || empty(values.sampleType)) {
      values.sampleType = point.sampleType || '';
    }
    if (!onlyMissing || empty(values.sampleMethod)) {
      values.sampleMethod = point.method || '';
    }
    if (!onlyMissing || empty(values.weight)) {
      var parsedWeight = parseWeightText(point.weight);
      values.weight = parsedWeight.amount;
      values.weightUnit = parsedWeight.unit;
    }
    if (!onlyMissing || empty(values.priority)) {
      values.priority = normalizePriority(point.priority);
    }
    if (!onlyMissing || empty(values.storage)) {
      values.storage = point.storage || '';
    }
    normalizeWeightState();
  }

  function fillOptionalFromTemplate(template, onlyMissing) {
    if (!template) {
      return;
    }
    var values = state.optionalValues;
    var optionalConfig = template.optionalConfig || {};

    function shouldSet(key) {
      var value = optionalDefault(template, key);
      return !empty(value) && (!onlyMissing || empty(values[key]));
    }

    function optionalDefault(template, key) {
      var cfg = template.optionalConfig && template.optionalConfig[key];
      if (cfg && cfg.show && cfg.defaultValue != null && String(cfg.defaultValue).trim() !== '') {
        return cfg.defaultValue;
      }
      // 兼容旧模板：从基本信息顶级字段回退
      var legacyMap = {
        sampleType: template.defaultSampleType,
        sampleMethod: template.defaultSampleMethod,
        weight: template.defaultWeight,
        storage: template.defaultStorage,
        processStage: template.defaultProcessStage,
      };
      return legacyMap[key];
    }

    if (shouldSet('sampleType')) {
      values.sampleType = optionalDefault(template, 'sampleType');
    }
    if (shouldSet('sampleMethod')) {
      values.sampleMethod = optionalDefault(template, 'sampleMethod');
    }
    if (shouldSet('weight')) {
      var parsed = parseWeightText(optionalDefault(template, 'weight'));
      var units = unitsForSampleType(values.sampleType);
      values.weight = parsed.amount;
      values.weightUnit =
        parsed.unit && units.indexOf(parsed.unit) !== -1
          ? parsed.unit
          : units[0];
    }
    if (
      !empty(template.defaultPriority) &&
      (!onlyMissing || empty(values.priority))
    ) {
      values.priority = normalizePriority(template.defaultPriority);
    }
    if (shouldSet('storage')) {
      values.storage = optionalDefault(template, 'storage');
    }
    if (shouldSet('processStage')) {
      values.processStage = optionalDefault(template, 'processStage');
    }
    if (shouldSet('requirement')) {
      values.requirement = optionalDefault(template, 'requirement');
    }
    normalizeWeightState();
  }

  function applyPoint(point, keepTemplate) {
    if (!point) {
      return;
    }
    state.pointId = point.id;
    state.pointName = point.name;
    state.area = point.area;
    state.workshop = point.workshop;
    state.line = point.line;
    state.team = teamOf(point.workshop);
    if (!state.sampleName || !keepTemplate) {
      state.sampleName = point.sampleName;
    }
    fillOptionalFromPoint(point, keepTemplate);
    if (!keepTemplate) {
      state.templateId = '';
      state.templateName = '';
      state.domain = '';
      state.category = '';
      state.items = [];
      state.labDept = '';
      state.domainValues = {};
    } else if (state.domain === '选矿生产') {
      state.domainValues.area = point.area;
      state.domainValues.workshop = point.workshop;
      state.domainValues.line = point.line;
      state.domainValues.pointName = point.name;
    }
  }

  function applyTemplate(template, keepValues) {
    if (!template) {
      return;
    }
    state.templateId = template.id;
    state.templateName = template.name;
    state.domain = template.domain;
    state.category = template.category;
    state.items = JSON.parse(JSON.stringify(template.items || []));
    state.labDept = template.defaultLabDept || '';
    if (!keepValues || !state.sampleName) {
      state.sampleName = template.defaultSample || '';
    }
    if (!keepValues) {
      state.optionalValues = {};
    }
    fillOptionalFromTemplate(template, !!keepValues);
    if (!editingRecord) {
      state.quantity = template.defaultQty || 1;
    }
    state.pointId = '';
    state.pointName = '';
    state.area = '';
    state.workshop = '';
    state.line = '';
    state.team = '';
    state.domainValues = {};
    if (template.domain === '选矿生产') {
      var pointIds = template.pointIds || [];
      if (pointIds.length === 1) {
        var point = STORE.getPoint(pointIds[0]);
        if (isAuthorizedPoint(point)) {
          applyPoint(point, true);
        }
      }
    } else {
      var domainConfig = template.domainConfig || {};
      var schema = STORE.DOMAIN_FIELDS[template.domain] || [];
      schema.forEach(function (field) {
        var cfg = domainConfig[field.key];
        if (cfg && cfg.show && cfg.defaultValue) {
          state.domainValues[field.key] = cfg.defaultValue;
        }
      });
    }
    updateItemSelection();
    updateLabDept();
  }

  function updateItemSelection() {
    var categories = unique(
      STORE.TEST_CATALOG.map(function (item) {
        return item.category;
      }),
    );
    if (!state.itemCategory || categories.indexOf(state.itemCategory) === -1) {
      state.itemCategory = categories[0] || '';
    }
    var items = STORE.TEST_CATALOG.filter(function (item) {
      return item.category === state.itemCategory;
    }).sort(function (a, b) {
      return STORE.usageOf('item', b.id) - STORE.usageOf('item', a.id);
    });
    if (
      !state.itemName ||
      !items.some(function (item) {
        return item.name === state.itemName;
      })
    ) {
      state.itemName = items[0] ? items[0].name : '';
    }
    var item = items.filter(function (entry) {
      return entry.name === state.itemName;
    })[0];
    if (
      !state.itemMethodId ||
      !item ||
      !item.methods.some(function (method) {
        return method.id === state.itemMethodId;
      })
    ) {
      state.itemMethodId = item && item.methods[0] ? item.methods[0].id : '';
    }
  }

  function sourceFilterField(id, label, kind, options, value, disabled) {
    var selectedLabel = '';
    var optionHtml = options
      .map(function (option) {
        var selected = String(option.value) === String(value);
        if (selected) {
          selectedLabel = option.label;
        }
        return (
          '<option value="' +
          esc(option.value) +
          '"' +
          (selected ? ' selected' : '') +
          '>' +
          esc(option.label) +
          '</option>'
        );
      })
      .join('');
    return (
      '<div class="source-filter-field"><label class="source-filter-label" for="' +
      id +
      '">' +
      label +
      '</label><select id="' +
      id +
      '" class="ui-select source-filter-select" data-source-filter="' +
      kind +
      '" title="' +
      esc(selectedLabel) +
      '"' +
      (disabled ? ' disabled' : '') +
      '>' +
      optionHtml +
      '</select></div>'
    );
  }

  function renderSourcePanel() {
    var previousScroll = sourcePanel.querySelector('.source-list-scroll');
    var previousScrollTop = previousScroll ? previousScroll.scrollTop : 0;
    var preserveScroll =
      state.mode === 'temp' ? !!state.pointId : !!state.templateId;
    if (state.mode === 'temp') {
      $('source-title').textContent = '采样点选择';
      $('source-subtitle').textContent =
        '按采样区域、车间/工段/班组筛选';
      var areaChips = [{ value: '', label: '全部区域' }].concat(
        SamplingCommon.stringOptions(STORE.AREAS),
      );
      var workshops = STORE.workshopsForArea(state.area);
      var workshopChips = [{ value: '', label: '全部车间' }].concat(
        SamplingCommon.stringOptions(workshops),
      );
      var points = STORE.pointsForArea(state.area, state.workshop)
        .filter(isAuthorizedPoint)
        .sort(function (a, b) {
          return STORE.usageOf('point', b.id) - STORE.usageOf('point', a.id);
        });
      $('source-state').textContent = state.pointId
        ? '已选 1 个'
        : points.length + ' 个可用';
      var pointRows = points
        .map(function (point) {
          var selected = state.pointId === point.id;
          return (
            '<button type="button" class="source-picker-row source-point-cols' +
            (selected ? ' is-selected' : '') +
            '" data-point-id="' +
            point.id +
            '" aria-pressed="' +
            selected +
            '"><span class="source-picker-main"><strong>' +
            esc(point.name) +
            '</strong><small>' +
            esc(point.code) +
            '</small></span><span class="source-picker-clip" title="' +
            esc(point.line) +
            '">' +
            esc(point.line) +
            '</span><span class="source-picker-clip source-picker-workshop" title="' +
            esc(point.workshop) +
            '">' +
            esc(point.workshop) +
            '</span><span class="source-picker-clip" title="' +
            esc(point.sampleName) +
            '">' +
            esc(point.sampleName) +
            '</span><span class="source-select-mark">' +
            (selected ? '✓' : '') +
            '</span></button>'
          );
        })
        .join('');
      if (!pointRows) {
        pointRows =
          '<div class="source-picker-empty">当前筛选条件下暂无可用采样点</div>';
      }
      sourcePanel.innerHTML =
        '<div class="source-picker">' +
        '<div class="source-filter-stack">' +
        '<div class="source-filter-grid">' +
        sourceFilterField(
          'source-area-select',
          '采样区域',
          'area',
          areaChips,
          state.area,
          false,
        ) +
        sourceFilterField(
          'source-workshop-select',
          '车间/工段/班组',
          'workshop',
          workshopChips,
          state.workshop,
          !state.area,
        ) +
        '</div>' +
        '</div>' +
        '<div class="source-list-toolbar"><span>可用采样点 <b>' +
        points.length +
        '</b></span><button type="button" class="text-action" id="btn-new-point">+ 新增采样点</button></div>' +
        '<div class="source-list-scroll"><div class="source-picker-table source-point-table">' +
        '<div class="source-picker-row source-picker-head source-point-cols"><span>采样点</span><span>生产线</span><span>车间/工段/班组</span><span>样品名称</span><span></span></div>' +
        pointRows +
        '</div></div>' +
        '</div>';
      var newPoint = $('btn-new-point');
      if (newPoint) {
        newPoint.addEventListener('click', openNewPoint);
      }
      var nextScroll = sourcePanel.querySelector('.source-list-scroll');
      if (nextScroll) {
        nextScroll.scrollTop = preserveScroll ? previousScrollTop : 0;
      }
      return;
    }

    $('source-title').textContent = '模板选择';
    $('source-subtitle').textContent =
      '按领域、模板分类筛选可用模板';
    var domains = STORE.DOMAINS.map(function (domain) {
      return { value: domain, label: domain };
    });
    var domainCategories = categoriesForDomain(state.domain);
    if (state.category && domainCategories.indexOf(state.category) === -1) {
      state.category = '';
    }
    var categories = [
      {
        value: '',
        label: domainCategories.length ? '全部模板分类' : '暂无模板分类',
      },
    ].concat(
      domainCategories.map(function (category) {
        return { value: category, label: category };
      }),
    );
    var templates = STORE.publicTemplates(state.domain, state.category).sort(
      function (a, b) {
        return STORE.usageOf('template', b.id) - STORE.usageOf('template', a.id);
      },
    );
    $('source-state').textContent = state.templateId
      ? '已选 1 个'
      : templates.length + ' 个可用';
    var templateRows = [];
    templates.forEach(function (template) {
      var templatePoints =
        template.domain === '选矿生产'
          ? (template.pointIds || [])
              .map(function (id) {
                return STORE.getPoint(id);
              })
              .filter(isAuthorizedPoint)
              .sort(function (a, b) {
                return STORE.usageOf('point', b.id) - STORE.usageOf('point', a.id);
              })
          : [];
      if (!templatePoints.length) {
        templatePoints = [null];
      }
      templatePoints.forEach(function (point) {
        var selected =
          state.templateId === template.id &&
          String(state.pointId || '') === String(point ? point.id : '');
        templateRows.push(
          '<button type="button" class="source-picker-row source-template-cols' +
            (selected ? ' is-selected' : '') +
            '" data-template-row="' +
            template.id +
            '" data-row-point-id="' +
            (point ? point.id : '') +
            '" aria-pressed="' +
            selected +
            '"><span class="source-picker-main"><strong>' +
            esc(template.name) +
            '</strong><small>' +
            esc(template.code) +
            '</small></span><span class="source-picker-main"><strong>' +
            esc(point ? point.name : '--') +
            '</strong><small>' +
            esc(point ? point.code : '无关联采样点') +
            '</small></span><span class="source-picker-clip">' +
            esc(point ? point.area : '--') +
            '</span><span class="source-picker-clip" title="' +
            esc(point ? point.workshop : '') +
            '">' +
            esc(point ? point.workshop : '--') +
            '</span><span class="source-picker-clip">' +
            esc(point ? point.line : '--') +
            '</span><span class="source-picker-clip" title="' +
            esc(template.defaultSample) +
            '">' +
            esc(template.defaultSample) +
            '</span><span class="source-select-mark">' +
            (selected ? '✓' : '') +
            '</span></button>',
        );
      });
    });
    if (!templateRows.length) {
      templateRows.push(
        '<div class="source-picker-empty">当前领域和模板分类下暂无启用模板</div>',
      );
    }
    sourcePanel.innerHTML =
      '<div class="source-picker">' +
      '<div class="source-filter-stack">' +
      '<div class="source-filter-grid">' +
      sourceFilterField(
        'source-domain-select',
        '领域',
        'domain',
        domains,
        state.domain,
        false,
      ) +
      sourceFilterField(
        'source-category-select',
        '模板分类',
        'category',
        categories,
        state.category,
        !domainCategories.length,
      ) +
      '</div>' +
      '</div>' +
      '<div class="source-list-toolbar"><span>可用模板 <b>' +
      templates.length +
      '</b></span></div>' +
      '<div class="source-list-scroll"><div class="source-picker-table source-template-table">' +
      '<div class="source-picker-row source-picker-head source-template-cols"><span>模板名称</span><span>采样点</span><span>采样区域</span><span>车间</span><span>生产线</span><span>样品名称</span><span></span></div>' +
      templateRows.join('') +
      '</div>' +
      '</div>' +
      '</div>';
    var nextTemplateScroll = sourcePanel.querySelector('.source-list-scroll');
    if (nextTemplateScroll) {
      nextTemplateScroll.scrollTop = preserveScroll ? previousScrollTop : 0;
    }
  }

  function renderBaseFields() {
    var sampleInfoGrid = document.querySelector('.sample-info-grid');
    $('sample-source-fields').hidden = state.mode === 'template';
    sampleInfoGrid.classList.toggle('is-template-mode', state.mode === 'template');
    $('sample-name').value = state.sampleName;
    $('sampling-time').value = state.samplingAt;
    $('quantity').value = state.quantity;
    $('requirement').value = state.optionalValues.requirement || '';
    $('shift-value').textContent = state.shift || '--';
    $('source-area').textContent = state.area || '--';
    $('source-workshop').textContent = state.workshop || '--';
    $('source-line').textContent = state.line || '--';
    $('source-point').textContent = state.pointName || '--';
    $('quantity').disabled = !!editingRecord;
    $('btn-qty-minus').disabled = !!editingRecord;
    $('btn-qty-plus').disabled = !!editingRecord;
    $('shift-state').textContent = state.shift ? '已自动判定' : '等待采样时间';
    if (editingRecord) {
      $('register-title').textContent =
        editingRecord.status === 'returned' ? '修改退回样品' : '编辑草稿';
      $('register-status').textContent =
        editingRecord.status === 'returned' ? '已退回 · 修改后重新提交' : '草稿 · 未发号';
    } else {
      $('register-title').textContent = '登记采样样品';
      $('register-status').textContent = '新建登记';
    }
  }

  function renderPublicRequiredMarks() {
    var isTemplate = state.mode === 'template' && !!currentTemplate();
    var marks = {
      'req-sample-name': !isTemplate || publicRequired('sampleName', true),
      'req-sampling-time': !isTemplate || publicRequired('samplingTime', true),
      'req-quantity': !isTemplate || publicRequired('quantity', true),
      'req-sampler': isTemplate && publicRequired('sampler', false),
      'req-photos': isTemplate && publicRequired('photos', false),
      'req-items': isTemplate && publicRequired('items', true),
    };
    Object.keys(marks).forEach(function (id) {
      var mark = document.getElementById(id);
      if (mark) {
        mark.hidden = !marks[id];
      }
    });
  }

  function renderOptionalFields() {
    var template = currentTemplate();
    var placeholderMode = state.mode === 'template' && !template;
    var fields;
    if (state.mode === 'temp') {
      fields = STORE.OPTIONAL_FIELDS;
    } else if (placeholderMode) {
      fields = STORE.OPTIONAL_FIELDS.filter(function (field) {
        return TEMPLATE_PLACEHOLDER_KEYS.indexOf(field.key) !== -1;
      });
    } else {
      fields = STORE.OPTIONAL_FIELDS.filter(function (field) {
        return template && template.optionalConfig && template.optionalConfig[field.key] && template.optionalConfig[field.key].show;
      });
      var priorityField = STORE.OPTIONAL_FIELDS.filter(function (field) {
        return field.key === 'priority';
      })[0];
      if (priorityField && !fields.some(function (field) {
        return field.key === 'priority';
      })) {
        fields.push(priorityField);
      }
    }
    fields = fields.filter(function (field) {
      return field.key !== 'requirement';
    });
    normalizeWeightState();
    var shortFields = fields.filter(function (field) {
      return field.type !== 'textarea';
    });
    var longFields = fields.filter(function (field) {
      return field.type === 'textarea';
    });

    function fieldHtml(field, isPlaceholder) {
      var value = isPlaceholder ? '' : state.optionalValues[field.key] || '';
      var required =
        !isPlaceholder &&
        state.mode === 'template' &&
        template &&
        template.optionalConfig &&
        template.optionalConfig[field.key] &&
        template.optionalConfig[field.key].required;
      if (field.key === 'priority' && state.mode === 'template' && template) {
        required = publicRequired('priority', false);
      }
      var disabledAttr = isPlaceholder ? ' disabled' : '';
      var control = '';
      if (field.key === 'weight') {
        var units = isPlaceholder
          ? ['单位']
          : unitsForSampleType(state.optionalValues.sampleType);
        var activeUnit =
          isPlaceholder ? units[0] : state.optionalValues.weightUnit || units[0];
        control =
          '<div class="weight-unit-control">' +
          '<input class="ui-input weight-value-input" type="number" min="0" step="0.01" inputmode="decimal" data-optional-input="weight" value="' +
          esc(value) +
          '" placeholder="' +
          (isPlaceholder ? '—' : '') +
          '" aria-label="重量"' +
          disabledAttr +
          ' />' +
          '<select class="ui-select weight-unit-select" data-weight-unit-select aria-label="重量单位"' +
          disabledAttr +
          '>' +
          units
            .map(function (unit) {
              return (
                '<option value="' +
                esc(unit) +
                '"' +
                (activeUnit === unit ? ' selected' : '') +
                '>' +
                esc(unit) +
                '</option>'
              );
            })
            .join('') +
          '</select></div>';
      } else if (field.type === 'chips') {
        var options =
          field.key === 'priority' ? PRIORITY_OPTIONS : field.options;
        if (field.key === 'priority' || options.length > 2) {
          control =
            '<select class="ui-select" data-optional-select="' +
            field.key +
            '"' +
            disabledAttr +
            '><option value="">请选择</option>' +
            options
              .map(function (option) {
                return (
                  '<option value="' +
                  esc(option) +
                  '"' +
                  (value === option ? ' selected' : '') +
                  '>' +
                  esc(option) +
                  '</option>'
                );
              })
              .join('') +
            '</select>';
        } else {
          control =
            '<div class="sampling-chip-grid" data-optional-chips="' +
            field.key +
            '">' +
            options
              .map(function (option) {
                return (
                  '<button type="button" class="sampling-chip' +
                  (value === option ? ' is-active' : '') +
                  (isPlaceholder ? ' is-disabled' : '') +
                  '" data-optional-key="' +
                  field.key +
                  '" data-optional-value="' +
                  esc(option) +
                  '" aria-pressed="' +
                  String(value === option) +
                  '"' +
                  disabledAttr +
                  '>' +
                  esc(option) +
                  '</button>'
                );
              })
              .join('') +
            '</div>';
        }
      } else if (field.type === 'textarea') {
        control =
          '<textarea class="ui-textarea" rows="2" data-optional-input="' +
          field.key +
          '" placeholder="' +
          esc(isPlaceholder ? '选择模板后带入' : field.placeholder || '') +
          '"' +
          disabledAttr +
          '>' +
          esc(value) +
          '</textarea>';
      } else {
        control =
          '<input class="ui-input" type="text" data-optional-input="' +
          field.key +
          '" value="' +
          esc(value) +
          '" placeholder="' +
          esc(isPlaceholder ? '选择模板后带入' : field.placeholder || '') +
          '"' +
          disabledAttr +
          ' />';
      }
      return (
        '<div class="field' +
        (field.type === 'textarea' ? ' full' : '') +
        (field.key === 'priority' ? ' priority-field' : '') +
        (field.key ? ' optional-field-' + field.key : '') +
        (isPlaceholder ? ' is-placeholder' : '') +
        '">' +
        SamplingCommon.fieldLabel(field.label, required) +
        '<div class="field-control">' +
        control +
        '</div></div>'
      );
    }

    var priorityField = shortFields.filter(function (field) {
      return field.key === 'priority';
    })[0];
    var flowFields = shortFields.filter(function (field) {
      return field.key !== 'priority';
    });
    optionalFields.innerHTML = flowFields
      .map(function (field) {
        return fieldHtml(field, placeholderMode);
      })
      .join('');
    optionalLongFields.innerHTML = longFields
      .map(function (field) {
        return fieldHtml(field, placeholderMode);
      })
      .join('');
    $('priority-field').innerHTML = priorityField
      ? fieldHtml(priorityField, placeholderMode)
      : '<div class="field priority-field" aria-hidden="true"></div>';
  }

  function renderItemPicker() {
    if (state.mode === 'template') {
      $('item-picker').hidden = true;
      return;
    }
    $('item-picker').hidden = false;
  }

  var itemPickerFilters = {
    category: '',
    itemId: '',
    methodId: '',
  };
  var itemPickerSelection = {};

  function itemPickerRows() {
    var rows = [];
    STORE.TEST_CATALOG.slice()
      .sort(function (a, b) {
        return STORE.usageOf('item', b.id) - STORE.usageOf('item', a.id);
      })
      .forEach(function (item) {
        item.methods.forEach(function (method) {
          rows.push({
            catalogId: item.id,
            category: item.category,
            itemName: item.name,
            methodId: method.id,
            methodName: method.name,
            basis: method.basis,
            labDept: method.labDept,
          });
        });
      });
    return rows;
  }

  function itemPickerSelectOptions(options, selected) {
    return options
      .map(function (option) {
        return (
          '<option value="' +
          esc(option.value) +
          '"' +
          (String(option.value) === String(selected) ? ' selected' : '') +
          '>' +
          esc(option.label) +
          '</option>'
        );
      })
      .join('');
  }

  function itemPickerRowVisible(row) {
    return (
      (!itemPickerFilters.category ||
        row.category === itemPickerFilters.category) &&
      (!itemPickerFilters.itemId ||
        row.catalogId === itemPickerFilters.itemId) &&
      (!itemPickerFilters.methodId ||
        row.methodId === itemPickerFilters.methodId)
    );
  }

  function itemPickerRowExists(row) {
    return state.items.some(function (item) {
      return item.catalogId === row.catalogId && item.method === row.methodName;
    });
  }

  function updateItemPickerSelectionState() {
    var selectedCount = Object.keys(itemPickerSelection).length;
    var availableInputs = Array.prototype.slice.call(
      document.querySelectorAll(
        '#item-picker-body [data-item-picker-row]:not(:disabled)',
      ),
    );
    var checkedInputs = availableInputs.filter(function (input) {
      return input.checked;
    });
    var selectAll = $('item-picker-select-all');
    selectAll.disabled = !availableInputs.length;
    selectAll.checked =
      availableInputs.length > 0 &&
      checkedInputs.length === availableInputs.length;
    selectAll.indeterminate =
      checkedInputs.length > 0 &&
      checkedInputs.length < availableInputs.length;
    $('item-picker-selected-count').textContent = selectedCount;
    $('btn-confirm-item-picker').disabled = selectedCount === 0;
    $('btn-confirm-item-picker').textContent = selectedCount
      ? '加入检测项目 (' + selectedCount + ')'
      : '加入检测项目';
  }

  function renderItemPickerRows() {
    var rows = itemPickerRows().filter(itemPickerRowVisible);
    $('item-picker-body').innerHTML = rows.length
      ? rows
          .map(function (row) {
            var existing = itemPickerRowExists(row);
            var checked =
              existing || !!itemPickerSelection[row.methodId];
            return (
              '<tr class="' +
              (existing ? 'is-existing' : '') +
              (checked ? ' is-selected' : '') +
              '"><td class="col-check"><input type="checkbox" data-item-picker-row="' +
              row.methodId +
              '"' +
              (checked ? ' checked' : '') +
              (existing ? ' disabled' : '') +
              ' aria-label="选择' +
              esc(row.itemName + ' ' + row.methodName) +
              '" /></td><td>' +
              esc(row.category) +
              '</td><td>' +
              esc(row.itemName) +
              '</td><td>' +
              esc(row.methodName) +
              (existing
                ? ' <span class="item-picker-existing">已添加</span>'
                : '') +
              '</td><td>' +
              esc(row.basis) +
              '</td><td>' +
              esc(row.labDept) +
              '</td></tr>'
            );
          })
          .join('')
      : '<tr><td colspan="6" class="table-empty-inline">暂无可选检测项目</td></tr>';
    updateItemPickerSelectionState();
  }

  function renderItemPickerModal() {
    var allRows = itemPickerRows();
    var categories = unique(
      allRows.map(function (row) {
        return row.category;
      }),
    );
    if (categories.indexOf(itemPickerFilters.category) === -1) {
      itemPickerFilters.category = '';
    }
    $('item-filter-category').innerHTML = itemPickerSelectOptions(
      [{ value: '', label: '全部分类' }].concat(
        categories.map(function (category) {
          return { value: category, label: category };
        }),
      ),
      itemPickerFilters.category,
    );
    $('item-filter-category').value = itemPickerFilters.category;

    var categoryRows = allRows.filter(function (row) {
      return (
        !itemPickerFilters.category ||
        row.category === itemPickerFilters.category
      );
    });
    var seenItems = {};
    var itemOptions = [{ value: '', label: '全部项目' }];
    categoryRows.forEach(function (row) {
      if (!seenItems[row.catalogId]) {
        seenItems[row.catalogId] = true;
        itemOptions.push({ value: row.catalogId, label: row.itemName });
      }
    });
    if (
      !itemOptions.some(function (option) {
        return option.value === itemPickerFilters.itemId;
      })
    ) {
      itemPickerFilters.itemId = '';
    }
    $('item-filter-item').innerHTML = itemPickerSelectOptions(
      itemOptions,
      itemPickerFilters.itemId,
    );
    $('item-filter-item').value = itemPickerFilters.itemId;

    var itemRows = categoryRows.filter(function (row) {
      return (
        !itemPickerFilters.itemId ||
        row.catalogId === itemPickerFilters.itemId
      );
    });
    var methodOptions = [{ value: '', label: '全部方法' }];
    itemRows.forEach(function (row) {
      methodOptions.push({
        value: row.methodId,
        label: itemPickerFilters.itemId
          ? row.methodName
          : row.itemName + ' · ' + row.methodName,
      });
    });
    if (
      !methodOptions.some(function (option) {
        return option.value === itemPickerFilters.methodId;
      })
    ) {
      itemPickerFilters.methodId = '';
    }
    $('item-filter-method').innerHTML = itemPickerSelectOptions(
      methodOptions,
      itemPickerFilters.methodId,
    );
    $('item-filter-method').value = itemPickerFilters.methodId;
    renderItemPickerRows();
  }

  function openItemPicker() {
    if (state.mode === 'template') {
      return;
    }
    itemPickerFilters = { category: '', itemId: '', methodId: '' };
    itemPickerSelection = {};
    renderItemPickerModal();
    ProtoUI.openModal('item-picker-modal');
    var listWrap = document.querySelector('.item-picker-list-wrap');
    if (listWrap) {
      listWrap.scrollTop = 0;
    }
  }

  function confirmItemPicker() {
    var selectedRows = itemPickerRows().filter(function (row) {
      return itemPickerSelection[row.methodId];
    });
    var added = 0;
    selectedRows.forEach(function (row) {
      if (itemPickerRowExists(row)) {
        return;
      }
      state.items.push({
        catalogId: row.catalogId,
        category: row.category,
        name: row.itemName,
        method: row.methodName,
        basis: row.basis,
        labDept: row.labDept,
      });
      STORE.bumpUsage('item', row.catalogId);
      added += 1;
    });
    itemPickerSelection = {};
    ProtoUI.closeModal('item-picker-modal');
    renderSelectedItems();
    updateLabDept();
    renderSummary();
    if (added) {
      SamplingCommon.toast('已加入 ' + added + ' 个检测项目');
    }
  }

  function renderSelectedItems() {
    if (!state.items.length) {
      selectedItemsBody.innerHTML =
        '<tr><td colspan="6" class="table-empty-inline">' +
        (state.mode === 'template'
          ? currentTemplate()
            ? '模板未配置检测项目。'
            : '请选择模板后加载检测项目。'
          : '未选择检测项目，可由接样环节补充。') +
        '</td></tr>';
      $('item-state').textContent = '未选择';
      return;
    }
    selectedItemsBody.innerHTML = state.items
      .map(function (item, index) {
        return (
          '<tr><td>' +
          esc(item.category) +
          '</td><td>' +
          esc(item.name) +
          '</td><td>' +
          esc(item.method) +
          '</td><td>' +
          esc(item.basis) +
          '</td><td>' +
          esc(item.labDept) +
          '</td><td class="col-item-action">' +
          (state.mode === 'template'
            ? '<span class="locked-text">模板带入</span>'
            : '<button type="button" class="link-btn link-danger" data-remove-item="' +
              index +
              '">移除</button>') +
          '</td></tr>'
        );
      })
      .join('');
    $('item-state').textContent = state.items.length + ' 项';
  }

  function updateLabDept() {
    var labs = unique(
      state.items.map(function (item) {
        return item.labDept;
      }),
    );
    var template = currentTemplate();
    if (!state.items.length) {
      state.labDept = template && template.defaultLabDept ? template.defaultLabDept : '';
      return;
    }
    state.labDept = labs.length === 1 ? labs[0] : '';
  }

  function renderSampler() {
    var users = STORE.USERS.slice();
    if (!state.sampler) {
      state.sampler = CURRENT_USER;
    }
    if (users.indexOf(state.sampler) === -1) {
      users.unshift(state.sampler);
    }
    $('sampler-select').innerHTML = users
      .map(function (user) {
        return '<option value="' + esc(user) + '">' + esc(user) + '</option>';
      })
      .join('');
    $('sampler-select').value = state.sampler;
  }

  function renderPhotos() {
    photoPreview.innerHTML = state.photos
      .map(function (src, index) {
        return (
          '<div class="photo-preview-item"><img src="' +
          esc(src) +
          '" alt="现场照片 ' +
          (index + 1) +
          '" /><button type="button" class="photo-remove" data-remove-photo="' +
          index +
          '">×</button></div>'
        );
      })
      .join('');
  }

  function renderDomainFields() {
    var template = currentTemplate();
    if (state.mode !== 'template' || !template || !state.domain) {
      $('domain-section').hidden = true;
      return;
    }
    var schema = STORE.DOMAIN_FIELDS[state.domain] || [];
    var config = template.domainConfig || {};
    var visible = schema.filter(function (field) {
      return config[field.key] && config[field.key].show;
    });
    if (!visible.length) {
      $('domain-section').hidden = true;
      return;
    }
    $('domain-section').hidden = false;
    $('domain-fields').innerHTML = visible
      .map(function (field) {
        var setting = config[field.key] || {};
        var value = state.domainValues[field.key] || '';
        var control = '';
        if (field.type === 'readonly') {
          control = '<div class="readonly-value">' + esc(value || '--') + '</div>';
        } else if (field.type === 'chips') {
          if (field.options.length > 2) {
            control =
              '<select class="ui-select" data-domain-select="' +
              field.key +
              '"><option value="">请选择</option>' +
              field.options
                .map(function (option) {
                  return (
                    '<option value="' +
                    esc(option) +
                    '"' +
                    (value === option ? ' selected' : '') +
                    '>' +
                    esc(option) +
                    '</option>'
                  );
                })
                .join('') +
              '</select>';
          } else {
            control =
              '<div class="sampling-chip-grid">' +
              field.options
                .map(function (option) {
                  return (
                    '<button type="button" class="sampling-chip' +
                    (value === option ? ' is-active' : '') +
                    '" data-domain-key="' +
                    field.key +
                    '" data-domain-value="' +
                    esc(option) +
                    '">' +
                    esc(option) +
                    '</button>'
                  );
                })
                .join('') +
              '</div>';
          }
        } else {
          control =
            '<input class="ui-input" type="text" data-domain-input="' +
            field.key +
            '" value="' +
            esc(value) +
            '" placeholder="' +
            esc(field.placeholder || '') +
            '" />';
        }
        return (
          '<div class="field">' +
          SamplingCommon.fieldLabel(field.label, setting.required) +
          '<div class="field-control">' +
          control +
          '</div></div>'
        );
      })
      .join('');
  }

  function checks() {
    var template = currentTemplate();
    var checksList = [];
    var sourceOk = state.mode === 'temp' ? !!state.pointId : !!state.templateId;
    if (state.mode === 'template' && template && template.domain === '选矿生产') {
      sourceOk = sourceOk && !!state.pointId;
    }
    checksList.push({
      key: 'source',
      label:
        state.mode === 'temp'
          ? '已选择采样点'
          : '已选择模板' +
            (template && template.domain === '选矿生产' ? '和关联采样点' : ''),
      ok: sourceOk,
      message:
        '请选择' +
        (state.mode === 'temp'
          ? '可用采样点'
          : '模板' +
            (template && template.domain === '选矿生产' ? '及关联采样点' : '')),
    });
    var needName = state.mode !== 'template' || publicRequired('sampleName', true);
    checksList.push({
      key: 'name',
      label: '已填写样品名称',
      ok: !needName || !empty(state.sampleName),
      message: '请填写样品名称',
      hidden: !needName,
    });
    var needTime = state.mode !== 'template' || publicRequired('samplingTime', true);
    checksList.push({
      key: 'time',
      label: '采样时间与班次已确定',
      ok: !needTime || (!empty(state.samplingAt) && !!state.shift),
      message: '请选择采样时间，系统会按分钟判定班次',
      hidden: !needTime,
    });
    var needQuantity =
      state.mode !== 'template' || publicRequired('quantity', true);
    checksList.push({
      key: 'quantity',
      label: '数量为大于 0 的整数',
      ok:
        !needQuantity ||
        (Number(state.quantity) > 0 &&
          Math.floor(Number(state.quantity)) === Number(state.quantity)),
      message: '数量必须是大于 0 的整数',
      hidden: !needQuantity,
    });
    var needPriority =
      state.mode === 'template' && publicRequired('priority', false);
    checksList.push({
      key: 'priority',
      label: '已选择优先级',
      ok: !needPriority || !empty(state.optionalValues.priority),
      message: '请选择优先级',
      hidden: !needPriority,
    });
    var needItems = state.mode === 'template' && publicRequired('items', true);
    checksList.push({
      key: 'items',
      label: '已选择检测项目',
      ok: !needItems || state.items.length > 0,
      message: '请选择检测项目',
      hidden: !needItems,
    });
    var needSampler =
      state.mode === 'template' && publicRequired('sampler', false);
    checksList.push({
      key: 'sampler',
      label: '已选择采样人',
      ok: !needSampler || !empty(state.sampler),
      message: '请选择采样人',
      hidden: !needSampler,
    });
    var needPhotos =
      state.mode === 'template' && publicRequired('photos', false);
    checksList.push({
      key: 'photos',
      label: '已上传现场照片',
      ok: !needPhotos || state.photos.length > 0,
      message: '请上传现场照片',
      hidden: !needPhotos,
    });
    var needBasis =
      state.mode === 'template' && publicRequired('basis', false);
    checksList.push({
      key: 'basis',
      label: '检测依据已带出',
      ok:
        !needBasis ||
        state.items.every(function (item) {
          return !empty(item.basis);
        }),
      message: '存在缺少检测依据的检测项目',
      hidden: !needBasis,
    });
    var needLabDept =
      state.mode === 'template' && publicRequired('labDept', false);
    checksList.push({
      key: 'labDept',
      label: '检测科室已确定',
      ok: !needLabDept || !empty(state.labDept),
      message: '请确认检测科室',
      hidden: !needLabDept,
    });
    var domainMissing = [];
    if (state.mode === 'template' && template) {
      var schema = STORE.DOMAIN_FIELDS[state.domain] || [];
      var config = template.domainConfig || {};
      schema.forEach(function (field) {
        if (config[field.key] && config[field.key].show && config[field.key].required && empty(state.domainValues[field.key])) {
          domainMissing.push(field.label);
        }
      });
    }
    checksList.push({
      key: 'domain',
      label: '模板必填领域字段已填写',
      ok: domainMissing.length === 0,
      message: '缺少必填领域字段：' + domainMissing.join('、'),
      hidden: state.mode !== 'template' || !template,
    });
    return checksList;
  }

  function renderSummary() {
    state.shift = STORE.getShift(state.samplingAt);
    $('summary-mode-label').textContent =
      state.mode === 'temp' ? '临时登记' : '模板登记';
    $('summary-source').textContent =
      state.mode === 'temp'
        ? state.pointName || '未选择采样点'
        : state.templateName || '未选择模板';
    $('summary-source').title = $('summary-source').textContent;
    var checkList = checks();
    var visibleChecks = checkList.filter(function (check) {
      return !check.hidden;
    });
    var canSubmit = visibleChecks.every(function (check) {
      return check.ok;
    });
    $('btn-submit').disabled = !canSubmit;
    $('summary-badge').textContent = canSubmit ? '可提交' : '待完善';
    $('summary-badge').classList.toggle('is-ready', canSubmit);
    $('btn-submit').title = canSubmit ? '' : '请先完成提交检查';
  }

  function renderAll() {
    renderSourcePanel();
    renderBaseFields();
    renderPublicRequiredMarks();
    renderOptionalFields();
    renderItemPicker();
    renderSelectedItems();
    updateLabDept();
    renderSampler();
    renderPhotos();
    renderDomainFields();
    renderSummary();
    document.querySelectorAll('.register-mode-card').forEach(function (card) {
      var active = card.getAttribute('data-mode') === state.mode;
      card.classList.toggle('is-active', active);
      card.setAttribute('aria-selected', String(active));
      if (editingRecord) {
        card.classList.add('is-locked');
      }
    });
  }

  function openNewPoint() {
    SamplingCommon.openPointModal({
      onSaved: function (point) {
        state.area = point.area;
        state.workshop = point.workshop;
        applyPoint(point, state.mode === 'template');
        renderAll();
      },
    });
  }

  function setMode(mode) {
    if (editingRecord || mode === state.mode) {
      return;
    }
    state.mode = mode;
    if (mode === 'temp') {
      state.domain = '';
      state.category = '';
      state.templateId = '';
      state.templateName = '';
      state.sampleName = '';
      state.items = [];
      state.labDept = '';
      state.optionalValues = {};
      state.domainValues = {};
      if (state.pointId) {
        var point = STORE.getPoint(state.pointId);
        if (point) {
          applyPoint(point, false);
        }
      }
    } else {
      state.domain = state.domain || '选矿生产';
      state.category = '';
      state.area = '';
      state.workshop = '';
      state.line = '';
      state.pointId = '';
      state.pointName = '';
      state.sampleName = '';
      state.items = [];
      state.labDept = '';
      state.optionalValues = {};
      state.domainValues = {};
    }
    renderAll();
  }

  function clearPointAssignment() {
    state.pointId = '';
    state.pointName = '';
    state.line = '';
    state.team = '';
    state.sampleName = '';
    state.items = [];
    state.labDept = '';
    state.optionalValues = {};
    state.domainValues = {};
  }

  function applyAreaFilter(area) {
    state.area = area;
    state.workshop = '';
    clearPointAssignment();
    renderAll();
  }

  function applyWorkshopFilter(workshop) {
    state.workshop = workshop;
    clearPointAssignment();
    renderAll();
  }

  function applyDomainFilter(domain) {
    state.domain = domain;
    state.category = '';
    state.area = '';
    state.workshop = '';
    state.line = '';
    state.team = '';
    state.pointId = '';
    state.pointName = '';
    state.templateId = '';
    state.templateName = '';
    state.sampleName = '';
    state.items = [];
    state.labDept = '';
    state.optionalValues = {};
    state.domainValues = {};
    renderAll();
  }

  function applyCategoryFilter(category) {
    state.category = category;
    state.area = '';
    state.workshop = '';
    state.line = '';
    state.team = '';
    state.pointId = '';
    state.pointName = '';
    state.templateId = '';
    state.templateName = '';
    state.sampleName = '';
    state.items = [];
    state.labDept = '';
    state.optionalValues = {};
    state.domainValues = {};
    renderAll();
  }

  function applySourceFilter(kind, value) {
    if (kind === 'area') {
      applyAreaFilter(value);
    } else if (kind === 'workshop') {
      applyWorkshopFilter(value);
    } else if (kind === 'domain') {
      applyDomainFilter(value);
    } else if (kind === 'category') {
      applyCategoryFilter(value);
    }
  }

  sourcePanel.addEventListener('click', function (event) {
    var area = event.target.closest('[data-area]');
    if (area) {
      applyAreaFilter(area.getAttribute('data-area'));
      return;
    }
    var workshop = event.target.closest('[data-workshop]');
    if (workshop) {
      applyWorkshopFilter(workshop.getAttribute('data-workshop'));
      return;
    }
    var pointCard = event.target.closest('[data-point-id]');
    if (pointCard) {
      var point = STORE.getPoint(pointCard.getAttribute('data-point-id'));
      if (point) {
        applyPoint(point, false);
        renderAll();
      }
      return;
    }
    var domain = event.target.closest('[data-domain]');
    if (domain) {
      applyDomainFilter(domain.getAttribute('data-domain'));
      return;
    }
    var category = event.target.closest('[data-category]');
    if (category) {
      applyCategoryFilter(category.getAttribute('data-category'));
      return;
    }
    var templateRow = event.target.closest('[data-template-row]');
    if (templateRow) {
      var templateForRow = STORE.getTemplate(
        templateRow.getAttribute('data-template-row'),
      );
      if (templateForRow) {
        applyTemplate(templateForRow, false);
        var rowPointId = templateRow.getAttribute('data-row-point-id');
        if (rowPointId) {
          var rowPoint = STORE.getPoint(rowPointId);
          if (isAuthorizedPoint(rowPoint)) {
            applyPoint(rowPoint, true);
          }
        }
        renderAll();
      }
      return;
    }
    var templateCard = event.target.closest('[data-template-id]');
    if (templateCard) {
      var template = STORE.getTemplate(templateCard.getAttribute('data-template-id'));
      if (template) {
        applyTemplate(template, false);
        renderAll();
      }
      return;
    }
    var templatePoint = event.target.closest('[data-template-point]');
    if (templatePoint) {
      var pointForTemplate = STORE.getPoint(
        templatePoint.getAttribute('data-template-point'),
      );
      if (pointForTemplate) {
        applyPoint(pointForTemplate, true);
        renderAll();
      }
    }
  });

  sourcePanel.addEventListener('change', function (event) {
    var select = event.target.closest('[data-source-filter]');
    if (!select) {
      return;
    }
    applySourceFilter(
      select.getAttribute('data-source-filter'),
      select.value,
    );
  });

  document.getElementById('mode-switch').addEventListener('click', function (event) {
    var card = event.target.closest('[data-mode]');
    if (!card) {
      return;
    }
    setMode(card.getAttribute('data-mode'));
  });

  document.getElementById('sample-name').addEventListener('input', function () {
    state.sampleName = this.value;
    renderSummary();
  });

  document.getElementById('sampling-time').addEventListener('change', function () {
    state.samplingAt = this.value;
    state.shift = STORE.getShift(state.samplingAt);
    $('shift-value').textContent = state.shift || '--';
    renderSummary();
  });

  document.getElementById('quantity').addEventListener('input', function () {
    var value = Number(this.value);
    if (!Number.isFinite(value)) {
      return;
    }
    state.quantity = value;
    renderSummary();
  });

  function adjustQuantity(delta) {
    if (editingRecord) {
      return;
    }
    var next = Math.max(1, (Number(state.quantity) || 1) + delta);
    state.quantity = next;
    $('quantity').value = next;
    renderSummary();
  }

  document.getElementById('btn-qty-minus').addEventListener('click', function () {
    adjustQuantity(-1);
  });
  document.getElementById('btn-qty-plus').addEventListener('click', function () {
    adjustQuantity(1);
  });

  document
    .getElementById('btn-open-item-picker')
    .addEventListener('click', openItemPicker);

  document
    .getElementById('item-picker-modal')
    .addEventListener('change', function (event) {
      var target = event.target;
      if (target.id === 'item-filter-category') {
        itemPickerFilters.category = target.value;
        itemPickerFilters.itemId = '';
        itemPickerFilters.methodId = '';
        renderItemPickerModal();
        return;
      }
      if (target.id === 'item-filter-item') {
        itemPickerFilters.itemId = target.value;
        itemPickerFilters.methodId = '';
        renderItemPickerModal();
        return;
      }
      if (target.id === 'item-filter-method') {
        itemPickerFilters.methodId = target.value;
        renderItemPickerRows();
        var listWrap = document.querySelector('.item-picker-list-wrap');
        if (listWrap) {
          listWrap.scrollTop = 0;
        }
        return;
      }
      var rowCheckbox = target.closest('[data-item-picker-row]');
      if (rowCheckbox && !rowCheckbox.disabled) {
        var methodId = rowCheckbox.getAttribute('data-item-picker-row');
        if (rowCheckbox.checked) {
          itemPickerSelection[methodId] = true;
        } else {
          delete itemPickerSelection[methodId];
        }
        rowCheckbox
          .closest('tr')
          .classList.toggle('is-selected', rowCheckbox.checked);
        updateItemPickerSelectionState();
        return;
      }
      if (target.id === 'item-picker-select-all') {
        var availableRows = Array.prototype.slice.call(
          document.querySelectorAll(
            '#item-picker-body [data-item-picker-row]:not(:disabled)',
          ),
        );
        availableRows.forEach(function (checkbox) {
          checkbox.checked = target.checked;
          var key = checkbox.getAttribute('data-item-picker-row');
          if (target.checked) {
            itemPickerSelection[key] = true;
          } else {
            delete itemPickerSelection[key];
          }
          checkbox
            .closest('tr')
            .classList.toggle('is-selected', target.checked);
        });
        updateItemPickerSelectionState();
      }
    });

  document
    .getElementById('item-picker-modal')
    .addEventListener('click', function (event) {
      if (event.target.closest('input, button, select, label')) {
        return;
      }
      var row = event.target.closest('#item-picker-body tr');
      var checkbox = row && row.querySelector('[data-item-picker-row]');
      if (!checkbox || checkbox.disabled) {
        return;
      }
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    });

  document
    .getElementById('btn-confirm-item-picker')
    .addEventListener('click', confirmItemPicker);

  selectedItemsBody.addEventListener('click', function (event) {
    var remove = event.target.closest('[data-remove-item]');
    if (!remove) {
      return;
    }
    state.items.splice(Number(remove.getAttribute('data-remove-item')), 1);
    renderSelectedItems();
    updateLabDept();
    renderSummary();
  });

  $('sampler-select').addEventListener('change', function () {
    state.sampler = this.value || CURRENT_USER;
    renderSummary();
  });

  function syncOptionalChipState(key) {
    optionalFields
      .querySelectorAll('[data-optional-key="' + key + '"]')
      .forEach(function (button) {
        var active =
          button.getAttribute('data-optional-value') ===
          state.optionalValues[key];
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-pressed', String(active));
      });
  }

  optionalFields.addEventListener('click', function (event) {
    var chip = event.target.closest('[data-optional-key]');
    if (!chip) {
      return;
    }
    var key = chip.getAttribute('data-optional-key');
    var value = chip.getAttribute('data-optional-value');
    state.optionalValues[key] = state.optionalValues[key] === value ? '' : value;
    if (key === 'sampleType') {
      normalizeWeightState();
      renderOptionalFields();
    } else {
      syncOptionalChipState(key);
    }
    renderSummary();
  });

  optionalFields.addEventListener('change', function (event) {
    var optionalSelect = event.target.closest('[data-optional-select]');
    if (optionalSelect) {
      var key = optionalSelect.getAttribute('data-optional-select');
      state.optionalValues[key] = optionalSelect.value;
      if (key === 'sampleType') {
        normalizeWeightState();
        renderOptionalFields();
      }
      renderSummary();
      return;
    }
    var select = event.target.closest('[data-weight-unit-select]');
    if (!select) {
      return;
    }
    state.optionalValues.weightUnit = select.value;
  });

  function handleOptionalInput(event) {
    var input = event.target.closest('[data-optional-input]');
    if (!input) {
      return;
    }
    state.optionalValues[input.getAttribute('data-optional-input')] = input.value;
    renderSummary();
  }

  optionalFields.addEventListener('input', handleOptionalInput);
  optionalLongFields.addEventListener('input', handleOptionalInput);

  // 优先级渲染在 #priority-field 内，不在 #optional-fields 里，单独委托
  $('priority-field').addEventListener('change', function (event) {
    var select = event.target.closest('[data-optional-select]');
    if (!select) {
      return;
    }
    state.optionalValues[select.getAttribute('data-optional-select')] =
      select.value;
    renderSummary();
  });

  domainFields.addEventListener('click', function (event) {
    var chip = event.target.closest('[data-domain-key]');
    if (!chip) {
      return;
    }
    var key = chip.getAttribute('data-domain-key');
    var value = chip.getAttribute('data-domain-value');
    state.domainValues[key] = state.domainValues[key] === value ? '' : value;
    domainFields.querySelectorAll('[data-domain-key="' + key + '"]').forEach(function (button) {
      button.classList.toggle(
        'is-active',
        button.getAttribute('data-domain-value') === state.domainValues[key],
      );
    });
    renderSummary();
  });

  domainFields.addEventListener('change', function (event) {
    var select = event.target.closest('[data-domain-select]');
    if (!select) {
      return;
    }
    state.domainValues[select.getAttribute('data-domain-select')] = select.value;
    renderSummary();
  });

  domainFields.addEventListener('input', function (event) {
    var input = event.target.closest('[data-domain-input]');
    if (!input) {
      return;
    }
    state.domainValues[input.getAttribute('data-domain-input')] = input.value;
    renderSummary();
  });

  document.getElementById('requirement').addEventListener('input', function () {
    state.optionalValues.requirement = this.value;
  });

  document.getElementById('btn-photo-upload').addEventListener('click', function () {
    document.getElementById('photo-input').click();
  });

  document.getElementById('photo-input').addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    files.slice(0, 3).forEach(function (file) {
      SamplingCommon.readFileAsDataUrl(file, function (result) {
        state.photos.push(result);
        renderPhotos();
        renderSummary();
      });
    });
    this.value = '';
  });

  photoPreview.addEventListener('click', function (event) {
    var remove = event.target.closest('[data-remove-photo]');
    if (!remove) {
      return;
    }
    state.photos.splice(Number(remove.getAttribute('data-remove-photo')), 1);
    renderPhotos();
    renderSummary();
  });

  function firstFailedCheck() {
    var list = checks().filter(function (check) {
      return !check.hidden && !check.ok;
    });
    return list.length ? list[0].message : '';
  }

  function buildPayload() {
    var template = currentTemplate();
    var point = currentPoint();
    var payload = {
      mode: state.mode,
      methodLabel:
        state.mode === 'template' ? state.templateName : '临时登样',
      templateId: state.templateId,
      templateName: state.templateName,
      domain: state.domain,
      category: state.category,
      sampleName: state.sampleName.trim(),
      samplingAt: state.samplingAt,
      registeredBy: CURRENT_USER,
      registeredDept: '选矿厂 / 取样二班',
      pointId: state.pointId,
      pointName: state.pointName,
      area: state.area,
      workshop: state.workshop,
      team: state.team,
      line: state.line,
      shift: state.shift,
      labDept: state.labDept,
      items: JSON.parse(JSON.stringify(state.items)),
      sampler: state.sampler,
      photos: state.photos.slice(),
      optionalValues: JSON.parse(JSON.stringify(state.optionalValues)),
      domainValues: JSON.parse(JSON.stringify(state.domainValues)),
      templateSnapshot: template
        ? {
            id: template.id,
            code: template.code,
            name: template.name,
            domain: template.domain,
            category: template.category,
            optionalConfig: template.optionalConfig,
            domainConfig: template.domainConfig,
          }
        : null,
      processStage: state.optionalValues.processStage || '',
      requirement: state.optionalValues.requirement || '',
      remark: state.remark,
      auto: false,
    };
    if (state.mode === 'template' && state.domain !== '选矿生产') {
      payload.pointName = state.domainValues.pointName || state.pointName || '';
    }
    if (point) {
      payload.team = state.team || teamOf(point.workshop);
    }
    return payload;
  }

  function save(submit) {
    var failed = firstFailedCheck();
    if (failed) {
      SamplingCommon.toast(failed);
      renderSummary();
      return;
    }
    var payload = buildPayload();
    if (state.pointId) {
      STORE.bumpUsage('point', state.pointId);
    }
    if (state.templateId) {
      STORE.bumpUsage('template', state.templateId);
    }
    var count = editingRecord ? 1 : Math.max(1, Math.floor(Number(state.quantity) || 1));
    var message;
    if (editingRecord) {
      var updated = STORE.updateRecord(editingId, payload, submit);
      if (!updated) {
        SamplingCommon.toast('保存失败，请刷新后重试');
        return;
      }
      message = submit
        ? '已提交，样品编号保留'
        : '已保存修改';
    } else {
      STORE.createRecords(payload, count, submit ? 'pending' : 'draft');
      message = submit
        ? '已提交 ' + count + ' 条记录，已生成正式样品编号'
        : '已生成 ' + count + ' 条草稿';
    }
    STORE.saveMemory({
      mode: state.mode,
      area: state.area,
      workshop: state.workshop,
      pointId: state.pointId,
      domain: state.domain,
      category: state.category,
      templateId: state.templateId,
      sampleName: state.sampleName,
      sampler: state.sampler,
      labDept: state.labDept,
      items: state.items,
      optionalValues: state.optionalValues,
      domainValues: state.domainValues,
      remark: state.remark,
    });
    if (EMBEDDED) {
      window.parent.postMessage(
        {
          type: 'sampling-register:saved',
          tab: submit ? 'processed' : 'pending',
          message: message,
        },
        '*',
      );
      return;
    }
    window.location.href =
      'sampling-samples.html?tab=' +
      (submit ? 'processed' : 'pending') +
      '&flash=' +
      encodeURIComponent(message);
  }

  document.getElementById('btn-save-draft').addEventListener('click', function () {
    save(false);
  });
  document.getElementById('btn-submit').addEventListener('click', function () {
    save(true);
  });

  document
    .getElementById('btn-register-cancel')
    .addEventListener('click', function (event) {
      if (!EMBEDDED) {
        return;
      }
      event.preventDefault();
      window.parent.postMessage({ type: 'sampling-register:close' }, '*');
    });

  function applyMemory() {
    if (editingRecord) {
      return;
    }
    var memory = STORE.loadMemory();
    if (!memory) {
      return;
    }
    if (memory.mode === 'template') {
      var template = STORE.getTemplate(memory.templateId);
      if (template) {
        state.mode = 'template';
        state.domain = memory.domain || template.domain;
        state.category = memory.category || template.category;
        applyTemplate(template, true);
        if (memory.pointId && template.domain === '选矿生产') {
          var memoryPoint = STORE.getPoint(memory.pointId);
          if (isAuthorizedPoint(memoryPoint)) {
            applyPoint(memoryPoint, true);
          }
        }
        if (memory.sampleName) {
          state.sampleName = memory.sampleName;
        }
        if (memory.optionalValues) {
          state.optionalValues = Object.assign(
            {},
            state.optionalValues,
            memory.optionalValues,
          );
        }
        if (memory.domainValues) {
          state.domainValues = Object.assign(
            {},
            state.domainValues,
            memory.domainValues,
          );
        }
        if (memory.sampler) {
          state.sampler = memory.sampler;
        }
        if (memory.labDept) {
          state.labDept = memory.labDept;
        }
        if (memory.remark) {
          state.remark = memory.remark;
        }
      }
    } else {
      state.mode = 'temp';
      var point = memory.pointId ? STORE.getPoint(memory.pointId) : null;
      if (isAuthorizedPoint(point)) {
        state.area = point.area;
        state.workshop = point.workshop;
        applyPoint(point, false);
        if (memory.sampleName) {
          state.sampleName = memory.sampleName;
        }
        if (memory.optionalValues) {
          state.optionalValues = Object.assign(
            {},
            state.optionalValues,
            memory.optionalValues,
          );
        }
        if (memory.sampler) {
          state.sampler = memory.sampler;
        }
        if (memory.remark) {
          state.remark = memory.remark;
        }
        if (memory.items) {
          state.items = JSON.parse(JSON.stringify(memory.items));
          updateItemSelection();
          updateLabDept();
        }
      } else if (memory.area) {
        state.area = memory.area;
        state.workshop = memory.workshop || '';
      }
    }
    $('memory-hint').hidden = false;
  }

  $('btn-clear-memory').addEventListener('click', function () {
    STORE.clearMemory();
    $('memory-hint').hidden = true;
    state.sampleName = '';
    state.sampler = CURRENT_USER;
    state.optionalValues = {};
    state.domainValues = {};
    state.remark = '';
    state.photos = [];
    if (state.mode === 'temp') {
      state.pointId = '';
      state.pointName = '';
      state.line = '';
      state.team = '';
    }
    renderAll();
  });

  if (editingRecord) {
    state.shift = STORE.getShift(state.samplingAt);
    document.querySelectorAll('.register-mode-card').forEach(function (card) {
      card.classList.add('is-locked');
    });
    $('quantity').value = 1;
    $('quantity').disabled = true;
    $('btn-qty-minus').disabled = true;
    $('btn-qty-plus').disabled = true;
    $('register-status').textContent =
      editingRecord.status === 'returned' ? '已退回 · 修改后重新提交' : '草稿 · 未发号';
    $('btn-submit').textContent =
      editingRecord.status === 'returned' ? '重新提交' : '提交';
  } else {
    applyMemory();
    state.shift = STORE.getShift(state.samplingAt);
  }

  updateItemSelection();
  renderAll();
})();
