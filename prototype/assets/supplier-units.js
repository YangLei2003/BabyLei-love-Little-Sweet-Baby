(function () {
  'use strict';

  var esc = CustomerStore.escape;
  var store = CustomerStore.state;
  var LIST_STATE_KEY = 'jplims_proto_supplier_units_list_v1';
  var DEFAULT_VIEW = {
    name: '',
    credit: '',
    contact: '',
    phone: '',
    categories: [],
    coopStatus: '全部',
    systemStatus: '全部',
    more: false,
    sort: 'registeredAt',
    direction: 'desc',
    page: 1,
    pageSize: 20,
    wrapScrollTop: 0,
  };
  var view = Object.assign(
    {},
    DEFAULT_VIEW,
    CustomerStore.loadListState(LIST_STATE_KEY) || {},
  );
  if (!Array.isArray(view.categories)) {
    view.categories = [];
  }

  var tbody = document.getElementById('supplier-tbody');
  var totalEl = document.getElementById('supplier-total');
  var pagerEl = document.getElementById('supplier-pager');
  var pageSizeEl = document.getElementById('supplier-page-size');
  var tableWrap = document.getElementById('supplier-table-wrap');
  var morePanel = document.getElementById('supplier-more-panel');
  var nameInput = document.getElementById('supplier-filter-name');
  var creditInput = document.getElementById('supplier-filter-credit');
  var contactInput = document.getElementById('supplier-filter-contact');
  var phoneInput = document.getElementById('supplier-filter-phone');
  var categoryFilter = document.getElementById('supplier-category-filter');
  var coopFilter = document.getElementById('supplier-coop-filter');
  var systemFilter = document.getElementById('supplier-system-filter');

  CustomerStore.bindCopy();

  function coopTone(status) {
    return status === '合作中' ? 'green' : status === '暂停合作' ? 'orange' : 'gray';
  }

  function inspectionTone(status) {
    return status === '合格' ? 'green' : status === '不合格' ? 'red' : 'orange';
  }

  function visibleSuppliers() {
    return store.suppliers.filter(function (supplier) {
      return !supplier.deleted;
    });
  }

  function filteredSuppliers() {
    var list = visibleSuppliers().filter(function (supplier) {
      return (
        (!view.name || supplier.name.indexOf(view.name) !== -1) &&
        (!view.credit || supplier.creditCode.indexOf(view.credit) !== -1) &&
        (!view.contact || supplier.contact.indexOf(view.contact) !== -1) &&
        (!view.phone || supplier.phone.indexOf(view.phone) !== -1) &&
        (!view.categories.length ||
          view.categories.some(function (category) {
            return (supplier.categories || []).indexOf(category) !== -1;
          })) &&
        (view.coopStatus === '全部' ||
          supplier.coopStatus === view.coopStatus) &&
        (view.systemStatus === '全部' ||
          supplier.systemStatus === view.systemStatus)
      );
    });
    list.sort(function (a, b) {
      var result = String(a[view.sort] || '').localeCompare(
        String(b[view.sort] || ''),
        'zh-CN',
      );
      return view.direction === 'asc' ? result : -result;
    });
    return list;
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

  function syncSortIndicators() {
    Array.prototype.forEach.call(
      document.querySelectorAll('.supplier-table th[data-sort]'),
      function (th) {
        var active = th.getAttribute('data-sort') === view.sort;
        th.classList.toggle('is-sorted', active);
        var indicator = th.querySelector('.sort-indicator');
        if (indicator) {
          indicator.textContent = active
            ? view.direction === 'asc'
              ? '↑'
              : '↓'
            : '↕';
        }
      },
    );
  }

  function saveView() {
    view.wrapScrollTop = tableWrap ? tableWrap.scrollTop : 0;
    CustomerStore.saveListState(LIST_STATE_KEY, view);
  }

  function render() {
    var list = filteredSuppliers();
    var totalPages = Math.max(1, Math.ceil(list.length / view.pageSize));
    if (view.page > totalPages) {
      view.page = totalPages;
    }
    var start = (view.page - 1) * view.pageSize;
    var rows = list.slice(start, start + view.pageSize);
    if (!rows.length) {
      tbody.innerHTML =
        '<tr><td colspan="15" class="empty-cell">暂无供应商单位，点击右上角新增</td></tr>';
    } else {
      tbody.innerHTML = rows
        .map(function (supplier, index) {
          var categories =
            supplier.categories && supplier.categories.length
              ? '<div class="category-tags">' +
                supplier.categories
                  .map(function (category) {
                    return (
                      '<span class="category-tag">' +
                      esc(category) +
                      '</span>'
                    );
                  })
                  .join('') +
                '</div>'
              : '<div class="category-tags"><span class="category-tag is-empty">未分类</span></div>';
          return (
            '<tr>' +
            '<td class="col-index">' +
            (start + index + 1) +
            '</td>' +
            '<td class="nowrap"><span class="copyable" data-copy="' +
            esc(supplier.code) +
            '" title="双击复制">' +
            esc(supplier.code) +
            '</span></td>' +
            '<td class="name-column"><span class="cell-main is-copyable" data-copy="' +
            esc(supplier.name) +
            '" data-copy-target="supplier-filter-name' +
            '" title="双击复制">' +
            esc(supplier.name) +
            '</span>' +
            (supplier.oldSupplyType && !(supplier.categories || []).length
              ? '<span class="cell-sub">原供应类型：' +
                esc(supplier.oldSupplyType) +
                '</span>'
              : '') +
            '</td>' +
            '<td class="nowrap"><span class="copyable" data-copy="' +
            esc(supplier.creditCode) +
            '" data-copy-target="supplier-filter-credit' +
            '">' +
            esc(supplier.creditCode) +
            '</span></td>' +
            '<td class="category-column">' +
            categories +
            '</td>' +
            '<td><span class="copyable" data-copy="' +
            esc(supplier.contact || '') +
            '" data-copy-target="supplier-filter-contact' +
            '">' +
            esc(supplier.contact || '--') +
            '</span></td>' +
            '<td class="col-phone-extra nowrap"><span class="copyable" data-copy="' +
            esc(supplier.phone || '') +
            '" data-copy-target="supplier-filter-phone' +
            '">' +
            esc(supplier.phone || '--') +
            '</span></td>' +
            '<td>' +
            CustomerStore.statusTag(
              supplier.coopStatus,
              coopTone(supplier.coopStatus),
            ) +
            '</td>' +
            '<td class="col-p2">' +
            (supplier.files && supplier.files.length
              ? '<button type="button" class="file-count-btn" data-supplier-files="' +
                supplier.id +
                '"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.44 11.05 12.25 20.24a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.82-2.82l8.49-8.48"/></svg>' +
                supplier.files.length +
                '</button>'
              : '--') +
            '</td>' +
            '<td class="col-p2 nowrap">' +
            esc(supplier.level || '--') +
            '</td>' +
            '<td class="col-p2">' +
            CustomerStore.statusTag(
              supplier.systemStatus,
              supplier.systemStatus === '启用' ? 'green' : 'gray',
            ) +
            '</td>' +
            '<td class="col-p3">' +
            esc(supplier.remark || '--') +
            '</td>' +
            '<td class="col-p3 nowrap">' +
            esc(supplier.registeredBy || '--') +
            '</td>' +
            '<td class="col-p2 nowrap">' +
            esc(supplier.registeredAt || '--') +
            '</td>' +
            '<td class="col-actions"><div class="row-actions">' +
            '<button type="button" class="link-btn" data-supplier-action="edit" data-id="' +
            supplier.id +
            '">修改</button>' +
            '<button type="button" class="link-btn" data-supplier-action="records" data-id="' +
            supplier.id +
            '">记录</button>' +
            '<button type="button" class="link-btn ' +
            (supplier.hasReferences ? 'is-disabled' : 'link-danger') +
            '" data-supplier-action="delete" data-id="' +
            supplier.id +
            '"' +
            (supplier.hasReferences
              ? ' aria-disabled="true" title="该供应商已有供货记录，请将合作状态改为终止合作"'
              : '') +
            '>删除</button>' +
            '</div></td>' +
            '</tr>'
          );
        })
        .join('');
    }
    totalEl.textContent = '共 ' + list.length + ' 家供应商';
    pagerEl.innerHTML = pagerHtml(totalPages);
    syncSortIndicators();
    saveView();
  }

  function syncControls() {
    nameInput.value = view.name;
    creditInput.value = view.credit;
    contactInput.value = view.contact;
    phoneInput.value = view.phone;
    pageSizeEl.value = String(view.pageSize);
    morePanel.hidden = !view.more;
    Array.prototype.forEach.call(
      categoryFilter.querySelectorAll('[data-category]'),
      function (item) {
        item.classList.toggle(
          'is-active',
          view.categories.indexOf(item.getAttribute('data-category')) !== -1,
        );
      },
    );
    Array.prototype.forEach.call(
      coopFilter.querySelectorAll('[data-value]'),
      function (item) {
        item.classList.toggle(
          'is-active',
          item.getAttribute('data-value') === view.coopStatus,
        );
      },
    );
    Array.prototype.forEach.call(
      systemFilter.querySelectorAll('[data-value]'),
      function (item) {
        item.classList.toggle(
          'is-active',
          item.getAttribute('data-value') === view.systemStatus,
        );
      },
    );
  }

  function readFilters() {
    view.name = nameInput.value.trim();
    view.credit = creditInput.value.trim();
    view.contact = contactInput.value.trim();
    view.phone = phoneInput.value.trim();
  }

  document.getElementById('supplier-query').addEventListener('click', function () {
    readFilters();
    view.page = 1;
    render();
  });
  document.getElementById('supplier-reset').addEventListener('click', function () {
    view = Object.assign({}, DEFAULT_VIEW, { pageSize: view.pageSize });
    syncControls();
    render();
  });
  document.getElementById('supplier-more').addEventListener('click', function () {
    view.more = !view.more;
    morePanel.hidden = !view.more;
    saveView();
  });

  categoryFilter.addEventListener('click', function (event) {
    var button = event.target.closest('[data-category]');
    if (!button) {
      return;
    }
    readFilters();
    var category = button.getAttribute('data-category');
    var index = view.categories.indexOf(category);
    if (index === -1) {
      view.categories.push(category);
    } else {
      view.categories.splice(index, 1);
    }
    view.page = 1;
    syncControls();
    render();
  });

  coopFilter.addEventListener('click', function (event) {
    var button = event.target.closest('[data-value]');
    if (!button) {
      return;
    }
    readFilters();
    view.coopStatus = button.getAttribute('data-value');
    view.page = 1;
    syncControls();
    render();
  });

  systemFilter.addEventListener('click', function (event) {
    var button = event.target.closest('[data-value]');
    if (!button) {
      return;
    }
    readFilters();
    view.systemStatus = button.getAttribute('data-value');
    view.page = 1;
    syncControls();
    render();
  });

  pageSizeEl.addEventListener('change', function () {
    view.pageSize = Number(this.value);
    view.page = 1;
    render();
  });

  pagerEl.addEventListener('click', function (event) {
    var button = event.target.closest('[data-page]');
    if (!button || button.disabled) {
      return;
    }
    var value = button.getAttribute('data-page');
    var list = filteredSuppliers();
    var totalPages = Math.max(1, Math.ceil(list.length / view.pageSize));
    if (value === 'prev') {
      view.page = Math.max(1, view.page - 1);
    } else if (value === 'next') {
      view.page = Math.min(totalPages, view.page + 1);
    } else {
      view.page = Number(value);
    }
    render();
  });

  document
    .querySelector('.supplier-table thead')
    .addEventListener('click', function (event) {
      var th = event.target.closest('th[data-sort]');
      if (!th) {
        return;
      }
      var field = th.getAttribute('data-sort');
      if (view.sort === field) {
        view.direction = view.direction === 'asc' ? 'desc' : 'asc';
      } else {
        view.sort = field;
        view.direction = field === 'name' ? 'asc' : 'desc';
      }
      view.page = 1;
      render();
    });

  document.getElementById('supplier-add').addEventListener('click', function () {
    window.location.href = 'supplier-unit-form.html';
  });

  document
    .getElementById('supplier-export')
    .addEventListener('click', function () {
      var list = filteredSuppliers();
      if (!list.length) {
        ProtoUI.toast('当前筛选结果为空，无可导出数据');
        return;
      }
      CustomerStore.exportCsv(
        '供应商单位_' + CustomerStore.now().slice(0, 10) + '.csv',
        [
          '序号',
          '供应商编号',
          '供应商名称',
          '统一社会信用代码',
          '供应商类别',
          '联系人',
          '联系电话',
          '合作状态',
          '资质文件数',
          '供应商等级',
          '系统状态',
          '备注',
          '登记人',
          '登记时间',
        ],
        list.map(function (supplier, index) {
          return [
            index + 1,
            supplier.code,
            supplier.name,
            supplier.creditCode,
            (supplier.categories || []).join('、') || '未分类',
            supplier.contact,
            supplier.phone,
            supplier.coopStatus,
            (supplier.files || []).length,
            supplier.level,
            supplier.systemStatus,
            supplier.remark,
            supplier.registeredBy,
            supplier.registeredAt,
          ];
        }),
      );
      ProtoUI.toast('已导出 ' + list.length + ' 家供应商');
    });

  tbody.addEventListener('click', function (event) {
    var filesButton = event.target.closest('[data-supplier-files]');
    if (filesButton) {
      var fileSupplier = CustomerStore.supplierById(
        filesButton.getAttribute('data-supplier-files'),
      );
      if (fileSupplier) {
        CustomerStore.showFileList(
          '供应商资质文件 · ' + fileSupplier.name,
          fileSupplier.files || [],
        );
      }
      return;
    }

    var button = event.target.closest('[data-supplier-action]');
    if (!button) {
      return;
    }
    var supplier = CustomerStore.supplierById(button.getAttribute('data-id'));
    if (!supplier) {
      return;
    }
    var action = button.getAttribute('data-supplier-action');
    if (action === 'edit') {
      window.location.href =
        'supplier-unit-form.html?id=' + encodeURIComponent(supplier.id);
      return;
    }
    if (action === 'records') {
      openSupplyDrawer(supplier);
      return;
    }
    if (action === 'delete') {
      if (supplier.hasReferences) {
        ProtoUI.toast('该供应商已有供货记录，请将合作状态改为终止合作');
        return;
      }
      ProtoUI.confirm({
        title: '删除供应商',
        message: '确认删除该供应商？删除后不可恢复，历史数据仍保留。',
        confirmText: '删除',
        danger: true,
        onConfirm: function () {
          supplier.deleted = true;
          CustomerStore.persist();
          view.page = 1;
          render();
          ProtoUI.toast('删除成功');
        },
      });
    }
  });

  var scrollTimer = null;
  tableWrap.addEventListener('scroll', function () {
    window.clearTimeout(scrollTimer);
    scrollTimer = window.setTimeout(saveView, 120);
  });

  /* ---------------- 供货记录抽屉 ---------------- */

  var supplyBody = document.getElementById('supply-drawer-body');
  var supplyTitleEl = document.getElementById('supply-drawer-title');
  var supplySupplierEl = document.getElementById('supply-drawer-supplier');
  var currentSupplier = null;
  var supplyView = {
    inboundNo: '',
    product: '',
    from: '',
    to: '',
    inspection: '全部',
    sort: 'suppliedAt',
    direction: 'desc',
    page: 1,
    pageSize: 20,
  };

  function filteredSupplies() {
    var list = CustomerStore.suppliesForSupplier(currentSupplier.id).filter(
      function (supply) {
        var date = String(supply.suppliedAt || '').replace(' ', 'T');
        return (
          (!supplyView.inboundNo ||
            supply.inboundNo.indexOf(supplyView.inboundNo) !== -1) &&
          (!supplyView.product ||
            supply.product.indexOf(supplyView.product) !== -1) &&
          (!supplyView.from || date >= supplyView.from) &&
          (!supplyView.to || date <= supplyView.to) &&
          (supplyView.inspection === '全部' ||
            supply.inspection === supplyView.inspection)
        );
      },
    );
    list.sort(function (a, b) {
      var av =
        supplyView.sort === 'quantity'
          ? Number(a.quantity) || 0
          : String(a[supplyView.sort] || '');
      var bv =
        supplyView.sort === 'quantity'
          ? Number(b.quantity) || 0
          : String(b[supplyView.sort] || '');
      var result =
        typeof av === 'number' ? av - bv : av.localeCompare(bv, 'zh-CN');
      return supplyView.direction === 'asc' ? result : -result;
    });
    return list;
  }

  function supplySortHead(field, label, alignRight) {
    var active = supplyView.sort === field;
    return (
      '<th class="is-sortable' +
      (active ? ' is-sorted' : '') +
      '"' +
      (alignRight ? ' style="text-align:right"' : '') +
      ' data-supply-sort="' +
      field +
      '">' +
      label +
      ' <span class="sort-indicator">' +
      (active ? (supplyView.direction === 'asc' ? '↑' : '↓') : '↕') +
      '</span></th>'
    );
  }

  function supplyPager(totalPages) {
    var html =
      '<button type="button" data-supply-page="prev"' +
      (supplyView.page <= 1 ? ' disabled' : '') +
      '>‹</button>';
    for (var i = 1; i <= totalPages; i += 1) {
      html +=
        '<button type="button" data-supply-page="' +
        i +
        '"' +
        (i === supplyView.page ? ' class="is-current"' : '') +
        '>' +
        i +
        '</button>';
    }
    html +=
      '<button type="button" data-supply-page="next"' +
      (supplyView.page >= totalPages ? ' disabled' : '') +
      '>›</button>';
    return html;
  }

  function renderSupplyRecords() {
    var list = filteredSupplies();
    var totalPages = Math.max(
      1,
      Math.ceil(list.length / supplyView.pageSize),
    );
    if (supplyView.page > totalPages) {
      supplyView.page = totalPages;
    }
    var start = (supplyView.page - 1) * supplyView.pageSize;
    var rows = list.slice(start, start + supplyView.pageSize);
    var tableRows = rows.length
      ? rows
          .map(function (supply, index) {
            return (
              '<tr>' +
              '<td class="col-index">' +
              (start + index + 1) +
              '</td>' +
              '<td class="nowrap"><span class="copyable" data-copy="' +
              esc(supply.inboundNo) +
              '" data-copy-target="supply-filter-no' +
              '" title="双击复制">' +
              esc(supply.inboundNo) +
              '</span></td>' +
              '<td><span class="copyable" data-copy="' +
              esc(supply.product) +
              '" data-copy-target="supply-filter-product' +
              '">' +
              esc(supply.product) +
              '</span></td>' +
              '<td class="nowrap"><span class="copyable" data-copy="' +
              esc(supply.batchNo) +
              '">' +
              esc(supply.batchNo) +
              '</span></td>' +
              '<td class="num-cell">' +
              esc(supply.quantity) +
              ' ' +
              esc(supply.unit) +
              '</td>' +
              '<td class="nowrap">' +
              esc(supply.suppliedAt) +
              '</td>' +
              '<td>' +
              CustomerStore.statusTag(
                supply.inspection,
                inspectionTone(supply.inspection),
              ) +
              '</td>' +
              '<td class="note-cell">' +
              esc(supply.qualityNote || '--') +
              '</td>' +
              '<td class="col-actions"><button type="button" class="link-btn" data-supply-detail="' +
              supply.id +
              '">详情</button></td>' +
              '</tr>'
            );
          })
          .join('')
      : '<tr><td colspan="9" class="empty-cell">暂无供货记录</td></tr>';

    supplyTitleEl.textContent = '供应商供货记录';
    supplySupplierEl.textContent = currentSupplier.name;
    supplyBody.innerHTML =
      '<div class="drawer-filter-panel">' +
      '<div class="filter-row">' +
      '<div class="filter-field"><label for="supply-filter-no">入库单号</label><input id="supply-filter-no" class="ui-input" type="text" placeholder="请输入单号" value="' +
      esc(supplyView.inboundNo) +
      '" /></div>' +
      '<div class="filter-field"><label for="supply-filter-product">产品名称/规格</label><input id="supply-filter-product" class="ui-input wide" type="text" placeholder="请输入产品" value="' +
      esc(supplyView.product) +
      '" /></div>' +
      '<div class="filter-field"><label>供货日期</label><input id="supply-filter-from" class="ui-input date-input" type="datetime-local" value="' +
      esc(supplyView.from) +
      '" /><span class="date-sep">至</span><input id="supply-filter-to" class="ui-input date-input" type="datetime-local" value="' +
      esc(supplyView.to) +
      '" /></div>' +
      '<div class="filter-actions-inline"><button type="button" class="btn btn-primary" data-supply-query>查询</button><button type="button" class="btn btn-default" data-supply-reset>重置</button><button type="button" class="btn btn-default" data-supply-export>导出</button></div>' +
      '</div>' +
      '<div class="filter-row"><div class="filter-choice-line"><span class="filter-choice-label">验收结果</span><div class="segmented filter-segments" id="supply-inspection-filter">' +
      ['全部', '合格', '不合格', '待验收']
        .map(function (status) {
          return (
            '<button type="button" class="segment' +
            (supplyView.inspection === status ? ' is-active' : '') +
            '" data-supply-inspection="' +
            status +
            '">' +
            status +
            '</button>'
          );
        })
        .join('') +
      '</div></div></div>' +
      '</div>' +
      '<div class="drawer-content-wrap">' +
      '<div class="record-count-line" style="padding-bottom:9px">双击入库单号、产品名称/规格可复制并回填筛选框；批次号可双击复制</div>' +
      '<div class="drawer-table-wrap"><table class="drawer-table" style="min-width: 1060px"><thead><tr>' +
      '<th class="col-index">序号</th>' +
      supplySortHead('inboundNo', '入库单号') +
      '<th>产品名称/规格</th><th>批次号</th>' +
      supplySortHead('quantity', '数量', true) +
      supplySortHead('suppliedAt', '供货日期') +
      '<th>验收结果</th><th>质量异常备注</th><th class="col-actions">操作</th>' +
      '</tr></thead><tbody>' +
      tableRows +
      '</tbody></table></div>' +
      '<div class="drawer-table-footer"><div>共 ' +
      list.length +
      ' 条</div><div class="pager"><select id="supply-page-size" aria-label="供货记录每页条数"><option value="10"' +
      (supplyView.pageSize === 10 ? ' selected' : '') +
      '>10 条/页</option><option value="20"' +
      (supplyView.pageSize === 20 ? ' selected' : '') +
      '>20 条/页</option><option value="50"' +
      (supplyView.pageSize === 50 ? ' selected' : '') +
      '>50 条/页</option></select><div class="pager-btns">' +
      supplyPager(totalPages) +
      '</div></div></div></div>';
  }

  function openSupplyDrawer(supplier) {
    currentSupplier = supplier;
    supplyView = {
      inboundNo: '',
      product: '',
      from: '',
      to: '',
      inspection: '全部',
      sort: 'suppliedAt',
      direction: 'desc',
      page: 1,
      pageSize: 20,
    };
    renderSupplyRecords();
    ProtoUI.openDrawer('drawer-supplies');
  }

  function openSupplyDetail(supply) {
    supplyTitleEl.textContent = '入库单详情';
    supplySupplierEl.textContent =
      supply.inboundNo + ' · ' + currentSupplier.name;
    supplyBody.innerHTML =
      '<div class="drawer-content-wrap">' +
      '<div class="drawer-detail-head"><button type="button" class="back-link" data-supply-back>← 返回供货记录</button><span class="record-count-line">入库单详情</span></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">关键信息</h4><div class="kv-grid">' +
      '<div class="kv-item"><span class="kv-key">入库单号</span><span class="kv-val">' +
      esc(supply.inboundNo) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">采购单号</span><span class="kv-val">' +
      esc(supply.purchaseOrder || '--') +
      '</span></div>' +
      '<div class="kv-item full"><span class="kv-key">产品名称/规格</span><span class="kv-val">' +
      esc(supply.product) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">批次号</span><span class="kv-val">' +
      esc(supply.batchNo) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">数量</span><span class="kv-val">' +
      esc(supply.quantity) +
      ' ' +
      esc(supply.unit) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">供货日期</span><span class="kv-val">' +
      esc(supply.suppliedAt) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">验收结果</span><span class="kv-val">' +
      CustomerStore.statusTag(
        supply.inspection,
        inspectionTone(supply.inspection),
      ) +
      '</span></div>' +
      '</div></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">入库与验收信息</h4><div class="kv-grid">' +
      '<div class="kv-item"><span class="kv-key">仓库</span><span class="kv-val">' +
      esc(supply.warehouse || '--') +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">验收人</span><span class="kv-val">' +
      esc(supply.inspector || '--') +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">送货单号</span><span class="kv-val">' +
      esc(supply.deliveryNote || '--') +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">供应商</span><span class="kv-val">' +
      esc(currentSupplier.name) +
      '</span></div>' +
      '<div class="kv-item full"><span class="kv-key">质量异常备注</span><span class="kv-val">' +
      esc(supply.qualityNote || '--') +
      '</span></div>' +
      '<div class="kv-item full"><span class="kv-key">验收结论</span><span class="kv-val">' +
      esc(supply.conclusion || '--') +
      '</span></div>' +
      '</div></div></div>';
  }

  supplyBody.addEventListener('click', function (event) {
    var sortHead = event.target.closest('[data-supply-sort]');
    if (sortHead) {
      var sortField = sortHead.getAttribute('data-supply-sort');
      if (supplyView.sort === sortField) {
        supplyView.direction =
          supplyView.direction === 'asc' ? 'desc' : 'asc';
      } else {
        supplyView.sort = sortField;
        supplyView.direction = sortField === 'inboundNo' ? 'asc' : 'desc';
      }
      supplyView.page = 1;
      renderSupplyRecords();
      return;
    }
    var inspectionButton = event.target.closest('[data-supply-inspection]');
    if (inspectionButton) {
      supplyView.inspection = inspectionButton.getAttribute(
        'data-supply-inspection',
      );
      supplyView.page = 1;
      renderSupplyRecords();
      return;
    }
    if (event.target.closest('[data-supply-query]')) {
      supplyView.inboundNo = document
        .getElementById('supply-filter-no')
        .value.trim();
      supplyView.product = document
        .getElementById('supply-filter-product')
        .value.trim();
      supplyView.from = document.getElementById('supply-filter-from').value;
      supplyView.to = document.getElementById('supply-filter-to').value;
      supplyView.page = 1;
      renderSupplyRecords();
      return;
    }
    if (event.target.closest('[data-supply-reset]')) {
      supplyView = {
        inboundNo: '',
        product: '',
        from: '',
        to: '',
        inspection: '全部',
        sort: 'suppliedAt',
        direction: 'desc',
        page: 1,
        pageSize: supplyView.pageSize,
      };
      renderSupplyRecords();
      return;
    }
    if (event.target.closest('[data-supply-export]')) {
      var exportList = filteredSupplies();
      if (!exportList.length) {
        ProtoUI.toast('当前筛选结果为空，无可导出数据');
        return;
      }
      CustomerStore.exportCsv(
        '供应商供货记录_' +
          currentSupplier.name +
          '_' +
          CustomerStore.now().slice(0, 10) +
          '.csv',
        [
          '序号',
          '入库单号',
          '产品名称/规格',
          '批次号',
          '数量',
          '单位',
          '供货日期',
          '验收结果',
          '质量异常备注',
          '仓库',
          '验收人',
          '采购单号',
          '送货单号',
          '验收结论',
        ],
        exportList.map(function (supply, index) {
          return [
            index + 1,
            supply.inboundNo,
            supply.product,
            supply.batchNo,
            supply.quantity,
            supply.unit,
            supply.suppliedAt,
            supply.inspection,
            supply.qualityNote,
            supply.warehouse,
            supply.inspector,
            supply.purchaseOrder,
            supply.deliveryNote,
            supply.conclusion,
          ];
        }),
      );
      ProtoUI.toast('已导出 ' + exportList.length + ' 条供货记录');
      return;
    }
    var pageButton = event.target.closest('[data-supply-page]');
    if (pageButton && !pageButton.disabled) {
      var list = filteredSupplies();
      var totalPages = Math.max(
        1,
        Math.ceil(list.length / supplyView.pageSize),
      );
      var pageValue = pageButton.getAttribute('data-supply-page');
      if (pageValue === 'prev') {
        supplyView.page = Math.max(1, supplyView.page - 1);
      } else if (pageValue === 'next') {
        supplyView.page = Math.min(totalPages, supplyView.page + 1);
      } else {
        supplyView.page = Number(pageValue);
      }
      renderSupplyRecords();
      return;
    }
    var detailButton = event.target.closest('[data-supply-detail]');
    if (detailButton) {
      var supply = null;
      var supplies = CustomerStore.suppliesForSupplier(currentSupplier.id);
      for (var i = 0; i < supplies.length; i += 1) {
        if (supplies[i].id === detailButton.getAttribute('data-supply-detail')) {
          supply = supplies[i];
          break;
        }
      }
      if (supply) {
        openSupplyDetail(supply);
      }
      return;
    }
    if (event.target.closest('[data-supply-back]')) {
      renderSupplyRecords();
    }
  });

  supplyBody.addEventListener('change', function (event) {
    if (event.target.id === 'supply-page-size') {
      supplyView.pageSize = Number(event.target.value);
      supplyView.page = 1;
      renderSupplyRecords();
    }
  });

  syncControls();
  render();
  window.requestAnimationFrame(function () {
    if (tableWrap && view.wrapScrollTop) {
      tableWrap.scrollTop = view.wrapScrollTop;
    }
  });
})();
