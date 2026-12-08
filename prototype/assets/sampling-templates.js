(function () {
  'use strict';

  var esc = SamplingCommon.esc;
  var STORE = SamplingStore;
  var view = {
    keyword: '',
    domain: '',
    category: '',
    status: '',
    page: 1,
    pageSize: 10,
    sort: 'updatedAt',
    direction: 'desc',
  };
  var draft = null;
  var editorTab = 'basic';
  var tableWrap = document.getElementById('templates-table-wrap');
  var tplPointFilters = { area: '', workshop: '' };
  var tplPointPickerSelection = {};
  var LABS = [
    '铜硫检测室',
    '贵金属检测室',
    '岩矿检测室',
    '环境检测室',
    '常规检测室',
  ];
  var SAMPLE_TYPES = ['固体', '液体', '气体'];
  var PRIORITY_OPTIONS = ['紧急', '常规'];
  var WEIGHT_UNITS = {
    固体: ['kg', 'g', 't'],
    液体: ['L', 'mL'],
    气体: ['m³', 'L'],
  };
  var ALL_WEIGHT_UNITS = ['kg', 'g', 't', 'L', 'mL', 'm³'];
  var PUBLIC_FIELDS = [
    { key: 'sampleName', label: '样品名称' },
    { key: 'samplingTime', label: '采样时间' },
    { key: 'quantity', label: '数量' },
    { key: 'priority', label: '优先级' },
    { key: 'items', label: '检测项目及方法' },
    { key: 'basis', label: '检测依据' },
    { key: 'labDept', label: '检测科室' },
    { key: 'sampler', label: '采样人' },
    { key: 'photos', label: '现场照片' },
  ];
  var DEFAULT_REQUIRED_PUBLIC_KEYS = [
    'sampleName',
    'samplingTime',
    'quantity',
    'items',
  ];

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

  function weightUnitsFor(sampleType) {
    return WEIGHT_UNITS[sampleType] || ALL_WEIGHT_UNITS;
  }

  function filterChipHtml(items, active, name) {
    return items
      .map(function (item) {
        return (
          '<option value="' +
          esc(item.value) +
          '"' +
          (String(active) === String(item.value) ? ' selected' : '') +
          '>' +
          esc(item.label) +
          '</option>'
        );
      })
      .join('');
  }

  function renderFilters() {
    document.getElementById('template-domain-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        STORE.DOMAINS.map(function (domain) {
          return { value: domain, label: domain };
        }),
      ),
      view.domain,
      'domain',
    );
    document.getElementById('template-category-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        STORE.CATEGORIES.map(function (category) {
          return { value: category, label: category };
        }),
      ),
      view.category,
      'category',
    );
    document.getElementById('template-status-filter').innerHTML = filterChipHtml(
      [
        { value: '', label: '全部' },
        { value: 'enabled', label: '已启用' },
        { value: 'disabled', label: '已停用' },
      ],
      view.status,
      'status',
    );
  }

  function filteredTemplates() {
    var keyword = view.keyword.toLowerCase();
    return STORE.state.templates
      .filter(function (template) {
        var haystack = [template.code, template.name, template.defaultSample]
          .join(' ')
          .toLowerCase();
        return (
          (!keyword || haystack.indexOf(keyword) !== -1) &&
          (!view.domain || template.domain === view.domain) &&
          (!view.category || template.category === view.category) &&
          (!view.status ||
            (view.status === 'enabled' ? template.enabled : !template.enabled))
        );
      })
      .sort(function (a, b) {
        var av = String(a[view.sort] || '');
        var bv = String(b[view.sort] || '');
        var result = av.localeCompare(bv, 'zh-CN');
        return view.direction === 'asc' ? result : -result;
      });
  }

  function pagerHtml(totalPages) {
    var html =
      '<button type="button" data-page="prev"' +
      (view.page <= 1 ? ' disabled' : '') +
      '>‹</button>';
    for (var i = 1; i <= totalPages; i += 1) {
      html +=
        '<button type="button" data-page="' +
        i +
        '"' +
        (i === view.page ? ' class="is-current"' : '') +
        '>' +
        i +
        '</button>';
    }
    html +=
      '<button type="button" data-page="next"' +
      (view.page >= totalPages ? ' disabled' : '') +
      '>›</button>';
    return html;
  }

  function templatePointNames(template) {
    var names = (template.pointIds || [])
      .map(function (id) {
        var point = STORE.getPoint(id);
        return point ? point.name : '';
      })
      .filter(Boolean);
    return names.length ? names.join('、') : '--';
  }

  function templateItemNames(template) {
    if (!template.items || !template.items.length) {
      return '--';
    }
    return (
      template.items.length +
      ' 项 · ' +
      template.items
        .map(function (item) {
          return item.name;
        })
        .join('、')
    );
  }

  function configSummary(template) {
    var show = PUBLIC_FIELDS.length;
    var required = 0;
    var publicConfig = normalizePublicConfig(template.publicConfig);
    PUBLIC_FIELDS.forEach(function (field) {
      if (publicConfig[field.key].required) {
        required += 1;
      }
    });
    ['optionalConfig', 'domainConfig'].forEach(function (scope) {
      var config = template[scope] || {};
      Object.keys(config).forEach(function (key) {
        if (config[key].show) {
          show += 1;
        }
        if (config[key].required) {
          required += 1;
        }
      });
    });
    return {
      show: show,
      required: required,
    };
  }

  function render() {
    renderFilters();
    var list = filteredTemplates();
    var totalPages = Math.max(1, Math.ceil(list.length / view.pageSize));
    if (view.page > totalPages) {
      view.page = totalPages;
    }
    var start = (view.page - 1) * view.pageSize;
    var rows = list.slice(start, start + view.pageSize);
    document.getElementById('templates-total').textContent =
      '共 ' + list.length + ' 个模板';
    document.getElementById('templates-pager').innerHTML = pagerHtml(totalPages);
    if (!rows.length) {
      document.getElementById('templates-tbody').innerHTML =
        SamplingCommon.emptyRow(
          11,
          '当前筛选没有模板',
          '<button type="button" class="btn btn-primary" id="empty-add-template">新增模板</button>',
        );
      var emptyAdd = document.getElementById('empty-add-template');
      if (emptyAdd) {
        emptyAdd.addEventListener('click', function () {
          openEditor();
        });
      }
      return;
    }
    document.getElementById('templates-tbody').innerHTML = rows
      .map(function (template, index) {
        var config = configSummary(template);
        return (
          '<tr data-id="' +
          template.id +
          '"><td class="col-index">' +
          (start + index + 1) +
          '</td>' +
          '<td><span class="sampling-mono is-copyable" data-copy-filter="' +
          esc(template.code) +
          '" data-copy-target="template-keyword">' +
          esc(template.code) +
          '</span></td>' +
          '<td><span class="cell-wrap is-copyable" data-copy-filter="' +
          esc(template.name) +
          '" data-copy-target="template-keyword">' +
          esc(template.name) +
          '</span></td>' +
          '<td><span class="cell-wrap">' +
          esc(template.domain) +
          ' · ' +
          esc(template.category) +
          '</span></td>' +
          '<td><span class="cell-wrap">' +
          esc(template.defaultSample) +
          '<small class="cell-sub">' +
          esc(template.defaultLabDept || '未设置科室') +
          '</small></span></td>' +
          '<td><span class="cell-wrap">' +
          esc(templatePointNames(template)) +
          '</span></td>' +
          '<td><span class="cell-wrap">' +
          esc(templateItemNames(template)) +
          '</span><small class="cell-sub">' +
          config.show +
          ' 显示 / ' +
          config.required +
          ' 必填</small></td>' +
          '<td><span class="status-tag ' +
          (template.enabled ? 'is-success' : 'is-neutral') +
          '">' +
          (template.enabled ? '已启用' : '已停用') +
          '</span><small class="cell-sub">' +
          esc(template.updatedAt) +
          '</small></td>' +
          '<td class="col-actions"><div class="row-actions">' +
          '<button type="button" class="link-btn" data-template-action="edit" data-id="' +
          template.id +
          '">编辑</button>' +
          '<button type="button" class="link-btn ' +
          (template.enabled ? 'link-danger' : '') +
          '" data-template-action="toggle" data-id="' +
          template.id +
          '">' +
          (template.enabled ? '停用' : '启用') +
          '</button>' +
          '</div></td></tr>'
        );
      })
      .join('');
    Array.prototype.forEach.call(
      document.querySelectorAll('.templates-table th[data-sort-key]'),
      function (th) {
        var key = th.getAttribute('data-sort-key');
        th.classList.toggle('is-sorted', view.sort === key);
        var indicator = th.querySelector('.sort-indicator');
        if (!indicator) {
          th.insertAdjacentHTML('beforeend', '<span class="sort-indicator"></span>');
          indicator = th.querySelector('.sort-indicator');
        }
        indicator.textContent =
          view.sort === key ? (view.direction === 'asc' ? '↑' : '↓') : '↕';
      },
    );
  }

  function defaultDomainConfig(domain) {
    var config = {};
    (STORE.DOMAIN_FIELDS[domain] || []).forEach(function (field) {
      config[field.key] = {
        show: domain === '选矿生产',
        required: false,
        defaultValue: '',
      };
    });
    return config;
  }

  function defaultPublicConfig() {
    var config = {};
    PUBLIC_FIELDS.forEach(function (field) {
      config[field.key] = {
        show: true,
        required: DEFAULT_REQUIRED_PUBLIC_KEYS.indexOf(field.key) !== -1,
      };
    });
    return config;
  }

  function normalizePublicConfig(config) {
    var normalized = defaultPublicConfig();
    PUBLIC_FIELDS.forEach(function (field) {
      var current = config && config[field.key];
      normalized[field.key] = {
        show: true,
        required: current ? !!current.required : normalized[field.key].required,
      };
    });
    return normalized;
  }

  function openEditor(template) {
    tplPointFilters = { area: '', workshop: '' };
    draft = template
      ? JSON.parse(JSON.stringify(template))
      : {
          id: '',
          code: '',
          name: '',
          domain: '选矿生产',
          category: '铜硫组',
          defaultSample: '',
          defaultQty: 1,
          defaultLabDept: '',
          defaultSampleType: '',
          defaultSampleMethod: '',
          defaultWeight: '',
          defaultWeightUnit: 'kg',
          defaultPriority: '',
          defaultStorage: '',
          defaultProcessStage: '',
          pointIds: [],
          enabled: false,
          items: [],
          publicConfig: defaultPublicConfig(),
          optionalConfig: {},
          domainConfig: defaultDomainConfig('选矿生产'),
          defaultPhoto: '',
          remark: '',
        };
    [
      'defaultSampleType',
      'defaultSampleMethod',
      'defaultWeight',
      'defaultWeightUnit',
      'defaultPriority',
      'defaultStorage',
      'defaultProcessStage',
    ].forEach(function (key) {
      if (draft[key] == null) {
        draft[key] = '';
      }
    });
    if (!draft.defaultWeightUnit) {
      draft.defaultWeightUnit = weightUnitsFor(draft.defaultSampleType)[0];
    }
    draft.publicConfig = normalizePublicConfig(draft.publicConfig);
    if (!draft.optionalConfig) {
      draft.optionalConfig = {};
    }
    if (!draft.domainConfig) {
      draft.domainConfig = defaultDomainConfig(draft.domain);
    }
    editorTab = 'basic';
    document.getElementById('template-editor-title').textContent = template
      ? '编辑登记模板'
      : '新增登记模板';
    document.getElementById('template-editor-status').textContent =
      draft.enabled ? '已启用' : '未启用';
    renderEditor();
    SamplingCommon.openDrawer('template-editor');
  }

  function selectOptionsHtml(options, selected) {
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

  function enabledPoints() {
    return STORE.state.points.filter(function (point) {
      return point.status === 'enabled';
    });
  }

  function selectedPointList() {
    return (draft.pointIds || [])
      .map(function (id) {
        return STORE.getPoint(id);
      })
      .filter(Boolean);
  }

  function tplPointFilterField(id, label, kind, options, value, disabled) {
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
      '" class="ui-select source-filter-select" data-tpl-point-filter="' +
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

  function tplPointFilterOptions() {
    var areaChips = [{ value: '', label: '全部区域' }].concat(
      SamplingCommon.stringOptions(STORE.AREAS),
    );
    var workshops = STORE.workshopsForArea(tplPointFilters.area);
    var workshopChips = [{ value: '', label: '全部车间' }].concat(
      SamplingCommon.stringOptions(workshops),
    );
    document.getElementById('template-point-filters').innerHTML =
      tplPointFilterField(
        'tpl-point-area',
        '采样区域',
        'area',
        areaChips,
        tplPointFilters.area,
        false,
      ) +
      tplPointFilterField(
        'tpl-point-workshop',
        '车间/工段/班组',
        'workshop',
        workshopChips,
        tplPointFilters.workshop,
        !tplPointFilters.area,
      );
  }

  function filteredTplPoints() {
    return STORE.pointsForArea(tplPointFilters.area, tplPointFilters.workshop)
      .filter(function (point) {
        return point.status === 'enabled';
      })
      .sort(function (a, b) {
        return STORE.usageOf('point', b.id) - STORE.usageOf('point', a.id);
      });
  }

  function tplPointRowHtml(point) {
    var selected = !!tplPointPickerSelection[point.id];
    return (
      '<label class="source-picker-row source-point-cols' +
      (selected ? ' is-selected' : '') +
      '">' +
      '<span class="source-picker-main"><strong>' +
      esc(point.name) +
      '</strong><small>' +
      esc(point.code) +
      '</small></span>' +
      '<span class="source-picker-clip" title="' +
      esc(point.line) +
      '">' +
      esc(point.line) +
      '</span>' +
      '<span class="source-picker-clip source-picker-workshop" title="' +
      esc(point.workshop) +
      '">' +
      esc(point.workshop) +
      '</span>' +
      '<span class="source-picker-clip" title="' +
      esc(point.sampleName) +
      '">' +
      esc(point.sampleName) +
      '</span>' +
      '<input type="checkbox" data-tpl-point-option="' +
      esc(point.id) +
      '"' +
      (selected ? ' checked' : '') +
      ' aria-label="选择' +
      esc(point.name) +
      '" />' +
      '</label>'
    );
  }

  function selectedPointIds() {
    return Object.keys(tplPointPickerSelection).filter(function (id) {
      return !!tplPointPickerSelection[id];
    });
  }

  function updatePointSummary() {
    var points = selectedPointList();
    var summary = document.getElementById('template-point-summary');
    var text = points.length
      ? points
          .slice(0, 3)
          .map(function (point) {
            return point.name;
          })
          .join('、') + (points.length > 3 ? ' 等 ' + points.length + ' 项' : '')
      : '请选择采样点';
    summary.textContent = text;
    summary.title = points.length
      ? points
          .map(function (point) {
            return point.name + ' · ' + point.code;
          })
          .join('\n')
      : '';
    summary.classList.toggle('is-placeholder', !points.length);
    document.getElementById('template-point-count').textContent =
      selectedPointIds().length;
  }

  function renderPointOptions() {
    var points = filteredTplPoints();
    document.getElementById('template-point-options').innerHTML = points.length
      ? '<div class="source-picker-row source-picker-head source-point-cols"><span>采样点</span><span>生产线</span><span>车间/工段/班组</span><span>样品名称</span><span></span></div>' +
        points.map(tplPointRowHtml).join('')
      : '<div class="source-picker-empty">当前筛选条件下暂无可用采样点</div>';
    document.getElementById('template-point-available').textContent =
      points.length;
    document.getElementById('template-point-count').textContent =
      selectedPointIds().length;
  }

  function renderTplPointPicker() {
    tplPointFilterOptions();
    renderPointOptions();
  }

  function openTplPointPicker() {
    tplPointFilters = { area: '', workshop: '' };
    tplPointPickerSelection = {};
    (draft.pointIds || []).forEach(function (id) {
      tplPointPickerSelection[id] = true;
    });
    renderTplPointPicker();
    ProtoUI.openModal('template-point-picker-modal');
    var listWrap = document.querySelector(
      '#template-point-picker-modal .source-list-scroll',
    );
    if (listWrap) {
      listWrap.scrollTop = 0;
    }
  }

  function confirmTplPointPicker() {
    draft.pointIds = selectedPointIds();
    ProtoUI.closeModal('template-point-picker-modal');
    updatePointSummary();
  }

  function renderTemplateBasic() {
    document.getElementById('template-code').value = draft.code || '';
    document.getElementById('template-name').value = draft.name || '';
    document.getElementById('template-default-sample').value =
      draft.defaultSample || '';
    document.getElementById('template-default-qty').value =
      draft.defaultQty || 1;
    document.getElementById('template-remark').value = draft.remark || '';
    document.getElementById('template-enabled').checked = !!draft.enabled;
    document.getElementById('template-editor-status').textContent =
      draft.enabled ? '已启用' : '未启用';

    var domains = STORE.DOMAINS.slice();
    if (draft.domain && domains.indexOf(draft.domain) === -1) {
      domains.push(draft.domain);
    }
    document.getElementById('template-domain').innerHTML = selectOptionsHtml(
      domains.map(function (domain) {
        return { value: domain, label: domain };
      }),
      draft.domain,
    );

    var categories = STORE.CATEGORIES.slice();
    if (draft.category && categories.indexOf(draft.category) === -1) {
      categories.push(draft.category);
    }
    document.getElementById('template-category').innerHTML = selectOptionsHtml(
      categories.map(function (category) {
        return { value: category, label: category };
      }),
      draft.category,
    );

    var labs = LABS.slice();
    if (draft.defaultLabDept && labs.indexOf(draft.defaultLabDept) === -1) {
      labs.push(draft.defaultLabDept);
    }
    document.getElementById('template-lab').innerHTML = selectOptionsHtml(
      [{ value: '', label: '未设置（按检测项目带出）' }].concat(
        labs.map(function (lab) {
          return { value: lab, label: lab };
        }),
      ),
      draft.defaultLabDept,
    );

    updatePointSummary();

    var photoPreviewBox = document.getElementById('tpl-photo-preview');
    var photoImg = document.getElementById('tpl-photo-img');
    if (draft.defaultPhoto) {
      photoPreviewBox.hidden = false;
      photoImg.src = draft.defaultPhoto;
    } else {
      photoPreviewBox.hidden = true;
      photoImg.removeAttribute('src');
    }
  }

  var tplItemPickerFilters = {
    category: '',
    itemId: '',
    methodId: '',
  };
  var tplItemPickerSelection = {};

  function tplItemPickerRows() {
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

  function tplItemPickerRowVisible(row) {
    return (
      (!tplItemPickerFilters.category ||
        row.category === tplItemPickerFilters.category) &&
      (!tplItemPickerFilters.itemId ||
        row.catalogId === tplItemPickerFilters.itemId) &&
      (!tplItemPickerFilters.methodId ||
        row.methodId === tplItemPickerFilters.methodId)
    );
  }

  function tplItemPickerRowExists(row) {
    return (draft.items || []).some(function (item) {
      return item.catalogId === row.catalogId && item.method === row.methodName;
    });
  }

  function updateTplItemPickerState() {
    var selectedCount = Object.keys(tplItemPickerSelection).length;
    var availableInputs = Array.prototype.slice.call(
      document.querySelectorAll(
        '#template-item-picker-body [data-tpl-item-picker-row]:not(:disabled)',
      ),
    );
    var checkedInputs = availableInputs.filter(function (input) {
      return input.checked;
    });
    var selectAll = document.getElementById('template-item-picker-select-all');
    selectAll.disabled = !availableInputs.length;
    selectAll.checked =
      availableInputs.length > 0 &&
      checkedInputs.length === availableInputs.length;
    selectAll.indeterminate =
      checkedInputs.length > 0 &&
      checkedInputs.length < availableInputs.length;
    document.getElementById(
      'template-item-picker-selected-count',
    ).textContent = selectedCount;
    var confirm = document.getElementById('template-item-picker-confirm');
    confirm.disabled = selectedCount === 0;
    confirm.textContent = selectedCount
      ? '加入检测项目 (' + selectedCount + ')'
      : '加入检测项目';
  }

  function renderTplItemPickerRows() {
    var rows = tplItemPickerRows().filter(tplItemPickerRowVisible);
    document.getElementById('template-item-picker-body').innerHTML = rows.length
      ? rows
          .map(function (row) {
            var existing = tplItemPickerRowExists(row);
            var checked = existing || !!tplItemPickerSelection[row.methodId];
            return (
              '<tr class="' +
              (existing ? 'is-existing' : '') +
              (checked ? ' is-selected' : '') +
              '"><td class="col-check"><input type="checkbox" data-tpl-item-picker-row="' +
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
    updateTplItemPickerState();
  }

  function renderTplItemPicker() {
    var allRows = tplItemPickerRows();
    var categories = unique(
      allRows.map(function (row) {
        return row.category;
      }),
    );
    if (categories.indexOf(tplItemPickerFilters.category) === -1) {
      tplItemPickerFilters.category = '';
    }
    var categorySelect = document.getElementById('template-item-filter-category');
    categorySelect.innerHTML = selectOptionsHtml(
      [{ value: '', label: '全部分类' }].concat(
        categories.map(function (category) {
          return { value: category, label: category };
        }),
      ),
      tplItemPickerFilters.category,
    );

    var categoryRows = allRows.filter(function (row) {
      return (
        !tplItemPickerFilters.category ||
        row.category === tplItemPickerFilters.category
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
        return option.value === tplItemPickerFilters.itemId;
      })
    ) {
      tplItemPickerFilters.itemId = '';
    }
    var itemSelect = document.getElementById('template-item-filter-item');
    itemSelect.innerHTML = selectOptionsHtml(
      itemOptions,
      tplItemPickerFilters.itemId,
    );

    var itemRows = categoryRows.filter(function (row) {
      return (
        !tplItemPickerFilters.itemId ||
        row.catalogId === tplItemPickerFilters.itemId
      );
    });
    var methodOptions = [{ value: '', label: '全部方法' }];
    itemRows.forEach(function (row) {
      methodOptions.push({
        value: row.methodId,
        label: tplItemPickerFilters.itemId
          ? row.methodName
          : row.itemName + ' · ' + row.methodName,
      });
    });
    if (
      !methodOptions.some(function (option) {
        return option.value === tplItemPickerFilters.methodId;
      })
    ) {
      tplItemPickerFilters.methodId = '';
    }
    var methodSelect = document.getElementById('template-item-filter-method');
    methodSelect.innerHTML = selectOptionsHtml(
      methodOptions,
      tplItemPickerFilters.methodId,
    );
    renderTplItemPickerRows();
  }

  function openTplItemPicker() {
    tplItemPickerFilters = { category: '', itemId: '', methodId: '' };
    tplItemPickerSelection = {};
    renderTplItemPicker();
    ProtoUI.openModal('template-item-picker-modal');
    var listWrap = document.querySelector('#template-item-picker-modal .item-picker-list-wrap');
    if (listWrap) {
      listWrap.scrollTop = 0;
    }
  }

  function confirmTplItemPicker() {
    var selectedRows = tplItemPickerRows().filter(function (row) {
      return tplItemPickerSelection[row.methodId];
    });
    var added = 0;
    selectedRows.forEach(function (row) {
      if (tplItemPickerRowExists(row)) {
        return;
      }
      draft.items.push({
        catalogId: row.catalogId,
        category: row.category,
        name: row.itemName,
        method: row.methodName,
        basis: row.basis,
        labDept: row.labDept,
      });
      if (!draft.defaultLabDept) {
        draft.defaultLabDept = row.labDept;
      }
      STORE.bumpUsage('item', row.catalogId);
      added += 1;
    });
    tplItemPickerSelection = {};
    ProtoUI.closeModal('template-item-picker-modal');
    renderTemplateItems();
    renderTemplateBasic();
    if (added) {
      SamplingCommon.toast('已加入 ' + added + ' 个检测项目');
    }
  }

  function renderTemplateItems() {
    var body = document.getElementById('template-items-body');
    document.getElementById('template-item-count').textContent =
      draft.items.length + ' 项';
    if (!draft.items.length) {
      body.innerHTML =
        '<tr><td colspan="6" class="table-empty-inline">尚未配置检测项目；启用模板前至少添加一项。</td></tr>';
      return;
    }
    body.innerHTML = draft.items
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
          '</td><td class="col-item-action"><button type="button" class="link-btn link-danger" data-tpl-remove-item="' +
          index +
          '">移除</button></td></tr>'
        );
      })
      .join('');
  }

  function configTable(scope, fields, options) {
    var settings = options || {};
    var head = settings.enableDefault
      ? '<div class="field-config-row is-head"><span>字段</span><span>显示</span><span>必填</span><span>默认值</span></div>'
      : '<div class="field-config-row is-head"><span>字段</span><span>显示</span><span>必填</span></div>';
    return (
      head +
      fields
        .map(function (field) {
          var config = (draft[scope] && draft[scope][field.key]) || {};
          var showChecked = settings.fixedShow ? true : !!config.show;
          var showDisabled = settings.fixedShow ? ' disabled' : '';
          var defaultValue = config.defaultValue || '';
          var defaultDisabled = settings.fixedShow || showChecked ? '' : ' disabled';
          var defaultCell = '';
          if (settings.enableDefault) {
            if (field.type === 'readonly') {
              defaultCell = '<span class="field-config-default">—</span>';
            } else if (field.type === 'chips') {
              var optionsHtml = field.options
                .map(function (option) {
                  return (
                    '<option value="' +
                    esc(option) +
                    '"' +
                    (String(defaultValue) === String(option) ? ' selected' : '') +
                    '>' +
                    esc(option) +
                    '</option>'
                  );
                })
                .join('');
              defaultCell =
                '<select class="ui-select" data-config-scope="' +
                scope +
                '" data-config-key="' +
                field.key +
                '" data-config-prop="defaultValue"' +
                defaultDisabled +
                '><option value="">请选择</option>' +
                optionsHtml +
                '</select>';
            } else if (field.type === 'textarea') {
              defaultCell =
                '<textarea data-config-scope="' +
                scope +
                '" data-config-key="' +
                field.key +
                '" data-config-prop="defaultValue"' +
                defaultDisabled +
                ' placeholder="' +
                esc(field.placeholder || '') +
                '">' +
                esc(defaultValue) +
                '</textarea>';
            } else {
              defaultCell =
                '<input type="text" data-config-scope="' +
                scope +
                '" data-config-key="' +
                field.key +
                '" data-config-prop="defaultValue"' +
                defaultDisabled +
                ' value="' +
                esc(defaultValue) +
                '" placeholder="' +
                esc(field.placeholder || '') +
                '" />';
            }
            defaultCell = '<div class="field-config-default">' + defaultCell + '</div>';
          }
          return (
            '<div class="field-config-row">' +
            '<span>' +
            esc(field.label) +
            '</span><label><input type="checkbox" data-config-scope="' +
            scope +
            '" data-config-key="' +
            field.key +
            '" data-config-prop="show"' +
            (showChecked ? ' checked' : '') +
            showDisabled +
            ' /></label><label><input type="checkbox" data-config-scope="' +
            scope +
            '" data-config-key="' +
            field.key +
            '" data-config-prop="required"' +
            (config.required ? ' checked' : '') +
            (config.show || settings.fixedShow ? '' : ' disabled') +
            ' /></label>' +
            defaultCell +
            '</div>'
          );
        })
        .join('')
    );
  }

  function renderFieldConfig() {
    document.getElementById('template-public-fields').innerHTML = configTable(
      'publicConfig',
      PUBLIC_FIELDS,
      { fixedShow: true },
    );
    document.getElementById('template-optional-fields').innerHTML = configTable(
      'optionalConfig',
      STORE.OPTIONAL_FIELDS.filter(function (field) {
        return field.key !== 'priority';
      }),
      { enableDefault: true },
    );
    document.getElementById('template-domain-label').textContent = draft.domain;
    document.getElementById('template-domain-fields').innerHTML = configTable(
      'domainConfig',
      STORE.DOMAIN_FIELDS[draft.domain] || [],
      { enableDefault: true },
    );
    var config = configSummary(draft);
    document.getElementById('template-field-count').textContent =
      config.show + ' 项显示 · ' + config.required + ' 项必填';
  }

  function renderEditorTabs() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.editor-tab'),
      function (tab) {
        var active = tab.getAttribute('data-editor-tab') === editorTab;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
      },
    );
    Array.prototype.forEach.call(
      document.querySelectorAll('[data-editor-pane]'),
      function (pane) {
        pane.hidden = pane.getAttribute('data-editor-pane') !== editorTab;
      },
    );
  }

  function renderEditor() {
    renderTemplateBasic();
    renderTemplateItems();
    renderFieldConfig();
    renderEditorTabs();
  }

  document.querySelector('.templates-table thead').addEventListener('click', function (event) {
    var th = event.target.closest('[data-sort-key]');
    if (!th) {
      return;
    }
    var key = th.getAttribute('data-sort-key');
    if (view.sort === key) {
      view.direction = view.direction === 'asc' ? 'desc' : 'asc';
    } else {
      view.sort = key;
      view.direction = 'desc';
    }
    render();
  });

  document.getElementById('template-keyword').addEventListener('input', function () {
    view.keyword = this.value.trim();
    view.page = 1;
    render();
  });

  document.querySelector('.sampling-filter-panel').addEventListener('change', function (event) {
    var select = event.target.closest('select[data-filter]');
    if (!select) {
      return;
    }
    view[select.getAttribute('data-filter')] = select.value;
    view.page = 1;
    render();
  });

  document.getElementById('btn-template-query').addEventListener('click', render);
  document.getElementById('btn-template-reset').addEventListener('click', function () {
    view = {
      keyword: '',
      domain: '',
      category: '',
      status: '',
      page: 1,
      pageSize: view.pageSize,
      sort: 'updatedAt',
      direction: 'desc',
    };
    document.getElementById('template-keyword').value = '';
    render();
  });

  document.getElementById('templates-page-size').addEventListener('change', function () {
    view.pageSize = Number(this.value) || 10;
    view.page = 1;
    render();
  });

  document.getElementById('templates-pager').addEventListener('click', function (event) {
    var button = event.target.closest('[data-page]');
    if (!button || button.disabled) {
      return;
    }
    var page = button.getAttribute('data-page');
    if (page === 'prev') {
      view.page = Math.max(1, view.page - 1);
    } else if (page === 'next') {
      view.page = Math.min(
        Math.max(1, Math.ceil(filteredTemplates().length / view.pageSize)),
        view.page + 1,
      );
    } else {
      view.page = Number(page);
    }
    render();
  });

  document.getElementById('btn-add-template').addEventListener('click', function () {
    openEditor();
  });

  document.getElementById('templates-tbody').addEventListener('click', function (event) {
    var button = event.target.closest('[data-template-action]');
    if (!button) {
      return;
    }
    var action = button.getAttribute('data-template-action');
    var id = button.getAttribute('data-id');
    var template = STORE.getTemplate(id);
    if (!template) {
      return;
    }
    if (action === 'edit') {
      openEditor(template);
      return;
    }
    if (action === 'toggle') {
      var result = STORE.toggleTemplate(id);
      if (!result.ok) {
        SamplingCommon.toast(result.error);
        return;
      }
      SamplingCommon.toast(result.template.enabled ? '模板已启用' : '模板已停用');
      render();
    }
  });

  document.getElementById('template-editor').addEventListener('click', function (event) {
    if (
      event.target.closest('[data-close-drawer]') ||
      event.target.classList.contains('drawer-mask') ||
      event.target.classList.contains('drawer-overlay')
    ) {
      // drawer closing
    }
    var tab = event.target.closest('[data-editor-tab]');
    if (tab) {
      editorTab = tab.getAttribute('data-editor-tab');
      renderEditorTabs();
      return;
    }
    var removeItem = event.target.closest('[data-tpl-remove-item]');
    if (removeItem) {
      draft.items.splice(Number(removeItem.getAttribute('data-tpl-remove-item')), 1);
      renderTemplateItems();
      return;
    }
  });

  document.getElementById('template-domain').addEventListener('change', function () {
    draft.domain = this.value;
    draft.domainConfig = defaultDomainConfig(draft.domain);
    renderTemplateBasic();
    renderFieldConfig();
  });

  document.getElementById('template-category').addEventListener('change', function () {
    draft.category = this.value;
  });

  document.getElementById('template-lab').addEventListener('change', function () {
    draft.defaultLabDept = this.value;
  });

  document
    .getElementById('template-point-filters')
    .addEventListener('change', function (event) {
      var select = event.target.closest('[data-tpl-point-filter]');
      if (!select) {
        return;
      }
      var kind = select.getAttribute('data-tpl-point-filter');
      if (kind === 'area') {
        tplPointFilters.area = select.value;
        tplPointFilters.workshop = '';
      } else if (kind === 'workshop') {
        tplPointFilters.workshop = select.value;
      }
      renderTplPointPicker();
    });

  document
    .getElementById('template-point-options')
    .addEventListener('change', function (event) {
      var checkbox = event.target.closest('[data-tpl-point-option]');
      if (!checkbox) {
        return;
      }
      var pointId = checkbox.getAttribute('data-tpl-point-option');
      if (checkbox.checked) {
        tplPointPickerSelection[pointId] = true;
      } else {
        delete tplPointPickerSelection[pointId];
      }
      checkbox.closest('.source-picker-row').classList.toggle('is-selected', checkbox.checked);
      document.getElementById('template-point-count').textContent =
        selectedPointIds().length;
    });

  document
    .getElementById('template-point-trigger')
    .addEventListener('click', openTplPointPicker);

  document
    .getElementById('template-point-confirm')
    .addEventListener('click', confirmTplPointPicker);

  document
    .getElementById('btn-tpl-new-point')
    .addEventListener('click', function () {
      window.location.href = 'sampling-points.html?action=add';
    });

  document
    .getElementById('template-open-item-picker')
    .addEventListener('click', openTplItemPicker);

  document
    .getElementById('template-item-picker-modal')
    .addEventListener('change', function (event) {
      var target = event.target;
      if (target.id === 'template-item-filter-category') {
        tplItemPickerFilters.category = target.value;
        tplItemPickerFilters.itemId = '';
        tplItemPickerFilters.methodId = '';
        renderTplItemPicker();
        return;
      }
      if (target.id === 'template-item-filter-item') {
        tplItemPickerFilters.itemId = target.value;
        tplItemPickerFilters.methodId = '';
        renderTplItemPicker();
        return;
      }
      if (target.id === 'template-item-filter-method') {
        tplItemPickerFilters.methodId = target.value;
        renderTplItemPickerRows();
        return;
      }
      var rowCheckbox = target.closest('[data-tpl-item-picker-row]');
      if (rowCheckbox && !rowCheckbox.disabled) {
        var methodId = rowCheckbox.getAttribute('data-tpl-item-picker-row');
        if (rowCheckbox.checked) {
          tplItemPickerSelection[methodId] = true;
        } else {
          delete tplItemPickerSelection[methodId];
        }
        rowCheckbox
          .closest('tr')
          .classList.toggle('is-selected', rowCheckbox.checked);
        updateTplItemPickerState();
        return;
      }
      if (target.id === 'template-item-picker-select-all') {
        var availableRows = Array.prototype.slice.call(
          document.querySelectorAll(
            '#template-item-picker-body [data-tpl-item-picker-row]:not(:disabled)',
          ),
        );
        availableRows.forEach(function (checkbox) {
          checkbox.checked = target.checked;
          var key = checkbox.getAttribute('data-tpl-item-picker-row');
          if (target.checked) {
            tplItemPickerSelection[key] = true;
          } else {
            delete tplItemPickerSelection[key];
          }
          checkbox
            .closest('tr')
            .classList.toggle('is-selected', target.checked);
        });
        updateTplItemPickerState();
      }
    });

  document
    .getElementById('template-item-picker-modal')
    .addEventListener('click', function (event) {
      if (event.target.closest('input, button, select, label')) {
        return;
      }
      var row = event.target.closest('#template-item-picker-body tr');
      var checkbox = row && row.querySelector('[data-tpl-item-picker-row]');
      if (!checkbox || checkbox.disabled) {
        return;
      }
      checkbox.checked = !checkbox.checked;
      checkbox.dispatchEvent(new Event('change', { bubbles: true }));
    });

  document
    .getElementById('template-item-picker-confirm')
    .addEventListener('click', confirmTplItemPicker);

  document.getElementById('template-public-fields').addEventListener('change', updateConfig);
  document.getElementById('template-optional-fields').addEventListener('change', updateConfig);
  document.getElementById('template-domain-fields').addEventListener('change', updateConfig);

  function updateConfig(event) {
    var target = event.target.closest('[data-config-scope]');
    if (!target) {
      return;
    }
    var scope = target.getAttribute('data-config-scope');
    var key = target.getAttribute('data-config-key');
    var prop = target.getAttribute('data-config-prop');
    draft[scope] = draft[scope] || {};
    draft[scope][key] = draft[scope][key] || {
      show: false,
      required: false,
      defaultValue: '',
    };
    if (prop === 'defaultValue') {
      draft[scope][key].defaultValue = target.value;
    } else {
      draft[scope][key][prop] = target.checked;
      if (prop === 'show' && !target.checked) {
        draft[scope][key].required = false;
        draft[scope][key].defaultValue = '';
      }
      if (prop === 'required' && target.checked) {
        draft[scope][key].show = true;
      }
    }
    renderFieldConfig();
  }

  document.getElementById('template-enabled').addEventListener('change', function () {
    draft.enabled = this.checked;
    document.getElementById('template-editor-status').textContent =
      draft.enabled ? '已启用' : '未启用';
  });

  document.getElementById('template-code').addEventListener('input', function () {
    draft.code = this.value;
  });
  document.getElementById('template-name').addEventListener('input', function () {
    draft.name = this.value;
  });
  document.getElementById('template-default-sample').addEventListener('input', function () {
    draft.defaultSample = this.value;
  });
  document.getElementById('template-default-qty').addEventListener('input', function () {
    draft.defaultQty = Number(this.value) || 1;
  });
  document.getElementById('template-remark').addEventListener('input', function () {
    draft.remark = this.value;
  });

  document.getElementById('tpl-photo-upload').addEventListener('click', function () {
    document.getElementById('tpl-photo-input').click();
  });
  document.getElementById('tpl-photo-input').addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) {
      return;
    }
    SamplingCommon.readFileAsDataUrl(file, function (result) {
      draft.defaultPhoto = result;
      renderTemplateBasic();
    });
    this.value = '';
  });
  document.getElementById('tpl-photo-clear').addEventListener('click', function () {
    draft.defaultPhoto = '';
    renderTemplateBasic();
  });

  document.getElementById('template-save').addEventListener('click', function () {
    if (!draft.code.trim() || !draft.name.trim() || !draft.defaultSample.trim()) {
      SamplingCommon.toast('请填写模板编码、模板名称和默认样品名称');
      return;
    }
    var payload = JSON.parse(JSON.stringify(draft));
    payload.code = payload.code.trim();
    payload.name = payload.name.trim();
    payload.defaultSample = payload.defaultSample.trim();
    payload.defaultQty = Math.max(1, Math.floor(Number(payload.defaultQty) || 1));
    var result = STORE.saveTemplate(payload);
    if (!result.ok) {
      SamplingCommon.toast(result.error);
      return;
    }
    SamplingCommon.closeDrawer('template-editor');
    SamplingCommon.toast('模板已保存');
    render();
  });

  document.getElementById('btn-export-templates').addEventListener('click', function () {
    var list = filteredTemplates();
    SamplingCommon.exportCsv(
      '登记模板_' + STORE.now().replace(/[: ]/g, '-') + '.csv',
      ['模板编码', '模板名称', '领域', '模板分类', '默认样品名称', '关联采样点', '检测项目', '默认检测科室', '状态', '最后更新'],
      list.map(function (template) {
        return [
          template.code,
          template.name,
          template.domain,
          template.category,
          template.defaultSample,
          templatePointNames(template),
          templateItemNames(template),
          template.defaultLabDept,
          template.enabled ? '已启用' : '已停用',
          template.updatedAt,
        ];
      }),
    );
  });

  SamplingCommon.bindCopy(tableWrap);
  SamplingCommon.flashFromQuery();
  SamplingCommon.syncMenuBadge();
  render();
})();
