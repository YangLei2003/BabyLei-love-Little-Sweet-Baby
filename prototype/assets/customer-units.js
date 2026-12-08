(function () {
  'use strict';

  var esc = CustomerStore.escape;
  var store = CustomerStore.state;
  var LIST_STATE_KEY = 'jplims_proto_customer_units_list_v1';
  var DEFAULT_VIEW = {
    name: '',
    contact: '',
    phone: '',
    type: '全部',
    status: '全部',
    dateFrom: '',
    dateTo: '',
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

  var tbody = document.getElementById('customer-tbody');
  var totalEl = document.getElementById('customer-total');
  var pagerEl = document.getElementById('customer-pager');
  var pageSizeEl = document.getElementById('customer-page-size');
  var tableWrap = document.getElementById('customer-table-wrap');
  var morePanel = document.getElementById('more-filter-panel');
  var nameInput = document.getElementById('filter-name');
  var contactInput = document.getElementById('filter-contact');
  var phoneInput = document.getElementById('filter-phone');
  var dateFromInput = document.getElementById('filter-date-from');
  var dateToInput = document.getElementById('filter-date-to');
  var typeFilter = document.getElementById('type-filter');
  var statusFilter = document.getElementById('status-filter');

  CustomerStore.bindCopy();

  function visibleCustomers() {
    return store.customers.filter(function (unit) {
      return !unit.deleted;
    });
  }

  function contractCount(unit) {
    return CustomerStore.contractsForCustomer(unit.id).length;
  }

  function primaryContact(unit) {
    if (!unit.contacts || !unit.contacts.length) {
      return null;
    }
    for (var i = 0; i < unit.contacts.length; i += 1) {
      if (unit.contacts[i].primary) {
        return unit.contacts[i];
      }
    }
    return unit.contacts[0];
  }

  function contactLabel(unit) {
    var primary = primaryContact(unit);
    if (!primary) {
      return '--';
    }
    if (unit.contacts.length > 1) {
      return primary.name + ' +' + (unit.contacts.length - 1);
    }
    return primary.name;
  }

  function contactNames(unit) {
    if (!unit.contacts || !unit.contacts.length) {
      return '--';
    }
    return unit.contacts
      .map(function (contact) {
        return contact.name || '未填写';
      })
      .join('、');
  }

  function filteredCustomers() {
    var list = visibleCustomers().filter(function (unit) {
      var contacts = unit.contacts || [];
      var recordTime = String(unit.registeredAt || '').replace(' ', 'T');
      return (
        (!view.name || unit.name.indexOf(view.name) !== -1) &&
        (!view.contact ||
          contacts.some(function (contact) {
            return (contact.name || '').indexOf(view.contact) !== -1;
          })) &&
        (!view.phone ||
          contacts.some(function (contact) {
            return (contact.phone || '').indexOf(view.phone) !== -1;
          })) &&
        (view.type === '全部' || unit.unitType === view.type) &&
        (view.status === '全部' ||
          (view.status === '正常'
            ? unit.status === 'normal'
            : unit.status === 'disabled')) &&
        (!view.dateFrom || recordTime >= view.dateFrom) &&
        (!view.dateTo || recordTime <= view.dateTo)
      );
    });

    list.sort(function (a, b) {
      var av;
      var bv;
      if (view.sort === 'contractCount') {
        av = contractCount(a);
        bv = contractCount(b);
      } else if (view.sort === 'delegationCount') {
        av = Number(a.delegationCount) || 0;
        bv = Number(b.delegationCount) || 0;
      } else {
        av = String(a[view.sort] || '');
        bv = String(b[view.sort] || '');
      }
      var result =
        typeof av === 'number' ? av - bv : av.localeCompare(bv, 'zh-CN');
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
      document.querySelectorAll('.customer-table th[data-sort]'),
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

  function render() {
    var list = filteredCustomers();
    var totalPages = Math.max(1, Math.ceil(list.length / view.pageSize));
    if (view.page > totalPages) {
      view.page = totalPages;
    }
    var start = (view.page - 1) * view.pageSize;
    var rows = list.slice(start, start + view.pageSize);

    if (!rows.length) {
      tbody.innerHTML =
        '<tr><td colspan="12" class="empty-cell">暂无委托单位，点击右上角新增</td></tr>';
    } else {
      tbody.innerHTML = rows
        .map(function (unit, index) {
          var primary = primaryContact(unit);
          var disabled =
            unit.status === 'disabled'
              ? '<span class="inline-status">已停用</span>'
              : '';
          return (
            '<tr>' +
            '<td class="col-index">' +
            (start + index + 1) +
            '</td>' +
            '<td class="name-column"><span class="cell-main is-copyable" data-copy="' +
            esc(unit.name) +
            '" data-copy-target="filter-name' +
            '" title="双击复制完整名称">' +
            esc(unit.name) +
            '</span>' +
            disabled +
            '</td>' +
            '<td><span class="contact-main is-copyable" data-copy="' +
            esc(contactNames(unit)) +
            '" data-copy-target="filter-contact" data-copy-fill="' +
            esc(primary ? primary.name : '') +
            '" title="双击复制完整联系人名单">' +
            esc(contactLabel(unit)) +
            '</span></td>' +
            '<td class="nowrap">' +
            (primary
              ? '<span class="is-copyable" data-copy="' +
                esc(primary.phone) +
                '" data-copy-target="filter-phone' +
                '" title="双击复制">' +
                esc(primary.phone) +
                '</span>'
              : '--') +
            '</td>' +
            '<td class="number-column">' +
            contractCount(unit) +
            '</td>' +
            '<td class="number-column">' +
            (Number(unit.delegationCount) || 0) +
            '</td>' +
            '<td class="col-p1-extra nowrap"><span class="is-copyable" data-copy="' +
            esc(unit.creditCode) +
            '" title="双击复制">' +
            esc(unit.creditCode) +
            '</span></td>' +
            '<td class="col-p1-extra">' +
            esc(unit.unitType || '--') +
            '</td>' +
            '<td class="col-p2 nowrap">' +
            esc(unit.registeredBy || '--') +
            '</td>' +
            '<td class="col-p3">' +
            esc(unit.officeAddress || '--') +
            '</td>' +
            '<td class="col-p2 nowrap">' +
            esc(unit.registeredAt || '--') +
            '</td>' +
            '<td class="col-actions"><div class="row-actions">' +
            '<button type="button" class="link-btn" data-customer-action="edit" data-id="' +
            unit.id +
            '">修改</button>' +
            '<button type="button" class="link-btn" data-customer-action="records" data-id="' +
            unit.id +
            '">记录</button>' +
            '<button type="button" class="link-btn link-danger" data-customer-action="delete" data-id="' +
            unit.id +
            '">删除</button>' +
            '</div></td>' +
            '</tr>'
          );
        })
        .join('');
    }

    totalEl.textContent = '共 ' + list.length + ' 个单位';
    pagerEl.innerHTML = pagerHtml(totalPages);
    syncSortIndicators();
    saveView();
  }

  function saveView() {
    view.wrapScrollTop = tableWrap ? tableWrap.scrollTop : 0;
    CustomerStore.saveListState(LIST_STATE_KEY, view);
  }

  function syncFilterControls() {
    nameInput.value = view.name;
    contactInput.value = view.contact;
    phoneInput.value = view.phone;
    dateFromInput.value = view.dateFrom;
    dateToInput.value = view.dateTo;
    pageSizeEl.value = String(view.pageSize);
    morePanel.hidden = !view.more;
    Array.prototype.forEach.call(typeFilter.querySelectorAll('.segment'), function (item) {
      item.classList.toggle(
        'is-active',
        item.getAttribute('data-value') === view.type,
      );
    });
    Array.prototype.forEach.call(
      statusFilter.querySelectorAll('.segment'),
      function (item) {
        item.classList.toggle(
          'is-active',
          item.getAttribute('data-value') === view.status,
        );
      },
    );
    morePanel.querySelector('#btn-more') &&
      morePanel.querySelector('#btn-more').classList.toggle('is-open', view.more);
  }

  function readTextFilters() {
    view.name = nameInput.value.trim();
    view.contact = contactInput.value.trim();
    view.phone = phoneInput.value.trim();
    view.dateFrom = dateFromInput.value;
    view.dateTo = dateToInput.value;
  }

  function runQuery() {
    readTextFilters();
    view.page = 1;
    render();
  }

  document.getElementById('btn-query').addEventListener('click', runQuery);
  document.getElementById('btn-reset').addEventListener('click', function () {
    view = Object.assign({}, DEFAULT_VIEW, {
      pageSize: view.pageSize,
    });
    syncFilterControls();
    render();
  });
  document.getElementById('btn-more').addEventListener('click', function () {
    view.more = !view.more;
    morePanel.hidden = !view.more;
    saveView();
  });

  typeFilter.addEventListener('click', function (event) {
    var button = event.target.closest('[data-value]');
    if (!button) {
      return;
    }
    view.type = button.getAttribute('data-value');
    view.page = 1;
    syncFilterControls();
    render();
  });

  statusFilter.addEventListener('click', function (event) {
    var button = event.target.closest('[data-value]');
    if (!button) {
      return;
    }
    view.status = button.getAttribute('data-value');
    view.page = 1;
    syncFilterControls();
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
    var list = filteredCustomers();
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
    .querySelector('.customer-table thead')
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

  document
    .getElementById('btn-add-customer')
    .addEventListener('click', function () {
      window.location.href = 'customer-unit-form.html';
    });

  document
    .getElementById('btn-export-customers')
    .addEventListener('click', function () {
      var list = filteredCustomers();
      if (!list.length) {
        ProtoUI.toast('当前筛选结果为空，无可导出数据');
        return;
      }
      CustomerStore.exportCsv(
        '委托单位_' + CustomerStore.now().slice(0, 10) + '.csv',
        [
          '序号',
          '委托单位名称',
          '业务联系人',
          '联系电话',
          '累计合同数',
          '累计委托单数',
          '统一社会信用代码',
          '单位类型',
          '登记人',
          '办公地址',
          '登记时间',
          '单位状态',
        ],
        list.map(function (unit, index) {
          var primary = primaryContact(unit);
          return [
            index + 1,
            unit.name,
            contactNames(unit),
            primary ? primary.phone : '',
            contractCount(unit),
            unit.delegationCount || 0,
            unit.creditCode,
            unit.unitType,
            unit.registeredBy,
            unit.officeAddress,
            unit.registeredAt,
            unit.status === 'disabled' ? '已停用' : '正常',
          ];
        }),
      );
      ProtoUI.toast('已导出 ' + list.length + ' 个委托单位');
    });

  tbody.addEventListener('click', function (event) {
    var button = event.target.closest('[data-customer-action]');
    if (!button) {
      return;
    }
    var id = button.getAttribute('data-id');
    var unit = CustomerStore.customerById(id);
    if (!unit) {
      return;
    }
    var action = button.getAttribute('data-customer-action');
    if (action === 'edit') {
      window.location.href = 'customer-unit-form.html?id=' + encodeURIComponent(id);
      return;
    }
    if (action === 'records') {
      openContractDrawer(unit);
      return;
    }
    if (action === 'delete') {
      ProtoUI.confirm({
        title: '删除委托单位',
        message:
          '删除后该单位不再出现在新增合同和新增委托的选择中，历史合同、委托单和微信绑定记录仍保留。是否继续？',
        confirmText: '删除',
        danger: true,
        onConfirm: function () {
          unit.deleted = true;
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

  /* ---------------- 合同记录抽屉 ---------------- */

  var contractBody = document.getElementById('contract-drawer-body');
  var contractTitleEl = document.getElementById('contract-drawer-title');
  var contractUnitEl = document.getElementById('contract-drawer-unit');
  var currentCustomer = null;
  var delegationClickTimer = null;
  var contractView = {
    no: '',
    name: '',
    from: '',
    to: '',
    type: '全部',
    sort: 'signedAt',
    direction: 'desc',
    page: 1,
    pageSize: 20,
  };

  function contractTypeTag(type) {
    return '<span class="category-tag">' + esc(type || '--') + '</span>';
  }

  function performanceTag(status) {
    if (!status || status === '--') {
      return '--';
    }
    var tone = status === '执行中' ? 'green' : status === '未生效' ? 'gray' : 'gray';
    return CustomerStore.statusTag(status, tone);
  }

  function filteredContracts() {
    var list = CustomerStore.contractsForCustomer(currentCustomer.id).filter(
      function (contract) {
        var signedDate = String(contract.signedAt || '').replace(' ', 'T');
        return (
          (!contractView.no || contract.no.indexOf(contractView.no) !== -1) &&
          (!contractView.name ||
            contract.name.indexOf(contractView.name) !== -1) &&
          (!contractView.from || signedDate >= contractView.from) &&
          (!contractView.to || signedDate <= contractView.to) &&
          (contractView.type === '全部' || contract.type === contractView.type)
        );
      },
    );
    list.sort(function (a, b) {
      var av =
        contractView.sort === 'amount'
          ? Number(a.amount) || 0
          : String(a[contractView.sort] || '');
      var bv =
        contractView.sort === 'amount'
          ? Number(b.amount) || 0
          : String(b[contractView.sort] || '');
      var result =
        typeof av === 'number' ? av - bv : av.localeCompare(bv, 'zh-CN');
      return contractView.direction === 'asc' ? result : -result;
    });
    return list;
  }

  function contractSortHead(field, label) {
    var active = contractView.sort === field;
    return (
      '<th class="is-sortable' +
      (active ? ' is-sorted' : '') +
      '" data-contract-sort="' +
      field +
      '">' +
      label +
      ' <span class="sort-indicator">' +
      (active ? (contractView.direction === 'asc' ? '↑' : '↓') : '↕') +
      '</span></th>'
    );
  }

  function contractPager(totalPages) {
    var html =
      '<button type="button" data-contract-page="prev"' +
      (contractView.page <= 1 ? ' disabled' : '') +
      '>‹</button>';
    for (var i = 1; i <= totalPages; i += 1) {
      html +=
        '<button type="button" data-contract-page="' +
        i +
        '"' +
        (i === contractView.page ? ' class="is-current"' : '') +
        '>' +
        i +
        '</button>';
    }
    html +=
      '<button type="button" data-contract-page="next"' +
      (contractView.page >= totalPages ? ' disabled' : '') +
      '>›</button>';
    return html;
  }

  function renderContractRecords() {
    var list = filteredContracts();
    var totalPages = Math.max(
      1,
      Math.ceil(list.length / contractView.pageSize),
    );
    if (contractView.page > totalPages) {
      contractView.page = totalPages;
    }
    var start = (contractView.page - 1) * contractView.pageSize;
    var rows = list.slice(start, start + contractView.pageSize);
    var tableRows = rows.length
      ? rows
          .map(function (contract, index) {
            return (
              '<tr>' +
              '<td class="col-index">' +
              (start + index + 1) +
              '</td>' +
              '<td class="nowrap"><span class="copyable" data-copy="' +
              esc(contract.no) +
              '" data-copy-target="contract-filter-no' +
              '" title="双击复制">' +
              esc(contract.no) +
              '</span></td>' +
              '<td><span class="copyable" data-copy="' +
              esc(contract.name) +
              '" data-copy-target="contract-filter-name' +
              '" title="双击复制">' +
              esc(contract.name) +
              '</span></td>' +
              '<td>' +
              contractTypeTag(contract.type) +
              '</td>' +
              '<td class="nowrap">' +
              esc(contract.signedAt || '--') +
              '</td>' +
              '<td class="nowrap">' +
              performanceTag(contract.performanceStatus) +
              '</td>' +
              '<td class="num-cell">' +
              CustomerStore.money(contract.amount) +
              '</td>' +
              '<td class="nowrap">' +
              (contract.delegations && contract.delegations.length
                ? contract.delegations
                    .map(function (delegationNo) {
                      return (
                        '<button type="button" class="delegation-link" data-delegation-link="' +
                        esc(delegationNo) +
                        '" data-contract-id="' +
                        esc(contract.id) +
                        '" data-copy="' +
                        esc(delegationNo) +
                        '" title="单击查看关联委托单，双击复制编号">' +
                        esc(delegationNo) +
                        '</button>'
                      );
                    })
                    .join('<br />')
                : '--') +
              '</td>' +
              '<td class="center-cell">' +
              (contract.attachments && contract.attachments.length
                ? '<button type="button" class="attachment-count" data-contract-files="' +
                  contract.id +
                  '">' +
                  '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.44 11.05 12.25 20.24a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.82-2.82l8.49-8.48"/></svg>' +
                  contract.attachments.length +
                  '</button>'
                : '--') +
              '</td>' +
              '<td class="nowrap">' +
              (contract.effectiveStart
                ? esc(contract.effectiveStart) +
                  '<br />至 ' +
                  esc(contract.effectiveEnd || '--')
                : '--') +
              '</td>' +
              '<td class="nowrap">' +
              CustomerStore.statusTag(contract.approvalStatus || '--', 'blue') +
              '</td>' +
              '<td class="col-actions"><button type="button" class="link-btn" data-contract-detail="' +
              contract.id +
              '">详情</button></td>' +
              '</tr>'
            );
          })
          .join('')
      : '<tr><td colspan="12" class="empty-cell">暂无合同记录</td></tr>';

    contractTitleEl.textContent = '委托单位历史合同记录';
    contractUnitEl.textContent = currentCustomer.name;
    contractBody.innerHTML =
      '<div class="drawer-filter-panel">' +
      '<div class="filter-row">' +
      '<div class="filter-field"><label for="contract-filter-no">合同编号</label><input id="contract-filter-no" class="ui-input" type="text" placeholder="请输入编号" value="' +
      esc(contractView.no) +
      '" /></div>' +
      '<div class="filter-field"><label for="contract-filter-name">合同名称</label><input id="contract-filter-name" class="ui-input wide" type="text" placeholder="请输入名称" value="' +
      esc(contractView.name) +
      '" /></div>' +
      '<div class="filter-field"><label>签订日期</label><input id="contract-filter-from" class="ui-input date-input" type="datetime-local" value="' +
      esc(contractView.from) +
      '" /><span class="date-sep">至</span><input id="contract-filter-to" class="ui-input date-input" type="datetime-local" value="' +
      esc(contractView.to) +
      '" /></div>' +
      '<div class="filter-actions-inline"><button type="button" class="btn btn-primary" data-contract-query>查询</button><button type="button" class="btn btn-default" data-contract-reset>重置</button><button type="button" class="btn btn-default" data-contract-export>导出</button></div>' +
      '</div>' +
      '<div class="filter-row"><div class="filter-choice-line"><span class="filter-choice-label">合同类型</span><div class="segmented filter-segments" id="contract-type-filter">' +
      ['全部', '框架协议', '单次委托', '补充协议', '其他']
        .map(function (type) {
          return (
            '<button type="button" class="segment' +
            (contractView.type === type ? ' is-active' : '') +
            '" data-contract-type="' +
            type +
            '">' +
            type +
            '</button>'
          );
        })
        .join('') +
      '</div></div></div>' +
      '</div>' +
      '<div class="drawer-content-wrap">' +
      '<div class="record-count-line" style="padding-bottom: 9px">双击合同编号、名称可复制并回填筛选框；关联委托单击查看，双击复制编号</div>' +
      '<div class="drawer-table-wrap"><table class="drawer-table" style="min-width: 1220px"><thead><tr>' +
      '<th class="col-index">序号</th>' +
      contractSortHead('no', '合同编号') +
      '<th>合同名称</th><th>合同类型</th>' +
      contractSortHead('signedAt', '签订日期') +
      '<th>合同履约状态</th>' +
      contractSortHead('amount', '合同金额（元）').replace(
        'class="is-sortable',
        'style="text-align:right" class="is-sortable',
      ) +
      '<th>关联委托单</th><th>电子附件</th><th>生效期限</th><th>合同审批状态</th><th class="col-actions">操作</th>' +
      '</tr></thead><tbody>' +
      tableRows +
      '</tbody></table></div>' +
      '<div class="drawer-table-footer"><div>共 ' +
      list.length +
      ' 条</div><div class="pager"><select id="contract-page-size" aria-label="合同记录每页条数"><option value="10"' +
      (contractView.pageSize === 10 ? ' selected' : '') +
      '>10 条/页</option><option value="20"' +
      (contractView.pageSize === 20 ? ' selected' : '') +
      '>20 条/页</option><option value="50"' +
      (contractView.pageSize === 50 ? ' selected' : '') +
      '>50 条/页</option></select><div class="pager-btns">' +
      contractPager(totalPages) +
      '</div></div></div></div>';
  }

  function openContractDrawer(unit) {
    currentCustomer = unit;
    contractView = {
      no: '',
      name: '',
      from: '',
      to: '',
      type: '全部',
      sort: 'signedAt',
      direction: 'desc',
      page: 1,
      pageSize: 20,
    };
    renderContractRecords();
    ProtoUI.openDrawer('drawer-contracts');
  }

  function contractDetailMarkup(contract) {
    var attachments = contract.attachments || [];
    return (
      '<div class="drawer-content-wrap">' +
      '<div class="drawer-detail-head"><button type="button" class="back-link" data-contract-back>← 返回合同记录</button><span class="record-count-line">合同详情</span></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">关键信息</h4><div class="kv-grid">' +
      '<div class="kv-item full"><span class="kv-key">合同名称</span><span class="kv-val">' +
      esc(contract.name) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同编号</span><span class="kv-val">' +
      esc(contract.no) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同类型</span><span class="kv-val">' +
      esc(contract.type) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同金额</span><span class="kv-val">' +
      CustomerStore.money(contract.amount) +
      ' 元</span></div>' +
      '<div class="kv-item"><span class="kv-key">签订日期</span><span class="kv-val">' +
      esc(contract.signedAt || '--') +
      '</span></div>' +
      '</div></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">业务信息</h4><div class="kv-grid">' +
      '<div class="kv-item"><span class="kv-key">合同履约状态</span><span class="kv-val">' +
      performanceTag(contract.performanceStatus) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同审批状态</span><span class="kv-val">' +
      esc(contract.approvalStatus || '--') +
      '</span></div>' +
      '<div class="kv-item full"><span class="kv-key">生效期限</span><span class="kv-val">' +
      (contract.effectiveStart
        ? esc(contract.effectiveStart) +
          ' 至 ' +
          esc(contract.effectiveEnd || '--')
        : '--') +
      '</span></div>' +
      '<div class="kv-item full"><span class="kv-key">关联委托单</span><span class="kv-val">' +
      (contract.delegations && contract.delegations.length
        ? contract.delegations.map(esc).join('、')
        : '--') +
      '</span></div>' +
      '</div></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">电子附件</h4>' +
      (attachments.length
        ? '<div class="drawer-attachment-list">' +
          attachments
            .map(function (file, index) {
              return (
                '<div class="drawer-attachment-item">' +
                '<span class="file-name-text"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' +
                esc(file.name) +
                '</span><span class="drawer-attachment-meta">' +
                esc(file.size || '--') +
                '</span><button type="button" class="link-btn" data-contract-file-preview="' +
                index +
                '">预览</button><button type="button" class="link-btn" data-contract-file-download="' +
                index +
                '">下载</button></div>'
              );
            })
            .join('') +
          '</div>'
        : '<div class="drawer-empty"><span>暂无电子附件</span></div>') +
      '</div></div>'
    );
  }

  function openContractDetail(contract) {
    contractTitleEl.textContent = '合同详情';
    contractUnitEl.textContent = contract.no + ' · ' + currentCustomer.name;
    contractBody.innerHTML = contractDetailMarkup(contract);
  }

  function contractForCurrentCustomer(contractId) {
    var contracts = CustomerStore.contractsForCustomer(currentCustomer.id);
    for (var i = 0; i < contracts.length; i += 1) {
      if (contracts[i].id === contractId) {
        return contracts[i];
      }
    }
    return null;
  }

  function openDelegationDetail(delegationNo, contract) {
    contractTitleEl.textContent = '关联委托单';
    contractUnitEl.textContent = delegationNo + ' · ' + currentCustomer.name;
    contractBody.innerHTML =
      '<div class="drawer-content-wrap">' +
      '<div class="drawer-detail-head"><button type="button" class="back-link" data-delegation-back>← 返回合同记录</button><span class="record-count-line">关联委托单</span></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">关键信息</h4><div class="kv-grid">' +
      '<div class="kv-item"><span class="kv-key">委托单编号</span><span class="kv-val">' +
      esc(delegationNo) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">委托单位</span><span class="kv-val">' +
      esc(currentCustomer.name) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">关联合同编号</span><span class="kv-val">' +
      esc(contract.no) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同名称</span><span class="kv-val">' +
      esc(contract.name) +
      '</span></div>' +
      '</div></div>' +
      '<div class="detail-section"><h4 class="detail-section-title">关联合同信息</h4><div class="kv-grid">' +
      '<div class="kv-item"><span class="kv-key">合同类型</span><span class="kv-val">' +
      esc(contract.type || '--') +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同金额</span><span class="kv-val">' +
      CustomerStore.money(contract.amount) +
      ' 元</span></div>' +
      '<div class="kv-item"><span class="kv-key">签订日期</span><span class="kv-val">' +
      esc(contract.signedAt || '--') +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同履约状态</span><span class="kv-val">' +
      performanceTag(contract.performanceStatus) +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">合同审批状态</span><span class="kv-val">' +
      CustomerStore.statusTag(contract.approvalStatus || '--', 'blue') +
      '</span></div>' +
      '<div class="kv-item"><span class="kv-key">生效期限</span><span class="kv-val">' +
      (contract.effectiveStart
        ? esc(contract.effectiveStart) +
          ' 至 ' +
          esc(contract.effectiveEnd || '--')
        : '--') +
      '</span></div>' +
      '</div></div></div>';
  }

  contractBody.addEventListener('click', function (event) {
    var delegationButton = event.target.closest('[data-delegation-link]');
    if (delegationButton) {
      window.clearTimeout(delegationClickTimer);
      if (event.detail > 1) {
        return;
      }
      var linkedContract = contractForCurrentCustomer(
        delegationButton.getAttribute('data-contract-id'),
      );
      var delegationNo = delegationButton.getAttribute('data-delegation-link');
      delegationClickTimer = window.setTimeout(function () {
        if (linkedContract) {
          openDelegationDetail(delegationNo, linkedContract);
        }
      }, 220);
      return;
    }
    var sortHead = event.target.closest('[data-contract-sort]');
    if (sortHead) {
      var sortField = sortHead.getAttribute('data-contract-sort');
      if (contractView.sort === sortField) {
        contractView.direction =
          contractView.direction === 'asc' ? 'desc' : 'asc';
      } else {
        contractView.sort = sortField;
        contractView.direction = sortField === 'no' ? 'asc' : 'desc';
      }
      contractView.page = 1;
      renderContractRecords();
      return;
    }
    var typeButton = event.target.closest('[data-contract-type]');
    if (typeButton) {
      contractView.type = typeButton.getAttribute('data-contract-type');
      contractView.page = 1;
      renderContractRecords();
      return;
    }
    if (event.target.closest('[data-contract-query]')) {
      contractView.no = document
        .getElementById('contract-filter-no')
        .value.trim();
      contractView.name = document
        .getElementById('contract-filter-name')
        .value.trim();
      contractView.from = document.getElementById('contract-filter-from').value;
      contractView.to = document.getElementById('contract-filter-to').value;
      contractView.page = 1;
      renderContractRecords();
      return;
    }
    if (event.target.closest('[data-contract-reset]')) {
      contractView = {
        no: '',
        name: '',
        from: '',
        to: '',
        type: '全部',
        sort: 'signedAt',
        direction: 'desc',
        page: 1,
        pageSize: contractView.pageSize,
      };
      renderContractRecords();
      return;
    }
    if (event.target.closest('[data-contract-export]')) {
      var exportList = filteredContracts();
      if (!exportList.length) {
        ProtoUI.toast('当前筛选结果为空，无可导出数据');
        return;
      }
      CustomerStore.exportCsv(
        '委托单位合同记录_' +
          currentCustomer.name +
          '_' +
          CustomerStore.now().slice(0, 10) +
          '.csv',
        [
          '序号',
          '合同编号',
          '合同名称',
          '合同类型',
          '签订日期',
          '合同履约状态',
          '合同金额（元）',
          '关联委托单',
          '电子附件数',
          '生效开始',
          '生效结束',
          '合同审批状态',
        ],
        exportList.map(function (contract, index) {
          return [
            index + 1,
            contract.no,
            contract.name,
            contract.type,
            contract.signedAt,
            contract.performanceStatus,
            CustomerStore.money(contract.amount),
            (contract.delegations || []).join('、'),
            (contract.attachments || []).length,
            contract.effectiveStart || '--',
            contract.effectiveEnd || '--',
            contract.approvalStatus,
          ];
        }),
      );
      ProtoUI.toast('已导出 ' + exportList.length + ' 条合同记录');
      return;
    }
    var pageButton = event.target.closest('[data-contract-page]');
    if (pageButton && !pageButton.disabled) {
      var list = filteredContracts();
      var totalPages = Math.max(
        1,
        Math.ceil(list.length / contractView.pageSize),
      );
      var pageValue = pageButton.getAttribute('data-contract-page');
      if (pageValue === 'prev') {
        contractView.page = Math.max(1, contractView.page - 1);
      } else if (pageValue === 'next') {
        contractView.page = Math.min(totalPages, contractView.page + 1);
      } else {
        contractView.page = Number(pageValue);
      }
      renderContractRecords();
      return;
    }
    var detailButton = event.target.closest('[data-contract-detail]');
    if (detailButton) {
      var contract = null;
      var contracts = CustomerStore.contractsForCustomer(currentCustomer.id);
      for (var i = 0; i < contracts.length; i += 1) {
        if (contracts[i].id === detailButton.getAttribute('data-contract-detail')) {
          contract = contracts[i];
          break;
        }
      }
      if (contract) {
        openContractDetail(contract);
      }
      return;
    }
    if (
      event.target.closest('[data-contract-back]') ||
      event.target.closest('[data-delegation-back]')
    ) {
      renderContractRecords();
      return;
    }
    var filesButton = event.target.closest('[data-contract-files]');
    if (filesButton) {
      var fileContract = null;
      var contractList = CustomerStore.contractsForCustomer(currentCustomer.id);
      for (var j = 0; j < contractList.length; j += 1) {
        if (contractList[j].id === filesButton.getAttribute('data-contract-files')) {
          fileContract = contractList[j];
          break;
        }
      }
      if (fileContract) {
        CustomerStore.showFileList(
          '合同电子附件 · ' + fileContract.no,
          fileContract.attachments || [],
        );
      }
      return;
    }
    var previewButton = event.target.closest('[data-contract-file-preview]');
    if (previewButton) {
      var previewContract = findContractForDetail();
      var previewFile =
        previewContract &&
        previewContract.attachments[
          Number(previewButton.getAttribute('data-contract-file-preview'))
        ];
      if (previewFile) {
        CustomerStore.showFileInfo(
          previewFile,
          previewContract.no || '合同电子附件',
        );
      }
      return;
    }
    var downloadButton = event.target.closest('[data-contract-file-download]');
    if (downloadButton) {
      var downloadContract = findContractForDetail();
      var downloadTarget =
        downloadContract &&
        downloadContract.attachments[
          Number(downloadButton.getAttribute('data-contract-file-download'))
        ];
      if (downloadTarget) {
        CustomerStore.downloadFile(downloadTarget);
      }
    }
  });

  contractBody.addEventListener(
    'dblclick',
    function (event) {
      if (event.target.closest('[data-delegation-link]')) {
        window.clearTimeout(delegationClickTimer);
      }
    },
    true,
  );

  contractBody.addEventListener('change', function (event) {
    if (event.target.id === 'contract-page-size') {
      contractView.pageSize = Number(event.target.value);
      contractView.page = 1;
      renderContractRecords();
    }
  });

  var activeContractDetailId = '';
  var originalOpenContractDetail = openContractDetail;
  openContractDetail = function (contract) {
    activeContractDetailId = contract.id;
    originalOpenContractDetail(contract);
  };

  function findContractForDetail() {
    var contracts = CustomerStore.contractsForCustomer(currentCustomer.id);
    for (var i = 0; i < contracts.length; i += 1) {
      if (contracts[i].id === activeContractDetailId) {
        return contracts[i];
      }
    }
    return null;
  }

  /* ---------------- 微信身份抽屉 ---------------- */

  var wechatBody = document.getElementById('wechat-drawer-body');
  var wechatView = {
    name: '',
    phone: '',
    unit: '',
    status: '全部',
    sort: 'lastLogin',
    direction: 'desc',
    page: 1,
    pageSize: 20,
  };

  function renderWechatDrawer() {
    wechatBody.innerHTML =
      '<div class="drawer-filter-panel">' +
      '<div class="filter-row">' +
      '<div class="filter-field"><label for="wechat-name">客户名称</label><input id="wechat-name" class="ui-input" type="text" placeholder="请输入姓名" value="' +
      esc(wechatView.name) +
      '" /></div>' +
      '<div class="filter-field"><label for="wechat-phone">手机号</label><input id="wechat-phone" class="ui-input" type="text" placeholder="请输入手机号" value="' +
      esc(wechatView.phone) +
      '" /></div>' +
      '<div class="filter-field"><label for="wechat-unit">委托单位</label><input id="wechat-unit" class="ui-input wide" type="text" placeholder="请输入单位名称" value="' +
      esc(wechatView.unit) +
      '" /></div>' +
      '<div class="filter-actions-inline"><button type="button" class="btn btn-primary" data-wechat-query>查询</button><button type="button" class="btn btn-default" data-wechat-reset>重置</button><button type="button" class="btn btn-default" data-wechat-export>导出</button></div>' +
      '</div>' +
      '<div class="filter-row"><div class="filter-choice-line"><span class="filter-choice-label">绑定状态</span><div class="segmented filter-segments" id="wechat-status-filter">' +
      ['全部', '已绑定', '未绑定']
        .map(function (status) {
          return (
            '<button type="button" class="segment' +
            (wechatView.status === status ? ' is-active' : '') +
            '" data-wechat-status="' +
            status +
            '">' +
            status +
            '</button>'
          );
        })
        .join('') +
      '</div></div></div>' +
      '</div>' +
      '<div class="drawer-content-wrap"><div class="drawer-table-wrap"><table class="drawer-table" style="min-width: 1040px"><thead><tr>' +
      '<th class="col-index">序号</th><th>客户名称</th><th>委托单位</th><th>OpenID</th><th>AppID</th><th>联系电话</th><th>绑定状态</th>' +
      wechatSortHead('lastLogin', '最后登录时间') +
      wechatSortHead('boundAt', '绑定时间') +
      '<th class="col-actions">操作</th>' +
      '</tr></thead><tbody id="wechat-tbody"></tbody></table></div>' +
      '<div class="drawer-table-footer"><div id="wechat-total">共 0 条</div><div class="pager"><select id="wechat-page-size" aria-label="微信身份每页条数"><option value="10"' +
      (wechatView.pageSize === 10 ? ' selected' : '') +
      '>10 条/页</option><option value="20"' +
      (wechatView.pageSize === 20 ? ' selected' : '') +
      '>20 条/页</option><option value="50"' +
      (wechatView.pageSize === 50 ? ' selected' : '') +
      '>50 条/页</option></select><div class="pager-btns" id="wechat-pager"></div></div></div>' +
      '</div>';
    renderWechatRows();
  }

  function filteredWechat() {
    var list = store.wechatIdentities.filter(function (item) {
      return (
        (!wechatView.name || item.customerName.indexOf(wechatView.name) !== -1) &&
        (!wechatView.phone || item.phone.indexOf(wechatView.phone) !== -1) &&
        (!wechatView.unit || item.unitName.indexOf(wechatView.unit) !== -1) &&
        (wechatView.status === '全部' || item.status === wechatView.status)
      );
    });
    list.sort(function (a, b) {
      var result = String(a[wechatView.sort] || '').localeCompare(
        String(b[wechatView.sort] || ''),
      );
      return wechatView.direction === 'asc' ? result : -result;
    });
    return list;
  }

  function wechatSortHead(field, label) {
    var active = wechatView.sort === field;
    return (
      '<th class="is-sortable' +
      (active ? ' is-sorted' : '') +
      '" data-wechat-sort="' +
      field +
      '">' +
      label +
      ' <span class="sort-indicator">' +
      (active ? (wechatView.direction === 'asc' ? '↑' : '↓') : '↕') +
      '</span></th>'
    );
  }

  function wechatPager(totalPages) {
    var html =
      '<button type="button" data-wechat-page="prev"' +
      (wechatView.page <= 1 ? ' disabled' : '') +
      '>‹</button>';
    for (var i = 1; i <= totalPages; i += 1) {
      html +=
        '<button type="button" data-wechat-page="' +
        i +
        '"' +
        (i === wechatView.page ? ' class="is-current"' : '') +
        '>' +
        i +
        '</button>';
    }
    html +=
      '<button type="button" data-wechat-page="next"' +
      (wechatView.page >= totalPages ? ' disabled' : '') +
      '>›</button>';
    return html;
  }

  function renderWechatRows() {
    var list = filteredWechat();
    var totalPages = Math.max(
      1,
      Math.ceil(list.length / wechatView.pageSize),
    );
    if (wechatView.page > totalPages) {
      wechatView.page = totalPages;
    }
    var start = (wechatView.page - 1) * wechatView.pageSize;
    var rows = list.slice(start, start + wechatView.pageSize);
    var tbodyEl = document.getElementById('wechat-tbody');
    if (!tbodyEl) {
      return;
    }
    tbodyEl.innerHTML = rows.length
      ? rows
          .map(function (item, index) {
            return (
              '<tr>' +
              '<td class="col-index">' +
              (start + index + 1) +
              '</td>' +
              '<td><span class="copyable" data-copy="' +
              esc(item.customerName) +
              '" data-copy-target="wechat-name' +
              '">' +
              esc(item.customerName) +
              '</span></td>' +
              '<td><span class="copyable" data-copy="' +
              esc(item.unitName) +
              '" data-copy-target="wechat-unit' +
              '">' +
              esc(item.unitName) +
              '</span></td>' +
              '<td><span class="copyable" data-copy="' +
              esc(item.openId) +
              '">' +
              esc(item.openId) +
              '</span></td>' +
              '<td class="nowrap">' +
              esc(item.appId) +
              '</td>' +
              '<td class="nowrap"><span class="copyable" data-copy="' +
              esc(item.phone) +
              '" data-copy-target="wechat-phone' +
              '">' +
              esc(item.phone) +
              '</span></td>' +
              '<td>' +
              CustomerStore.statusTag(
                item.status,
                item.status === '已绑定' ? 'green' : 'gray',
              ) +
              '</td>' +
              '<td class="nowrap">' +
              esc(item.lastLogin || '--') +
              '</td>' +
              '<td class="nowrap">' +
              esc(item.boundAt || '--') +
              '</td>' +
              '<td class="col-actions">' +
              (item.status === '已绑定'
                ? '<button type="button" class="link-btn link-danger" data-wechat-unbind="' +
                  item.id +
                  '">解绑</button>'
                : '--') +
              '</td>' +
              '</tr>'
            );
          })
          .join('')
      : '<tr><td colspan="10" class="empty-cell">暂无微信身份记录</td></tr>';
    document.getElementById('wechat-total').textContent = '共 ' + list.length + ' 条';
    var pagerEl = document.getElementById('wechat-pager');
    if (pagerEl) {
      pagerEl.innerHTML = wechatPager(totalPages);
    }
  }

  document
    .getElementById('btn-wechat')
    .addEventListener('click', function () {
      wechatView = {
        name: '',
        phone: '',
        unit: '',
        status: '全部',
        sort: 'lastLogin',
        direction: 'desc',
        page: 1,
        pageSize: 20,
      };
      renderWechatDrawer();
      ProtoUI.openDrawer('drawer-wechat');
    });

  wechatBody.addEventListener('click', function (event) {
    var sortHead = event.target.closest('[data-wechat-sort]');
    if (sortHead) {
      var sortField = sortHead.getAttribute('data-wechat-sort');
      if (wechatView.sort === sortField) {
        wechatView.direction =
          wechatView.direction === 'asc' ? 'desc' : 'asc';
      } else {
        wechatView.sort = sortField;
        wechatView.direction = 'desc';
      }
      wechatView.page = 1;
      renderWechatDrawer();
      return;
    }
    var statusButton = event.target.closest('[data-wechat-status]');
    if (statusButton) {
      wechatView.status = statusButton.getAttribute('data-wechat-status');
      wechatView.page = 1;
      renderWechatDrawer();
      return;
    }
    if (event.target.closest('[data-wechat-query]')) {
      wechatView.name = document.getElementById('wechat-name').value.trim();
      wechatView.phone = document.getElementById('wechat-phone').value.trim();
      wechatView.unit = document.getElementById('wechat-unit').value.trim();
      wechatView.page = 1;
      renderWechatRows();
      return;
    }
    if (event.target.closest('[data-wechat-reset]')) {
      wechatView = {
        name: '',
        phone: '',
        unit: '',
        status: '全部',
        sort: 'lastLogin',
        direction: 'desc',
        page: 1,
        pageSize: wechatView.pageSize,
      };
      renderWechatDrawer();
      return;
    }
    if (event.target.closest('[data-wechat-export]')) {
      var list = filteredWechat();
      if (!list.length) {
        ProtoUI.toast('当前筛选结果为空，无可导出数据');
        return;
      }
      CustomerStore.exportCsv(
        '微信身份_' + CustomerStore.now().slice(0, 10) + '.csv',
        [
          '序号',
          '客户名称',
          '委托单位',
          'OpenID',
          'AppID',
          '联系电话',
          '绑定状态',
          '最后登录时间',
          '绑定时间',
        ],
        list.map(function (item, index) {
          return [
            index + 1,
            item.customerName,
            item.unitName,
            item.openId,
            item.appId,
            item.phone,
            item.status,
            item.lastLogin,
            item.boundAt,
          ];
        }),
      );
      ProtoUI.toast('已导出 ' + list.length + ' 条微信身份记录');
      return;
    }
    var pageButton = event.target.closest('[data-wechat-page]');
    if (pageButton && !pageButton.disabled) {
      var pageList = filteredWechat();
      var pageCount = Math.max(
        1,
        Math.ceil(pageList.length / wechatView.pageSize),
      );
      var pageValue = pageButton.getAttribute('data-wechat-page');
      if (pageValue === 'prev') {
        wechatView.page = Math.max(1, wechatView.page - 1);
      } else if (pageValue === 'next') {
        wechatView.page = Math.min(pageCount, wechatView.page + 1);
      } else {
        wechatView.page = Number(pageValue);
      }
      renderWechatRows();
      return;
    }
    var unbindButton = event.target.closest('[data-wechat-unbind]');
    if (unbindButton) {
      var identityId = unbindButton.getAttribute('data-wechat-unbind');
      var identity = null;
      for (var i = 0; i < store.wechatIdentities.length; i += 1) {
        if (store.wechatIdentities[i].id === identityId) {
          identity = store.wechatIdentities[i];
          break;
        }
      }
      if (!identity) {
        return;
      }
      ProtoUI.confirm({
        title: '解绑微信身份',
        message:
          '解绑后该客户可重新通过小程序绑定，历史绑定记录仍保留。是否继续？',
        confirmText: '解绑',
        danger: true,
        onConfirm: function () {
          identity.status = '未绑定';
          CustomerStore.persist();
          renderWechatRows();
          ProtoUI.toast('解绑成功');
        },
      });
    }
  });

  wechatBody.addEventListener('change', function (event) {
    if (event.target.id === 'wechat-page-size') {
      wechatView.pageSize = Number(event.target.value);
      wechatView.page = 1;
      renderWechatDrawer();
    }
  });

  syncFilterControls();
  render();
  window.requestAnimationFrame(function () {
    if (tableWrap && view.wrapScrollTop) {
      tableWrap.scrollTop = view.wrapScrollTop;
    }
  });
})();
