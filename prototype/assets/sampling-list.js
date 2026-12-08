(function () {
  'use strict';

  var esc = SamplingCommon.esc;
  var STORE = SamplingStore;
  var DEFAULT_VIEW = {
    tab: 'pending',
    keyword: '',
    mode: '',
    status: '',
    dateFrom: '',
    dateTo: '',
    area: '',
    pointTemplate: '',
    shift: '',
    domain: '',
    workshop: '',
    line: '',
    item: '',
    lab: '',
    registeredBy: '',
    registeredDept: '',
    page: 1,
    pageSize: 20,
    sort: 'registeredAt',
    direction: 'desc',
    more: false,
  };
  var view = Object.assign({}, DEFAULT_VIEW);
  var selected = {};
  var currentRows = [];
  var currentDetailId = '';

  var tbody = document.getElementById('sampling-tbody');
  var tableWrap = document.getElementById('sampling-table-wrap');
  var batchbar = document.getElementById('batchbar');
  var morePanel = document.getElementById('more-filters');
  var filterPanel = document.querySelector('.sampling-filter-panel');
  var filterActions = document.querySelector('.sampling-filter-actions');
  var filterFoot = document.getElementById('filter-foot');
  var registerModal = document.getElementById('sampling-register-modal');
  var registerFrame = document.getElementById('sampling-register-frame');
  var registerModalTitle = document.getElementById(
    'sampling-register-modal-title',
  );
  var registerModalStatus = document.getElementById(
    'sampling-register-modal-status',
  );
  var btnMore = document.getElementById('btn-more');
  var btnQuery = document.getElementById('btn-query');
  var btnReset = document.getElementById('btn-reset');
  var checkAll = document.getElementById('check-all');
  var moreManuallySet = false;
  var resizeTimer = 0;
  var lastFilterWidth = 0;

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

  function statusOptions() {
    if (view.tab === 'pending') {
      return [
        { value: '', label: '全部' },
        { value: 'draft', label: '草稿' },
        { value: 'returned', label: '已退回' },
      ];
    }
    return [
      { value: '', label: '全部' },
      { value: 'pending', label: '待接样' },
      { value: 'received', label: '已接样' },
    ];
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
    document.getElementById('mode-filter').innerHTML = filterChipHtml(
      [
        { value: '', label: '全部' },
        { value: 'temp', label: '临时登样' },
        { value: 'template', label: '模板登记' },
      ],
      view.mode,
      'mode',
    );
    document.getElementById('status-filter').innerHTML = filterChipHtml(
      statusOptions(),
      view.status,
      'status',
    );
    document.getElementById('area-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        STORE.AREAS.map(function (area) {
          return { value: area, label: area };
        }),
      ),
      view.area,
      'area',
    );
    document.getElementById('shift-filter').innerHTML = filterChipHtml(
      ['', '早班', '中班', '晚班'].map(function (value) {
        return { value: value, label: value || '全部' };
      }),
      view.shift,
      'shift',
    );
    document.getElementById('domain-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        STORE.DOMAINS.map(function (domain) {
          return { value: domain, label: domain };
        }),
      ),
      view.domain,
      'domain',
    );
    var workshops = unique(
      STORE.state.points.map(function (point) {
        return point.workshop;
      }),
    );
    document.getElementById('workshop-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        workshops.map(function (workshop) {
          return { value: workshop, label: workshop };
        }),
      ),
      view.workshop,
      'workshop',
    );
    var recordLines = unique(
      STORE.LINES.concat(
        STORE.state.records.map(function (record) {
          return record.line;
        }),
      ),
    );
    document.getElementById('line-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        recordLines.map(function (line) {
          return { value: line, label: line };
        }),
      ),
      view.line,
      'line',
    );
    var labs = unique(
      STORE.state.records.map(function (record) {
        return record.labDept;
      }),
    );
    document.getElementById('lab-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        labs.map(function (lab) {
          return { value: lab, label: lab };
        }),
      ),
      view.lab,
      'lab',
    );
  }

  function textOf(value) {
    return String(value == null ? '' : value).toLowerCase();
  }

  function matches(record) {
    var keyword = textOf(view.keyword);
    var pointTemplate = textOf(view.pointTemplate);
    var item = textOf(view.item);
    var registeredBy = textOf(view.registeredBy);
    var registeredDept = textOf(view.registeredDept);
    var recordTime = String(record.samplingAt || '').replace(' ', 'T');
    var haystack = [
      record.sampleNo,
      record.sampleName,
      record.methodLabel,
      record.pointName,
      record.registeredBy,
    ]
      .join(' ')
      .toLowerCase();
    var pointTemplateText = [record.pointName, record.templateName]
      .join(' ')
      .toLowerCase();
    var itemText = (record.items || [])
      .map(function (entry) {
        return entry.category + ' ' + entry.name + ' ' + entry.method + ' ' + entry.basis;
      })
      .join(' ')
      .toLowerCase();
    return (
      SamplingCommon.recordMatchesTab(record, view.tab) &&
      (!keyword || haystack.indexOf(keyword) !== -1) &&
      (!view.mode || record.mode === view.mode) &&
      (!view.status || record.status === view.status) &&
      (!view.area || record.area === view.area) &&
      (!pointTemplate || pointTemplateText.indexOf(pointTemplate) !== -1) &&
      (!view.shift || record.shift === view.shift) &&
      (!view.domain || record.domain === view.domain) &&
      (!view.workshop || record.workshop === view.workshop) &&
      (!view.line || record.line === view.line) &&
      (!view.lab || record.labDept === view.lab) &&
      (!item || itemText.indexOf(item) !== -1) &&
      (!registeredBy || textOf(record.registeredBy).indexOf(registeredBy) !== -1) &&
      (!registeredDept ||
        textOf(record.registeredDept).indexOf(registeredDept) !== -1) &&
      (!view.dateFrom || recordTime >= view.dateFrom) &&
      (!view.dateTo ||
        recordTime <=
          (view.dateTo.length === 10 ? view.dateTo + 'T23:59' : view.dateTo))
    );
  }

  function filteredRecords() {
    return STORE.state.records.filter(matches).sort(function (a, b) {
      var av;
      var bv;
      if (view.sort === 'status') {
        av = SamplingCommon.statusText(a);
        bv = SamplingCommon.statusText(b);
      } else {
        av = String(a[view.sort] || '');
        bv = String(b[view.sort] || '');
      }
      var result = av.localeCompare(bv, 'zh-CN');
      return view.direction === 'asc' ? result : -result;
    });
  }

  function pagerHtml(totalPages) {
    var html = '<button type="button" data-page="prev"' + (view.page <= 1 ? ' disabled' : '') + '>‹</button>';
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

  function actionButtons(record) {
    var buttons = '';
    if (record.status === 'draft') {
      buttons +=
        '<button type="button" class="link-btn" data-action="submit" data-id="' +
        record.id +
        '">提交</button>' +
        '<button type="button" class="link-btn link-danger" data-action="delete" data-id="' +
        record.id +
        '">删除</button>';
    } else if (record.status === 'returned') {
      buttons +=
        '<button type="button" class="link-btn" data-action="submit" data-id="' +
        record.id +
        '">重新提交</button>';
    } else if (record.status === 'pending') {
      buttons +=
        '<button type="button" class="link-btn" data-action="detail" data-id="' +
        record.id +
        '">查看</button>' +
        '<button type="button" class="link-btn" data-action="withdraw" data-id="' +
        record.id +
        '">撤回</button>';
    } else {
      buttons +=
        '<button type="button" class="link-btn" data-action="detail" data-id="' +
        record.id +
        '">查看</button>';
    }
    return buttons;
  }

  function rowHtml(record, index) {
    var sampleNo = record.sampleNo
      ? '<span class="sampling-mono is-copyable" data-copy-filter="' +
        esc(record.sampleNo) +
        '" data-copy-target="filter-keyword">' +
        esc(record.sampleNo) +
        '</span>'
      : '<span class="sampling-muted">待发号</span>';
    var methodLabel =
      record.methodLabel || (record.mode === 'template' ? record.templateName : '临时登样');
    var method =
      '<span class="mode-tag ' +
      (record.mode === 'template' ? 'is-template' : '') +
      '">' +
      (record.mode === 'template' ? '模板' : '临时') +
      '</span><span class="method-name" title="' +
      esc(methodLabel) +
      '">' +
      esc(methodLabel) +
      '</span>';
    var registeredBy = record.auto
      ? '<span class="auto-tag">自动登样</span>'
      : '<span class="is-copyable" data-copy-filter="' +
        esc(record.registeredBy) +
        '" data-copy-target="filter-registered-by">' +
        esc(record.registeredBy) +
        '</span>';
    var items = record.items && record.items.length
      ? '<span class="cell-wrap" title="' +
        esc(SamplingCommon.itemFullNames(record.items)) +
        '">' +
        esc(SamplingCommon.itemFullNames(record.items)) +
        '</span>'
      : '<span class="sampling-muted">待接样补充</span>';
    return (
      '<tr data-id="' +
      record.id +
      '">' +
      '<td class="col-check"><input type="checkbox" class="row-check" data-id="' +
      record.id +
      '"' +
      (selected[record.id] ? ' checked' : '') +
      ' aria-label="选择 ' +
      esc(record.sampleNo || record.sampleName) +
      '" /></td>' +
      '<td class="col-index">' +
      (index + 1) +
      '</td>' +
      '<td class="col-sample-no">' +
      sampleNo +
      '</td>' +
      '<td class="col-status">' +
      SamplingCommon.statusBadge(record.status) +
      '</td>' +
      '<td class="col-sample-name"><span class="cell-wrap is-copyable" title="' +
      esc(record.sampleName) +
      '" data-copy-filter="' +
      esc(record.sampleName) +
      '" data-copy-target="filter-keyword">' +
      esc(record.sampleName) +
      '</span></td>' +
      '<td class="col-method">' +
      method +
      '</td>' +
      '<td class="col-time">' +
      esc(record.registeredAt || '--') +
      '</td>' +
      '<td class="col-dept"><span class="cell-wrap" title="' +
      esc(record.registeredDept || '--') +
      '">' +
      esc(record.registeredDept || '--') +
      '</span></td>' +
      '<td class="col-point"><span class="cell-wrap is-copyable" title="' +
      esc(record.pointName || '--') +
      '" data-copy-filter="' +
      esc(record.pointName) +
      '" data-copy-target="filter-keyword">' +
      esc(record.pointName || '--') +
      '</span></td>' +
      '<td class="col-line">' +
      esc(record.line || '--') +
      '</td>' +
      '<td class="col-area">' +
      esc(record.area || '--') +
      '</td>' +
      '<td class="col-workshop"><span class="cell-wrap" title="' +
      esc(record.workshop || '--') +
      '">' +
      esc(record.workshop || '--') +
      '</span></td>' +
      '<td class="col-person">' +
      registeredBy +
      '</td>' +
      '<td class="col-lab">' +
      esc(record.labDept || '待确认') +
      '</td>' +
      '<td class="col-items">' +
      items +
      '</td>' +
      '<td class="col-shift"><span class="shift-tag">' +
      esc(record.shift || '--') +
      '</span></td>' +
      '<td class="col-actions"><div class="row-actions">' +
      actionButtons(record) +
      '</div></td>' +
      '</tr>'
    );
  }

  function updateSummary() {
    var counts = STORE.tabCounts();
    document.getElementById('tab-count-pending').textContent = counts.pending;
    document.getElementById('tab-count-processed').textContent = counts.processed;
    Array.prototype.forEach.call(document.querySelectorAll('.sampling-tab'), function (tab) {
      var active = tab.getAttribute('data-tab') === view.tab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    SamplingCommon.syncMenuBadge();
  }

  function updateSortHeaders() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.sampling-table th[data-sort-key]'),
      function (th) {
        var key = th.getAttribute('data-sort-key');
        th.classList.toggle('is-sorted', view.sort === key);
        var existing = th.querySelector('.sort-indicator');
        if (!existing) {
          th.insertAdjacentHTML('beforeend', '<span class="sort-indicator"></span>');
          existing = th.querySelector('.sort-indicator');
        }
        existing.textContent =
          view.sort === key ? (view.direction === 'asc' ? '↑' : '↓') : '↕';
      },
    );
  }

  function selectedRecords() {
    return Object.keys(selected)
      .map(function (id) {
        return STORE.getRecord(id);
      })
      .filter(Boolean);
  }

  function updateBatchbar() {
    var records = selectedRecords();
    if (!records.length) {
      batchbar.hidden = true;
      return;
    }
    batchbar.hidden = false;
    document.getElementById('selected-count').textContent = records.length;
    var statuses = unique(
      records.map(function (record) {
        return record.status;
      }),
    );
    var allPending = statuses.length === 1 && (statuses[0] === 'draft' || statuses[0] === 'returned');
    var allDraft = statuses.length === 1 && statuses[0] === 'draft';
    var allPendingSample = statuses.length === 1 && statuses[0] === 'pending';
    document.getElementById('btn-batch-submit').hidden = !allPending;
    document.getElementById('btn-batch-delete').hidden = !allDraft;
    document.getElementById('btn-batch-withdraw').hidden = !allPendingSample;
    if (allPending) {
      document.getElementById('btn-batch-submit').textContent =
        statuses[0] === 'returned' ? '批量重新提交' : '批量提交';
    }
    var hint = document.getElementById('selection-hint');
    if (!allPending && !allPendingSample) {
      hint.textContent = '所选记录状态不一致或包含已接样记录，请只选择同一状态的待处理记录';
    } else if (statuses[0] === 'returned') {
      hint.textContent = '重新提交将保留原样品编号';
    } else if (statuses[0] === 'draft') {
      hint.textContent = '提交后生成正式样品编号';
    } else {
      hint.textContent = '撤回后保留样品编号，记录回到待处理';
    }
  }

  function clearSelection() {
    selected = {};
    if (checkAll) {
      checkAll.checked = false;
    }
    updateBatchbar();
  }

  function openRegisterModal(id) {
    var record = id ? STORE.getRecord(id) : null;
    var title = '登记采样样品';
    var status = '新建登记';
    if (record) {
      if (record.status === 'returned') {
        title = '修改退回样品';
        status = '已退回 · 修改后重新提交';
      } else {
        title = '编辑草稿';
        status = '草稿 · 未发号';
      }
    }
    registerModalTitle.textContent = title;
    registerModalStatus.textContent = status;
    registerModal.classList.add('is-open');
    registerModal.setAttribute('aria-hidden', 'false');
    registerFrame.src =
      'sampling-register.html?embed=1' +
      (id ? '&id=' + encodeURIComponent(id) : '') +
      '&_=' +
      Date.now();
  }

  function closeRegisterModal() {
    registerModal.classList.remove('is-open');
    registerModal.setAttribute('aria-hidden', 'true');
  }

  function render() {
    renderFilters();
    updateSummary();
    updateSortHeaders();
    var list = filteredRecords();
    var totalPages = Math.max(1, Math.ceil(list.length / view.pageSize));
    if (view.page > totalPages) {
      view.page = totalPages;
    }
    var start = (view.page - 1) * view.pageSize;
    currentRows = list.slice(start, start + view.pageSize);
    if (!currentRows.length) {
      tbody.innerHTML = SamplingCommon.emptyRow(
        17,
        '当前筛选没有记录',
        '<button type="button" class="btn btn-primary" data-open-register>登记样品</button>',
      );
    } else {
      tbody.innerHTML = currentRows
        .map(function (record, index) {
          return rowHtml(record, start + index);
        })
        .join('');
    }
    document.getElementById('sampling-total').textContent = '共 ' + list.length + ' 条';
    document.getElementById('sampling-pager').innerHTML = pagerHtml(totalPages);
    checkAll.checked =
      currentRows.length > 0 &&
      currentRows.every(function (record) {
        return selected[record.id];
      });
    updateBatchbar();
  }

  function setView(key, value) {
    view[key] = value;
    view.page = 1;
    clearSelection();
    render();
  }

  function advancedFiltersFit() {
    // 筛选区已改为栅格布局，高级筛选不再按宽度自动展开，统一由「更多筛选」手动控制
    return false;
  }

  // 展开高级筛选时，搜索/重置沉到筛选区最底部；收起时回到第二行
  function layoutFilterActions(expanded) {
    if (!filterActions || !filterFoot) {
      return;
    }
    if (expanded) {
      filterFoot.appendChild(btnReset);
      filterFoot.appendChild(btnQuery);
      filterFoot.hidden = false;
    } else {
      filterActions.insertBefore(btnReset, btnMore);
      filterActions.insertBefore(btnQuery, btnMore);
      filterFoot.hidden = true;
    }
  }

  function applyMoreState() {
    morePanel.hidden = !view.more;
    btnMore.classList.toggle('is-open', view.more);
    document.getElementById('btn-more-label').textContent = view.more
      ? '收起'
      : '展开';
    layoutFilterActions(view.more);
  }

  function syncMoreState(forceAuto) {
    if (forceAuto || !moreManuallySet) {
      view.more = advancedFiltersFit();
    }
    applyMoreState();
  }

  function bindInput(id, key) {
    var el = document.getElementById(id);
    if (!el) {
      return;
    }
    el.addEventListener('input', function () {
      setView(key, el.value.trim());
    });
    el.addEventListener('change', function () {
      setView(key, el.value.trim());
    });
  }

  document.querySelector('.sampling-filter-panel').addEventListener('change', function (event) {
    var select = event.target.closest('select[data-filter]');
    if (!select) {
      return;
    }
    setView(select.getAttribute('data-filter'), select.value);
  });

  document.querySelector('.sampling-tabs').addEventListener('click', function (event) {
    var tab = event.target.closest('[data-tab]');
    if (!tab) {
      return;
    }
    view.tab = tab.getAttribute('data-tab');
    view.status = '';
    view.page = 1;
    clearSelection();
    render();
  });

  bindInput('filter-keyword', 'keyword');
  bindInput('filter-item', 'item');
  bindInput('filter-registered-by', 'registeredBy');
  bindInput('filter-registered-dept', 'registeredDept');

  // 采样时间：单框展示范围，点开后在下方选择起止日期
  (function bindDateRange() {
    var trigger = document.getElementById('filter-date-range');
    var pop = document.getElementById('date-range-pop');
    var fromEl = document.getElementById('filter-date-from');
    var toEl = document.getElementById('filter-date-to');
    if (!trigger || !pop || !fromEl || !toEl) {
      return;
    }

    function syncRangeText() {
      if (!fromEl.value && !toEl.value) {
        trigger.value = '';
        return;
      }
      trigger.value =
        (fromEl.value || '开始日期') + ' ~ ' + (toEl.value || '结束日期');
    }

    trigger.addEventListener('click', function () {
      pop.hidden = !pop.hidden;
    });

    pop.querySelector('[data-range-ok]').addEventListener('click', function () {
      setView('dateFrom', fromEl.value);
      setView('dateTo', toEl.value);
      syncRangeText();
      pop.hidden = true;
    });

    pop
      .querySelector('[data-range-clear]')
      .addEventListener('click', function () {
        fromEl.value = '';
        toEl.value = '';
        setView('dateFrom', '');
        setView('dateTo', '');
        syncRangeText();
        pop.hidden = true;
      });

    document.addEventListener('click', function (event) {
      if (pop.hidden || event.target.closest('#date-range')) {
        return;
      }
      pop.hidden = true;
    });
  })();

  document.getElementById('btn-query').addEventListener('click', function () {
    render();
  });

  document.getElementById('btn-reset').addEventListener('click', function () {
    var tab = view.tab;
    view = Object.assign({}, DEFAULT_VIEW, { tab: tab });
    document.getElementById('filter-keyword').value = '';
    document.getElementById('filter-item').value = '';
    document.getElementById('filter-registered-by').value = '';
    document.getElementById('filter-registered-dept').value = '';
    ['filter-date-from', 'filter-date-to'].forEach(function (id) {
      document.getElementById(id).value = '';
    });
    document.getElementById('filter-date-range').value = '';
    moreManuallySet = false;
    syncMoreState(true);
    clearSelection();
    render();
  });

  btnMore.addEventListener('click', function () {
    view.more = !view.more;
    moreManuallySet = true;
    applyMoreState();
  });

  document.getElementById('sampling-page-size').addEventListener('change', function () {
    view.pageSize = Number(this.value) || 20;
    view.page = 1;
    render();
  });

  document.getElementById('sampling-pager').addEventListener('click', function (event) {
    var button = event.target.closest('[data-page]');
    if (!button || button.disabled) {
      return;
    }
    var page = button.getAttribute('data-page');
    if (page === 'prev') {
      view.page = Math.max(1, view.page - 1);
    } else if (page === 'next') {
      view.page = Math.min(
        Math.max(1, Math.ceil(filteredRecords().length / view.pageSize)),
        view.page + 1,
      );
    } else {
      view.page = Number(page);
    }
    render();
  });

  document.querySelector('.sampling-table thead').addEventListener('click', function (event) {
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

  checkAll.addEventListener('change', function () {
    currentRows.forEach(function (record) {
      if (checkAll.checked) {
        selected[record.id] = true;
      } else {
        delete selected[record.id];
      }
    });
    render();
  });

  tbody.addEventListener('change', function (event) {
    var check = event.target.closest('.row-check');
    if (!check) {
      return;
    }
    var id = check.getAttribute('data-id');
    if (check.checked) {
      selected[id] = true;
    } else {
      delete selected[id];
    }
    updateBatchbar();
    checkAll.checked =
      currentRows.length > 0 &&
      currentRows.every(function (record) {
        return selected[record.id];
      });
  });

  function findRecord(id) {
    return STORE.getRecord(id);
  }

  function deleteOne(id) {
    var record = findRecord(id);
    if (!record) {
      return;
    }
    SamplingCommon.confirm(
      '删除后该草稿记录不可恢复，确定删除？',
      function () {
        STORE.deleteRecords([id]);
        delete selected[id];
        SamplingCommon.toast('草稿已删除');
        render();
      },
      { title: '删除草稿', confirmText: '删除', danger: true },
    );
  }

  function withdrawOne(id) {
    var record = findRecord(id);
    if (!record) {
      return;
    }
    SamplingCommon.confirm(
      '撤回后记录回到待处理草稿，样品编号保留。确定撤回？',
      function () {
        STORE.withdrawRecords([id]);
        delete selected[id];
        SamplingCommon.toast('已撤回为草稿');
        render();
      },
      { title: '撤回待接样', confirmText: '撤回' },
    );
  }

  function detailRow(label, value, full) {
    return (
      '<div class="detail-row' +
      (full ? ' full' : '') +
      '"><span class="detail-key">' +
      esc(label) +
      '</span><span class="detail-val">' +
      (value || '--') +
      '</span></div>'
    );
  }

  function detailSection(title, content, note) {
    return (
      '<section class="detail-section"><div class="detail-section-title">' +
      esc(title) +
      '</div>' +
      (note ? '<p class="detail-note">' + esc(note) + '</p>' : '') +
      content +
      '</section>'
    );
  }

  function detailItems(record) {
    if (!record.items || !record.items.length) {
      return '<p class="detail-empty">未选择检测项目，由接样环节补充。</p>';
    }
    return (
      '<div class="detail-item-table-wrap"><table class="detail-item-table"><thead><tr>' +
      '<th>检测分类</th><th>检测项目</th><th>检测方法</th><th>检测依据</th><th>默认科室</th>' +
      '</tr></thead><tbody>' +
      record.items
        .map(function (item) {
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
            '</td></tr>'
          );
        })
        .join('') +
      '</tbody></table></div>'
    );
  }

  function detailDomain(record) {
    if (record.mode !== 'template' || !record.domain) {
      return '';
    }
    var fields = STORE.DOMAIN_FIELDS[record.domain] || [];
    var rows = fields
      .filter(function (field) {
        return record.domainValues && record.domainValues[field.key];
      })
      .map(function (field) {
        return detailRow(field.label, esc(record.domainValues[field.key]));
      })
      .join('');
    return detailSection(
      '模板与领域字段',
      '<div class="detail-grid">' +
        detailRow('模板名称', esc(record.templateName || record.methodLabel)) +
        detailRow('领域', esc(record.domain)) +
        detailRow('模板分类', esc(record.category)) +
        rows +
        '</div>',
      '模板内容按登记时固化，后续修改模板不会改变这条记录。',
    );
  }

  function detailTimeline(record) {
    return (
      '<div class="detail-timeline">' +
      (record.history || [])
        .map(function (item) {
          return (
            '<div class="timeline-item is-' +
            (item.tone || 'neutral') +
            '"><span class="timeline-dot"></span><div class="timeline-body">' +
            '<strong>' +
            esc(item.label) +
            '</strong><span>' +
            esc(item.at) +
            ' · ' +
            esc(item.by) +
            '</span>' +
            (item.note ? '<small>' + esc(item.note) + '</small>' : '') +
            '</div></div>'
          );
        })
        .join('') +
      '</div>'
    );
  }

  function openDetail(id) {
    var record = findRecord(id);
    if (!record) {
      return;
    }
    currentDetailId = id;
    document.getElementById('sampling-detail-title').textContent =
      record.sampleName + ' · 样品详情';
    document.getElementById('sampling-detail-subtitle').textContent =
      (record.sampleNo || '草稿未发号') + ' · ' + SamplingCommon.statusText(record);
    var basic =
      '<div class="detail-grid">' +
      detailRow('样品名称', esc(record.sampleName)) +
      detailRow('登记方式', SamplingCommon.modeTag(record) + esc(record.methodLabel)) +
      detailRow('采样时间', esc(record.samplingAt)) +
      detailRow('班次', esc(record.shift)) +
      detailRow('样品数量', '1 条独立样品') +
      detailRow('检测科室', esc(record.labDept || '待确认')) +
      '</div>';
    var sampling =
      '<div class="detail-grid">' +
      detailRow('采样区域', esc(record.area || '--')) +
      detailRow('车间/工段/班组', esc(record.workshop || '--')) +
      detailRow('生产线', esc(record.line || '--')) +
      detailRow('采样点', esc(record.pointName || '--')) +
      detailRow('采样人', esc(record.sampler || '未选择')) +
      detailRow('登样部门', esc(record.registeredDept || '--')) +
      '</div>';
    var registration =
      '<div class="detail-grid">' +
      detailRow('登样人', esc(record.registeredBy)) +
      detailRow('登样时间', esc(record.registeredAt)) +
      detailRow('当前状态', SamplingCommon.statusBadge(record.status)) +
      detailRow('来源', record.auto ? '自动下样规则' : '手工登记') +
      '</div>';
    var photos = '';
    if (record.photos && record.photos.length) {
      photos =
        '<div class="detail-photo-grid">' +
        record.photos
          .map(function (src, index) {
            return (
              '<button type="button" class="detail-photo" data-photo="' +
              index +
              '"><img src="' +
              esc(src) +
              '" alt="现场照片 ' +
              (index + 1) +
              '" /></button>'
            );
          })
          .join('') +
        '</div>';
    } else {
      photos = '<p class="detail-empty">未上传现场照片（非必填）。</p>';
    }
    document.getElementById('sampling-detail-body').innerHTML =
      '<div class="detail-hero">' +
      '<div><span class="sampling-mono">' +
      esc(record.sampleNo || '草稿未发号') +
      '</span>' +
      SamplingCommon.statusBadge(record.status) +
      '</div><strong>' +
      esc(record.sampleName) +
      '</strong></div>' +
      detailSection('基本信息', basic) +
      detailSection('采样信息', sampling) +
      detailSection('检测项目', detailItems(record)) +
      detailDomain(record) +
      detailSection('登记信息', registration) +
      detailSection('现场照片', photos) +
      detailSection('状态流转', detailTimeline(record));
    var foot = '<button type="button" class="btn btn-default" data-close-drawer>关闭</button>';
    if (record.status === 'draft' || record.status === 'returned') {
      foot +=
        '<button type="button" class="btn btn-primary" data-detail-action="submit">' +
        (record.status === 'returned' ? '重新提交' : '提交') +
        '</button>';
    } else if (record.status === 'pending') {
      foot +=
        '<button type="button" class="btn btn-default" data-detail-action="withdraw">撤回</button>';
    }
    document.getElementById('sampling-detail-foot').innerHTML = foot;
    SamplingCommon.openDrawer('sampling-detail-drawer');
  }

  tbody.addEventListener('click', function (event) {
    var button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }
    var action = button.getAttribute('data-action');
    var id = button.getAttribute('data-id');
    if (action === 'detail') {
      openDetail(id);
      return;
    }
    if (action === 'submit') {
      openRegisterModal(id);
      return;
    }
    if (action === 'delete') {
      deleteOne(id);
      return;
    }
    if (action === 'withdraw') {
      withdrawOne(id);
    }
  });

  document.getElementById('sampling-detail-foot').addEventListener('click', function (event) {
    var button = event.target.closest('[data-detail-action]');
    if (!button) {
      return;
    }
    var action = button.getAttribute('data-detail-action');
    ProtoUI.closeDrawer('sampling-detail-drawer');
    if (action === 'submit') {
      openRegisterModal(currentDetailId);
    } else if (action === 'withdraw') {
      withdrawOne(currentDetailId);
    }
  });

  document.addEventListener('click', function (event) {
    if (!event.target.closest('[data-open-register]')) {
      return;
    }
    openRegisterModal('');
  });

  registerModal.addEventListener('click', function (event) {
    if (
      event.target === registerModal ||
      event.target.closest('[data-close-register]')
    ) {
      closeRegisterModal();
    }
  });

  window.addEventListener('message', function (event) {
    if (!registerFrame.contentWindow || event.source !== registerFrame.contentWindow) {
      return;
    }
    var data = event.data || {};
    if (data.type === 'sampling-register:close') {
      closeRegisterModal();
      if (data.message) {
        SamplingCommon.toast(data.message);
      }
      return;
    }
    if (data.type !== 'sampling-register:saved') {
      return;
    }
    closeRegisterModal();
    window.setTimeout(function () {
      STORE.reload();
      view.tab = data.tab === 'processed' ? 'processed' : 'pending';
      view.status = '';
      view.page = 1;
      clearSelection();
      render();
      SamplingCommon.syncMenuBadge();
      SamplingCommon.toast(data.message || '登记信息已保存');
    }, 80);
  });

  document.getElementById('sampling-detail-body').addEventListener('click', function (event) {
    var photo = event.target.closest('[data-photo]');
    if (!photo) {
      return;
    }
    var img = photo.querySelector('img');
    if (img) {
      ProtoUI.preview(img.src, img.alt);
    }
  });

  function batchAction(action) {
    var records = selectedRecords();
    if (!records.length) {
      return;
    }
    var ids = records.map(function (record) {
      return record.id;
    });
    var count = ids.length;
    if (action === 'submit') {
      SamplingCommon.confirm(
        '将批量提交 ' + count + ' 条记录并生成正式样品编号，确定继续？',
        function () {
          STORE.submitRecords(ids);
          clearSelection();
          SamplingCommon.toast('已提交 ' + count + ' 条记录');
          render();
        },
        { title: '批量提交', confirmText: '提交' },
      );
    } else if (action === 'delete') {
      SamplingCommon.confirm(
        '将删除 ' + count + ' 条草稿，删除后不可恢复，确定继续？',
        function () {
          STORE.deleteRecords(ids);
          clearSelection();
          SamplingCommon.toast('已删除 ' + count + ' 条草稿');
          render();
        },
        { title: '批量删除', confirmText: '删除', danger: true },
      );
    } else if (action === 'withdraw') {
      SamplingCommon.confirm(
        '将撤回 ' + count + ' 条待接样记录，样品编号保留，确定继续？',
        function () {
          STORE.withdrawRecords(ids);
          clearSelection();
          SamplingCommon.toast('已撤回 ' + count + ' 条记录');
          render();
        },
        { title: '批量撤回', confirmText: '撤回' },
      );
    }
  }

  document.getElementById('btn-batch-submit').addEventListener('click', function () {
    batchAction('submit');
  });
  document.getElementById('btn-batch-delete').addEventListener('click', function () {
    batchAction('delete');
  });
  document.getElementById('btn-batch-withdraw').addEventListener('click', function () {
    batchAction('withdraw');
  });
  document.getElementById('btn-clear-selection').addEventListener('click', function () {
    clearSelection();
    render();
  });

  document.getElementById('btn-export').addEventListener('click', function () {
    var list = filteredRecords();
    SamplingCommon.exportCsv(
      '采样样品登记_' + STORE.now().replace(/[: ]/g, '-') + '.csv',
      [
        '样品编号',
        '状态',
        '样品名称',
        '登记方式',
        '登样时间',
        '登样部门',
        '采样点',
        '生产线',
        '采样区域',
        '车间',
        '登样人',
        '检测科室',
        '检测项目',
        '班次',
        '采样时间',
        '领域',
        '模板分类',
      ],
      list.map(function (record) {
        return [
          record.sampleNo || '待发号',
          SamplingCommon.statusText(record),
          record.sampleName,
          record.methodLabel,
          record.registeredAt,
          record.registeredDept,
          record.pointName,
          record.line,
          record.area,
          record.workshop,
          record.registeredBy,
          record.labDept || '待确认',
          SamplingCommon.itemFullNames(record.items),
          record.shift,
          record.samplingAt,
          record.domain,
          record.category,
        ];
      }),
    );
  });

  SamplingCommon.bindCopy(tableWrap);

  var query = new URLSearchParams(window.location.search);
  var tabParam = query.get('tab');
  if (tabParam === 'processed' || tabParam === 'pending') {
    view.tab = tabParam;
  }
  SamplingCommon.flashFromQuery();
  render();
  syncMoreState(true);

  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(function () {
      syncMoreState(false);
    }, 120);
  });

  if (window.ResizeObserver) {
    new ResizeObserver(function () {
      if (filterPanel.clientWidth === lastFilterWidth) {
        return;
      }
      lastFilterWidth = filterPanel.clientWidth;
      syncMoreState(false);
    }).observe(filterPanel);
  }

  window.addEventListener('load', function () {
    syncMoreState(false);
  });

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () {
      syncMoreState(false);
    });
  }
})();
