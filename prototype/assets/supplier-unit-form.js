(function () {
  'use strict';

  var esc = CustomerStore.escape;
  var search = new URLSearchParams(window.location.search);
  var editId = search.get('id') || '';
  var existing = editId ? CustomerStore.supplierById(editId) : null;

  if (editId && (!existing || existing.deleted)) {
    window.location.replace('supplier-units.html');
    return;
  }

  var isEdit = Boolean(existing);
  var dirty = false;
  var valid = false;
  var touched = {};
  var errors = {};
  var MEMORY_KEY = 'jplims_form_memory_supplier_unit_v1';
  var memory = null;

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  var draft = {
    code: existing ? existing.code : '',
    name: existing ? existing.name : '',
    creditCode: existing ? existing.creditCode : '',
    categories: existing ? copy(existing.categories || []) : [],
    level: existing ? existing.level || '' : '',
    coopStatus: existing ? existing.coopStatus : '合作中',
    systemStatus: existing ? existing.systemStatus : '启用',
    contact: existing ? existing.contact || '' : '',
    phone: existing ? existing.phone || '' : '',
    email: existing ? existing.email || '' : '',
    remark: existing ? existing.remark || '' : '',
    files: existing ? copy(existing.files || []) : [],
  };

  if (!isEdit) {
    try {
      memory = JSON.parse(localStorage.getItem(MEMORY_KEY) || 'null');
    } catch (error) {
      memory = null;
    }
    if (memory) {
      draft.categories = Array.isArray(memory.categories)
        ? copy(memory.categories)
        : draft.categories;
      draft.level = draft.level || memory.level || '';
      draft.coopStatus = memory.coopStatus || draft.coopStatus;
      draft.systemStatus = memory.systemStatus || draft.systemStatus;
      draft.contact = memory.contact || '';
      draft.phone = memory.phone || '';
      draft.email = memory.email || '';
      draft.remark = memory.remark || '';
    }
  }

  var nameInput = document.getElementById('supplier-name');
  var creditInput = document.getElementById('supplier-credit');
  var contactInput = document.getElementById('supplier-contact');
  var phoneInput = document.getElementById('supplier-phone');
  var emailInput = document.getElementById('supplier-email');
  var remarkInput = document.getElementById('supplier-remark');
  var categoryGroup = document.getElementById('supplier-category-group');
  var levelGroup = document.getElementById('supplier-level-group');
  var coopGroup = document.getElementById('supplier-coop-group');
  var systemGroup = document.getElementById('supplier-system-group');
  var fileInput = document.getElementById('supplier-file-input');
  var fileTbody = document.getElementById('supplier-file-tbody');
  var saveButton = document.getElementById('supplier-save');
  var summaryEl = document.getElementById('supplier-form-summary');
  var changeButton = document.getElementById('supplier-change-records');
  var changeObject = '全部';
  var changeDirection = 'desc';
  var visibleChangeExportRows = [];

  CustomerStore.bindCopy();
  document.getElementById('supplier-form-title').textContent = isEdit
    ? '修改供应商'
    : '新增供应商';
  document.body.dataset.pageLabel = isEdit ? '修改供应商' : '新增供应商';
  document.title = (isEdit ? '修改供应商' : '新增供应商') + ' - 极沛LIMS';
  changeButton.hidden = !isEdit;
  document.getElementById('field-supplier-code').hidden = !isEdit;
  document.getElementById('supplier-code-value').textContent = draft.code || '--';
  document
    .getElementById('supplier-code-value')
    .setAttribute('data-copy', draft.code || '');

  if (isEdit && existing.hasReferences) {
    document.getElementById('supplier-reference-tip').innerHTML =
      '<div class="reference-tip"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4"/><path d="M12 16h.01"/></svg><span>该供应商已有供货记录，本页不提供删除入口；如需停止合作，请将合作状态改为“终止合作”。</span></div>';
  }
  if (isEdit && existing.oldSupplyType) {
    document.getElementById('supplier-legacy-note').innerHTML =
      '<div class="legacy-note">历史供应类型：' +
      esc(existing.oldSupplyType) +
      '（只读保留）。保存前必须至少补选 1 个新供应商类别。</div>';
  }

  function fillValues() {
    nameInput.value = draft.name;
    creditInput.value = draft.creditCode;
    contactInput.value = draft.contact;
    phoneInput.value = draft.phone;
    emailInput.value = draft.email;
    remarkInput.value = draft.remark;
    syncGroup(categoryGroup, 'value', draft.categories, true);
    syncGroup(levelGroup, 'value', draft.level, false);
    syncGroup(coopGroup, 'value', draft.coopStatus, false);
    syncGroup(systemGroup, 'value', draft.systemStatus, false);
  }

  function syncGroup(group, attr, value, multi) {
    Array.prototype.forEach.call(group.querySelectorAll('.segment'), function (item) {
      item.classList.toggle(
        'is-active',
        multi
          ? value.indexOf(item.getAttribute('data-' + attr)) !== -1
          : item.getAttribute('data-' + attr) === value,
      );
    });
  }

  function renderFiles() {
    if (!draft.files.length) {
      fileTbody.innerHTML =
        '<tr><td colspan="6" class="table-empty-inline">暂无资质文件</td></tr>';
      return;
    }
    fileTbody.innerHTML = draft.files
      .map(function (file, index) {
        return (
          '<tr>' +
          '<td class="col-index">' +
          (index + 1) +
          '</td>' +
          '<td class="file-name"><span class="file-name-text"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' +
          esc(file.name) +
          '</span></td>' +
          '<td class="nowrap">' +
          esc(file.size || '--') +
          '</td>' +
          '<td class="nowrap">' +
          esc(file.uploader || '--') +
          '</td>' +
          '<td class="nowrap">' +
          esc(file.uploadedAt || '--') +
          '</td>' +
          '<td class="col-actions"><div class="file-actions"><button type="button" class="link-btn" data-supplier-file-preview="' +
          index +
          '">预览</button><button type="button" class="link-btn" data-supplier-file-download="' +
          index +
          '">下载</button><button type="button" class="link-btn link-danger" data-supplier-file-delete="' +
          index +
          '">删除</button></div></td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function showMemoryHint() {
    if (!memory || isEdit) {
      return;
    }
    document.getElementById('supplier-memory-hint').innerHTML =
      '<div class="memory-hint">' +
      '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"/><path d="M12 6v6l4 2"/></svg>' +
      '<span class="memory-text">已带入上次填写的供应商类别、状态和联系信息，请确认后保存。</span>' +
      '<button type="button" class="text-action" data-dismiss-supplier-memory>知道了</button>' +
      '</div>';
  }

  function syncDraft() {
    draft.name = nameInput.value.trim();
    draft.creditCode = creditInput.value.trim().toUpperCase();
    draft.contact = contactInput.value.trim();
    draft.phone = phoneInput.value.trim();
    draft.email = emailInput.value.trim();
    draft.remark = remarkInput.value.trim();
  }

  function validate() {
    syncDraft();
    errors = {};
    var others = CustomerStore.state.suppliers.filter(function (supplier) {
      return !supplier.deleted && (!existing || supplier.id !== existing.id);
    });
    if (!draft.name) {
      errors.name = '请输入供应商名称';
    } else if (
      others.some(function (supplier) {
        return supplier.name === draft.name;
      })
    ) {
      errors.name = '该供应商已存在';
    }
    if (!draft.creditCode) {
      errors.creditCode = '请输入统一社会信用代码';
    } else if (
      draft.creditCode.length !== 18 ||
      !/^[0-9A-HJ-NP-RT-UW-Y]{18}$/.test(draft.creditCode)
    ) {
      errors.creditCode =
        '请输入 18 位数字或大写字母，且不能包含 I、O、S、V、Z';
    } else if (
      others.some(function (supplier) {
        return supplier.creditCode === draft.creditCode;
      })
    ) {
      errors.creditCode = '该供应商已存在';
    }
    if (!draft.categories.length) {
      errors.categories = '请至少选择 1 类';
    }
    if (!draft.coopStatus) {
      errors.coopStatus = '请选择合作状态';
    }
    if (!draft.systemStatus) {
      errors.systemStatus = '请选择系统状态';
    }
    if (
      draft.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)
    ) {
      errors.email = '邮箱格式不正确';
    }
    valid = Object.keys(errors).length === 0;
    updateErrors();
    saveButton.disabled = !valid;
    var missing = 0;
    if (!draft.name) {
      missing += 1;
    }
    if (!draft.creditCode) {
      missing += 1;
    }
    if (!draft.categories.length) {
      missing += 1;
    }
    if (!draft.coopStatus) {
      missing += 1;
    }
    if (!draft.systemStatus) {
      missing += 1;
    }
    if (valid) {
      summaryEl.textContent = '信息已完整，可以保存';
      summaryEl.className = 'form-summary is-ready';
    } else if (missing) {
      summaryEl.textContent = '尚有 ' + missing + ' 项必填未完成';
      summaryEl.className = 'form-summary';
    } else {
      summaryEl.textContent = '存在格式或重复校验问题，请检查标红项';
      summaryEl.className = 'form-summary';
    }
    return valid;
  }

  function updateErrors() {
    Object.keys(errors).forEach(function (field) {
      var errorEl = document.querySelector(
        '[data-supplier-error="' + field + '"]',
      );
      if (!errorEl) {
        return;
      }
      errorEl.textContent = touched[field] ? errors[field] : '';
      var wrapper = errorEl.closest('.field');
      if (wrapper) {
        wrapper.classList.toggle('has-error', Boolean(touched[field]));
      }
    });
    ['name', 'creditCode', 'categories', 'coopStatus', 'systemStatus', 'email'].forEach(
      function (field) {
        if (errors[field]) {
          return;
        }
        var errorEl = document.querySelector(
          '[data-supplier-error="' + field + '"]',
        );
        if (errorEl) {
          errorEl.textContent = '';
          var wrapper = errorEl.closest('.field');
          if (wrapper) {
            wrapper.classList.remove('has-error');
          }
        }
      },
    );
  }

  function bindInput(input, field) {
    input.addEventListener('input', function () {
      if (field === 'creditCode') {
        this.value = this.value.toUpperCase().replace(/\s/g, '');
      }
      touched[field] = true;
      dirty = true;
      validate();
    });
    input.addEventListener('blur', function () {
      touched[field] = true;
      validate();
    });
  }

  bindInput(nameInput, 'name');
  bindInput(creditInput, 'creditCode');
  bindInput(contactInput, 'contact');
  bindInput(phoneInput, 'phone');
  bindInput(emailInput, 'email');
  bindInput(remarkInput, 'remark');

  categoryGroup.addEventListener('click', function (event) {
    var button = event.target.closest('[data-value]');
    if (!button) {
      return;
    }
    var category = button.getAttribute('data-value');
    var index = draft.categories.indexOf(category);
    if (index === -1) {
      draft.categories.push(category);
    } else {
      draft.categories.splice(index, 1);
    }
    touched.categories = true;
    dirty = true;
    syncGroup(categoryGroup, 'value', draft.categories, true);
    validate();
  });

  function bindSingleGroup(group, field, value) {
    group.addEventListener('click', function (event) {
      var button = event.target.closest('[data-value]');
      if (!button) {
        return;
      }
      draft[field] = button.getAttribute('data-value');
      touched[field] = true;
      dirty = true;
      syncGroup(group, 'value', draft[field], false);
      validate();
    });
  }

  bindSingleGroup(levelGroup, 'level');
  bindSingleGroup(coopGroup, 'coopStatus');
  bindSingleGroup(systemGroup, 'systemStatus');

  document
    .getElementById('supplier-upload-btn')
    .addEventListener('click', function () {
      fileInput.click();
    });

  fileInput.addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    if (!files.length) {
      return;
    }
    files.forEach(function (file) {
      draft.files.push({
        id: CustomerStore.uid('file'),
        name: file.name,
        size: CustomerStore.fileSize(file.size),
        uploader: '管理员',
        uploadedAt: CustomerStore.now(),
      });
    });
    fileInput.value = '';
    dirty = true;
    renderFiles();
    ProtoUI.toast('资质文件已加入原型列表');
  });

  fileTbody.addEventListener('click', function (event) {
    var previewButton = event.target.closest('[data-supplier-file-preview]');
    if (previewButton) {
      var previewFile =
        draft.files[
          Number(previewButton.getAttribute('data-supplier-file-preview'))
        ];
      if (previewFile) {
        CustomerStore.showFileInfo(previewFile, draft.name || '供应商资质文件');
      }
      return;
    }
    var downloadButton = event.target.closest('[data-supplier-file-download]');
    if (downloadButton) {
      var downloadFile =
        draft.files[
          Number(downloadButton.getAttribute('data-supplier-file-download'))
        ];
      if (downloadFile) {
        CustomerStore.downloadFile(downloadFile);
      }
      return;
    }
    var deleteButton = event.target.closest('[data-supplier-file-delete]');
    if (deleteButton) {
      draft.files.splice(
        Number(deleteButton.getAttribute('data-supplier-file-delete')),
        1,
      );
      dirty = true;
      renderFiles();
      ProtoUI.toast('资质文件已移除');
    }
  });

  function buildChangeRows() {
    var rows = [];
    var labels = {
      name: '供应商名称',
      creditCode: '统一社会信用代码',
      level: '供应商等级',
      coopStatus: '合作状态',
      systemStatus: '系统状态',
      contact: '联系人',
      phone: '联系电话',
      email: '联系邮箱',
      remark: '备注',
    };
    Object.keys(labels).forEach(function (field) {
      if (String(existing[field] || '') !== String(draft[field] || '')) {
        rows.push({
          object: '供应商基本信息',
          field: labels[field],
          before: existing[field] || '--',
          after: draft[field] || '--',
        });
      }
    });
    var oldCategories = existing.categories || [];
    if (oldCategories.join('、') !== draft.categories.join('、')) {
      rows.push({
        object: '供应商类别',
        field: '供应商类别',
        before: oldCategories.join('、') || '未分类',
        after: draft.categories.join('、') || '未分类',
      });
    }
    return rows;
  }

  saveButton.addEventListener('click', function () {
    if (!validate()) {
      return;
    }
    if (isEdit) {
      var changes = buildChangeRows();
      existing.name = draft.name;
      existing.creditCode = draft.creditCode;
      existing.categories = copy(draft.categories);
      existing.level = draft.level;
      existing.coopStatus = draft.coopStatus;
      existing.systemStatus = draft.systemStatus;
      existing.contact = draft.contact;
      existing.phone = draft.phone;
      existing.email = draft.email;
      existing.remark = draft.remark;
      existing.files = copy(draft.files);
      CustomerStore.addChange('supplier', existing.id, changes, '管理员');
    } else {
      var number = CustomerStore.state.suppliers.length + 1;
      var code = 'GYS2026-' + String(number).padStart(4, '0');
      CustomerStore.state.suppliers.push({
        id: CustomerStore.uid('sup'),
        code: code,
        name: draft.name,
        creditCode: draft.creditCode,
        categories: copy(draft.categories),
        level: draft.level,
        coopStatus: draft.coopStatus,
        systemStatus: draft.systemStatus,
        contact: draft.contact,
        phone: draft.phone,
        email: draft.email,
        remark: draft.remark,
        registeredBy: '管理员',
        registeredAt: CustomerStore.now(),
        oldSupplyType: '',
        hasReferences: false,
        files: copy(draft.files),
      });
    }
    try {
      localStorage.setItem(
        MEMORY_KEY,
        JSON.stringify({
          categories: draft.categories,
          level: draft.level,
          coopStatus: draft.coopStatus,
          systemStatus: draft.systemStatus,
          contact: draft.contact,
          phone: draft.phone,
          email: draft.email,
          remark: draft.remark,
          savedAt: CustomerStore.now(),
        }),
      );
    } catch (error) {
      /* Input memory is optional when storage is unavailable. */
    }
    CustomerStore.persist();
    dirty = false;
    window.location.href = 'supplier-units.html';
  });

  function leavePage() {
    if (!dirty) {
      window.location.href = 'supplier-units.html';
      return;
    }
    ProtoUI.confirm({
      title: '放弃未保存内容',
      message: '当前表单有未保存内容，离开后将丢失。是否继续？',
      confirmText: '放弃并返回',
      danger: true,
      onConfirm: function () {
        dirty = false;
        window.location.href = 'supplier-units.html';
      },
    });
  }

  document.getElementById('supplier-back').addEventListener('click', function (event) {
    event.preventDefault();
    leavePage();
  });
  document.getElementById('supplier-cancel').addEventListener('click', leavePage);

  function renderChanges() {
    visibleChangeExportRows = [];
    document.getElementById('supplier-change-name').textContent =
      (isEdit ? existing.name : draft.name) || '供应商';
    var groups = isEdit
      ? CustomerStore.changesFor('supplier', existing.id)
      : [];
    var body = document.getElementById('supplier-change-body');
    if (!groups.length) {
      body.innerHTML =
        '<div class="drawer-empty"><strong>暂无变更记录</strong><span>保存修改后将自动生成字段级变更记录</span></div>';
      return;
    }
    groups = groups.slice().sort(function (a, b) {
      var result = a.time.localeCompare(b.time);
      return changeDirection === 'asc' ? result : -result;
    });
    var filterButtons = ['全部', '供应商基本信息', '供应商类别'];
    var visibleGroups = groups
      .map(function (group) {
        return {
          group: group,
          rows: group.rows.filter(function (row) {
            return changeObject === '全部' || row.object === changeObject;
          }),
        };
      })
      .filter(function (entry) {
        return entry.rows.length;
      });
    if (!visibleGroups.length) {
      body.innerHTML =
        '<div class="change-toolbar"><div class="segmented filter-segments">' +
        filterButtons
          .map(function (objectName) {
            return (
              '<button type="button" class="segment' +
              (changeObject === objectName ? ' is-active' : '') +
              '" data-supplier-change-object="' +
              objectName +
              '">' +
              objectName +
              '</button>'
            );
          })
          .join('') +
        '</div><button type="button" class="text-action" data-supplier-change-sort>时间' +
        (changeDirection === 'desc' ? '倒序 ↓' : '正序 ↑') +
        '</button></div><div class="drawer-empty"><strong>当前筛选下暂无变更记录</strong></div>';
      return;
    }
    visibleGroups.forEach(function (entry) {
      entry.rows.forEach(function (row) {
        visibleChangeExportRows.push([
          entry.group.time,
          entry.group.operator,
          row.object,
          row.field,
          row.before || '--',
          row.after || '--',
        ]);
      });
    });
    body.innerHTML =
      '<div class="change-toolbar"><div class="segmented filter-segments">' +
      filterButtons
        .map(function (objectName) {
          return (
            '<button type="button" class="segment' +
            (changeObject === objectName ? ' is-active' : '') +
            '" data-supplier-change-object="' +
            objectName +
            '">' +
            objectName +
            '</button>'
          );
        })
        .join('') +
      '</div><button type="button" class="text-action" data-supplier-change-sort>时间' +
      (changeDirection === 'desc' ? '倒序 ↓' : '正序 ↑') +
      '</button></div>' +
      '<div class="record-count-line" style="margin-bottom:12px">共 <strong>' +
      visibleGroups.length +
      '</strong> 组变更记录</div><div class="change-list">' +
      visibleGroups
        .map(function (entry) {
          var group = entry.group;
          return (
            '<section class="change-group"><div class="change-group-head"><span><strong>' +
            esc(group.time) +
            '</strong>　操作人：' +
            esc(group.operator) +
            '</span><span>' +
            entry.rows.length +
            ' 项字段变更</span></div><table class="change-table"><thead><tr><th>变更对象</th><th>变更字段</th><th>变更前</th><th>变更后</th></tr></thead><tbody>' +
            entry.rows
              .map(function (row) {
                return (
                  '<tr><td>' +
                  esc(row.object) +
                  '</td><td>' +
                  esc(row.field) +
                  '</td><td class="change-before">' +
                  esc(row.before || '--') +
                  '</td><td class="change-after">' +
                  esc(row.after || '--') +
                  '</td></tr>'
                );
              })
              .join('') +
            '</tbody></table></section>'
          );
        })
        .join('') +
      '</div>';
  }

  changeButton.addEventListener('click', function () {
    renderChanges();
    ProtoUI.openDrawer('drawer-supplier-changes');
  });

  document
    .querySelector('[data-export-supplier-changes]')
    .addEventListener('click', function () {
      if (!visibleChangeExportRows.length) {
        ProtoUI.toast('当前筛选下暂无变更记录，无可导出数据');
        return;
      }
      var supplierName = ((isEdit ? existing.name : draft.name) || '供应商')
        .replace(/[\\/:*?"<>|]/g, '_');
      CustomerStore.exportCsv(
        '变更记录_' +
          supplierName +
          '_' +
          CustomerStore.now().slice(0, 10) +
          '.csv',
        ['变更时间', '操作人', '变更对象', '变更字段', '变更前', '变更后'],
        visibleChangeExportRows,
      );
      ProtoUI.toast(
        '已导出 ' + visibleChangeExportRows.length + ' 条变更明细',
      );
    });

  document
    .getElementById('supplier-change-body')
    .addEventListener('click', function (event) {
      var objectButton = event.target.closest('[data-supplier-change-object]');
      if (objectButton) {
        changeObject = objectButton.getAttribute('data-supplier-change-object');
        renderChanges();
        return;
      }
      if (event.target.closest('[data-supplier-change-sort]')) {
        changeDirection = changeDirection === 'desc' ? 'asc' : 'desc';
        renderChanges();
      }
    });

  document
    .getElementById('supplier-memory-hint')
    .addEventListener('click', function (event) {
      if (event.target.closest('[data-dismiss-supplier-memory]')) {
        this.innerHTML = '';
      }
    });

  fillValues();
  renderFiles();
  validate();
  showMemoryHint();
})();
