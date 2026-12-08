(function () {
  'use strict';

  var esc = CustomerStore.escape;
  var search = new URLSearchParams(window.location.search);
  var editId = search.get('id') || '';
  var existing = editId ? CustomerStore.customerById(editId) : null;

  if (editId && (!existing || existing.deleted)) {
    window.location.replace('customer-units.html');
    return;
  }

  var isEdit = Boolean(existing);
  var errors = { base: {}, contacts: [], contactGlobal: '' };
  var touched = {};
  var dirty = false;
  var valid = false;
  var MEMORY_KEY = 'jplims_form_memory_customer_unit_v1';
  var memory = null;

  function copy(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function blankContact(primary) {
    return {
      id: CustomerStore.uid('ct'),
      name: '',
      title: '',
      phone: '',
      email: '',
      primary: Boolean(primary),
    };
  }

  var draft = {
    name: existing ? existing.name : '',
    creditCode: existing ? existing.creditCode : '',
    unitType: existing ? existing.unitType : '',
    regAddress: existing ? existing.regAddress : '',
    officeAddress: existing ? existing.officeAddress : '',
    remark: existing ? existing.remark : '',
    contacts:
      existing && existing.contacts && existing.contacts.length
        ? copy(existing.contacts)
        : [blankContact(true)],
    attachments: existing ? copy(existing.attachments || []) : [],
  };

  if (!isEdit) {
    try {
      memory = JSON.parse(localStorage.getItem(MEMORY_KEY) || 'null');
    } catch (error) {
      memory = null;
    }
    if (memory) {
      draft.unitType = draft.unitType || memory.unitType || '';
      draft.regAddress = draft.regAddress || memory.regAddress || '';
      draft.officeAddress = draft.officeAddress || memory.officeAddress || '';
      draft.remark = draft.remark || memory.remark || '';
    }
  }

  var nameInput = document.getElementById('unit-name');
  var creditInput = document.getElementById('unit-credit');
  var regAddressInput = document.getElementById('unit-reg-address');
  var officeAddressInput = document.getElementById('unit-office-address');
  var remarkInput = document.getElementById('unit-remark');
  var typeGroup = document.getElementById('unit-type-group');
  var contactTbody = document.getElementById('contact-tbody');
  var fileTbody = document.getElementById('unit-file-tbody');
  var fileInput = document.getElementById('unit-file-input');
  var saveButton = document.getElementById('btn-save');
  var formSummary = document.getElementById('form-summary');
  var changeButton = document.getElementById('btn-change-records');
  var changeObject = '全部';
  var changeDirection = 'desc';
  var visibleChangeExportRows = [];

  CustomerStore.bindCopy();
  document.getElementById('form-title').textContent = isEdit
    ? '修改委托单位'
    : '新增委托单位';
  document.body.dataset.pageLabel = isEdit ? '修改委托单位' : '新增委托单位';
  document.title =
    (isEdit ? '修改委托单位' : '新增委托单位') + ' - 极沛LIMS';
  changeButton.hidden = !isEdit;

  function fillBaseValues() {
    nameInput.value = draft.name;
    creditInput.value = draft.creditCode;
    regAddressInput.value = draft.regAddress;
    officeAddressInput.value = draft.officeAddress;
    remarkInput.value = draft.remark;
    Array.prototype.forEach.call(typeGroup.querySelectorAll('.segment'), function (item) {
      item.classList.toggle(
        'is-active',
        item.getAttribute('data-value') === draft.unitType,
      );
    });
  }

  function renderContacts() {
    if (!draft.contacts.length) {
      contactTbody.innerHTML =
        '<tr><td colspan="7" class="table-empty-inline">请至少添加 1 个业务联系人</td></tr>';
      return;
    }
    contactTbody.innerHTML = draft.contacts
      .map(function (contact, index) {
        return (
          '<tr data-contact-index="' +
          index +
          '">' +
          '<td class="col-index">' +
          (index + 1) +
          '</td>' +
          '<td><input class="ui-input" type="text" maxlength="50" data-contact-field="name" value="' +
          esc(contact.name) +
          '" placeholder="请输入姓名" /><span class="cell-error" data-contact-error="name"></span></td>' +
          '<td><input class="ui-input" type="text" maxlength="50" data-contact-field="title" value="' +
          esc(contact.title) +
          '" placeholder="请输入职务" /></td>' +
          '<td><input class="ui-input" type="text" maxlength="11" data-contact-field="phone" value="' +
          esc(contact.phone) +
          '" placeholder="11 位手机号" /><span class="cell-error" data-contact-error="phone"></span></td>' +
          '<td><input class="ui-input" type="text" maxlength="100" data-contact-field="email" value="' +
          esc(contact.email) +
          '" placeholder="邮箱" /><span class="cell-error" data-contact-error="email"></span></td>' +
          '<td class="col-primary"><label class="row-radio"><input type="radio" name="primary-contact" value="' +
          index +
          '"' +
          (contact.primary ? ' checked' : '') +
          ' />主联系人</label></td>' +
          '<td class="col-actions"><div class="row-actions" style="justify-content:flex-end">' +
          (contact.primary
            ? ''
            : '<button type="button" class="remove-row" data-set-primary="' +
              index +
              '">设为主联系人</button>') +
          '<button type="button" class="remove-row" data-remove-contact="' +
          index +
          '"' +
          (draft.contacts.length <= 1 ? ' disabled title="至少保留 1 个业务联系人"' : '') +
          '>删除</button></div></td>' +
          '</tr>'
        );
      })
      .join('');
    applyContactErrors();
  }

  function renderAttachments() {
    if (!draft.attachments.length) {
      fileTbody.innerHTML =
        '<tr><td colspan="6" class="table-empty-inline">暂无附件</td></tr>';
      return;
    }
    fileTbody.innerHTML = draft.attachments
      .map(function (file, index) {
        return (
          '<tr data-file-index="' +
          index +
          '">' +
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
          '<td class="col-actions"><div class="file-actions"><button type="button" class="link-btn" data-unit-file-preview="' +
          index +
          '">预览</button><button type="button" class="link-btn" data-unit-file-download="' +
          index +
          '">下载</button><button type="button" class="link-btn link-danger" data-unit-file-delete="' +
          index +
          '">删除</button></div></td>' +
          '</tr>'
        );
      })
      .join('');
  }

  function showMemoryHint() {
    var hint = document.getElementById('form-memory-hint');
    if (!memory || isEdit) {
      hint.innerHTML = '';
      return;
    }
    var hasContact = memory.contacts && memory.contacts.length;
    hint.innerHTML =
      '<div class="memory-hint">' +
      '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"/><path d="M12 6v6l4 2"/></svg>' +
      '<span class="memory-text">已带入上次填写的单位类型、地址和备注，请确认后保存。' +
      (hasContact ? '联系人身份信息不会自动带入，避免误填。' : '') +
      '</span>' +
      (hasContact
        ? '<button type="button" class="text-action" data-use-memory-contact>带入上次主联系人</button>'
        : '') +
      '<button type="button" class="text-action" data-dismiss-memory>知道了</button>' +
      '</div>';
  }

  function syncDraftFromDom() {
    draft.name = nameInput.value.trim();
    draft.creditCode = creditInput.value.trim().toUpperCase();
    draft.regAddress = regAddressInput.value.trim();
    draft.officeAddress = officeAddressInput.value.trim();
    draft.remark = remarkInput.value.trim();
    Array.prototype.forEach.call(
      contactTbody.querySelectorAll('tr[data-contact-index]'),
      function (row) {
        var index = Number(row.getAttribute('data-contact-index'));
        if (!draft.contacts[index]) {
          return;
        }
        var nameField = row.querySelector('[data-contact-field="name"]');
        var titleField = row.querySelector('[data-contact-field="title"]');
        var phoneField = row.querySelector('[data-contact-field="phone"]');
        var emailField = row.querySelector('[data-contact-field="email"]');
        draft.contacts[index].name = nameField.value.trim();
        draft.contacts[index].title = titleField.value.trim();
        draft.contacts[index].phone = phoneField.value.trim();
        draft.contacts[index].email = emailField.value.trim();
      },
    );
  }

  function validate() {
    syncDraftFromDom();
    errors = { base: {}, contacts: [], contactGlobal: '' };
    var otherUnits = CustomerStore.state.customers.filter(function (unit) {
      return !unit.deleted && (!existing || unit.id !== existing.id);
    });
    if (!draft.name) {
      errors.base.name = '请输入委托单位名称';
    } else if (
      otherUnits.some(function (unit) {
        return unit.name === draft.name;
      })
    ) {
      errors.base.name = '该单位已存在';
    }

    if (!draft.creditCode) {
      errors.base.creditCode = '请输入统一社会信用代码';
    } else if (
      draft.creditCode.length !== 18 ||
      !/^[0-9A-HJ-NP-RT-UW-Y]{18}$/.test(draft.creditCode)
    ) {
      errors.base.creditCode =
        '请输入 18 位数字或大写字母，且不能包含 I、O、S、V、Z';
    } else if (
      otherUnits.some(function (unit) {
        return unit.creditCode === draft.creditCode;
      })
    ) {
      errors.base.creditCode = '该单位已存在';
    }

    if (!draft.unitType) {
      errors.base.unitType = '请选择单位类型';
    }
    if (!draft.regAddress) {
      errors.base.regAddress = '请输入注册地址';
    }
    if (!draft.contacts.length) {
      errors.contactGlobal = '请至少添加 1 个业务联系人';
    }

    var phoneMap = {};
    errors.contacts = draft.contacts.map(function (contact) {
      var item = {};
      if (!contact.name) {
        item.name = '请输入联系人姓名';
      }
      if (!contact.phone) {
        item.phone = '请输入手机号';
      } else if (!/^1\d{10}$/.test(contact.phone)) {
        item.phone = '手机号格式不正确';
      } else {
        if (!phoneMap[contact.phone]) {
          phoneMap[contact.phone] = [];
        }
        phoneMap[contact.phone].push(contact);
      }
      if (
        contact.email &&
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact.email)
      ) {
        item.email = '邮箱格式不正确';
      }
      return item;
    });
    Object.keys(phoneMap).forEach(function (phone) {
      if (phoneMap[phone].length > 1) {
        draft.contacts.forEach(function (contact, index) {
          if (contact.phone === phone) {
            errors.contacts[index].phone = '同一单位联系人手机号不能重复';
          }
        });
      }
    });

    var hasBaseError = Object.keys(errors.base).length > 0;
    var hasContactError = errors.contacts.some(function (item) {
      return Object.keys(item).length > 0;
    });
    valid =
      !hasBaseError &&
      !hasContactError &&
      !errors.contactGlobal &&
      draft.contacts.length > 0;

    updateFieldErrors();
    applyContactErrors();
    saveButton.disabled = !valid;
    var missing = countMissingRequired();
    if (valid) {
      formSummary.textContent = '信息已完整，可以保存';
      formSummary.className = 'form-summary is-ready';
    } else if (missing > 0) {
      formSummary.textContent = '尚有 ' + missing + ' 项必填未完成';
      formSummary.className = 'form-summary';
    } else {
      formSummary.textContent = '存在格式或重复校验问题，请检查标红项';
      formSummary.className = 'form-summary';
    }
    return valid;
  }

  function countMissingRequired() {
    var count = 0;
    if (!draft.name) {
      count += 1;
    }
    if (!draft.creditCode) {
      count += 1;
    }
    if (!draft.unitType) {
      count += 1;
    }
    if (!draft.regAddress) {
      count += 1;
    }
    if (!draft.contacts.length) {
      count += 1;
    }
    draft.contacts.forEach(function (contact) {
      if (!contact.name) {
        count += 1;
      }
      if (!contact.phone) {
        count += 1;
      }
    });
    return count;
  }

  function updateFieldErrors() {
    ['name', 'creditCode', 'unitType', 'regAddress'].forEach(function (field) {
      var wrapper = document.getElementById(
        field === 'name'
          ? 'field-name'
          : field === 'creditCode'
            ? 'field-credit'
            : field === 'unitType'
              ? 'field-type'
              : 'field-reg-address',
      );
      var errorEl = document.querySelector(
        '[data-error-for="' + field + '"]',
      );
      var show = Boolean(touched[field] && errors.base[field]);
      errorEl.textContent = show ? errors.base[field] : '';
      wrapper.classList.toggle('has-error', show);
    });
  }

  function applyContactErrors() {
    Array.prototype.forEach.call(
      contactTbody.querySelectorAll('tr[data-contact-index]'),
      function (row) {
        var index = Number(row.getAttribute('data-contact-index'));
        var contactErrors = errors.contacts[index] || {};
        ['name', 'phone', 'email'].forEach(function (field) {
          var errorEl = row.querySelector(
            '[data-contact-error="' + field + '"]',
          );
          if (!errorEl) {
            return;
          }
          var key = 'contact-' + index + '-' + field;
          errorEl.textContent = touched[key] ? contactErrors[field] || '' : '';
        });
      },
    );
    document.getElementById('contact-global-error').textContent =
      errors.contactGlobal || '';
  }

  function markDirty() {
    dirty = true;
  }

  function bindBaseField(input, field) {
    input.addEventListener('input', function () {
      if (field === 'creditCode') {
        this.value = this.value.toUpperCase().replace(/\s/g, '');
      }
      touched[field] = true;
      markDirty();
      validate();
    });
    input.addEventListener('blur', function () {
      touched[field] = true;
      validate();
    });
  }

  bindBaseField(nameInput, 'name');
  bindBaseField(creditInput, 'creditCode');
  bindBaseField(regAddressInput, 'regAddress');
  bindBaseField(officeAddressInput, 'officeAddress');
  bindBaseField(remarkInput, 'remark');

  typeGroup.addEventListener('click', function (event) {
    var button = event.target.closest('[data-value]');
    if (!button) {
      return;
    }
    draft.unitType = button.getAttribute('data-value');
    touched.unitType = true;
    markDirty();
    Array.prototype.forEach.call(typeGroup.querySelectorAll('.segment'), function (item) {
      item.classList.toggle('is-active', item === button);
    });
    validate();
  });

  document.getElementById('btn-add-contact').addEventListener('click', function () {
    syncDraftFromDom();
    draft.contacts.push(blankContact(draft.contacts.length === 0));
    markDirty();
    renderContacts();
    validate();
  });

  contactTbody.addEventListener('input', function (event) {
    var input = event.target.closest('[data-contact-field]');
    if (!input) {
      return;
    }
    var row = input.closest('[data-contact-index]');
    var index = Number(row.getAttribute('data-contact-index'));
    var field = input.getAttribute('data-contact-field');
    draft.contacts[index][field] = input.value.trim();
    touched['contact-' + index + '-' + field] = true;
    markDirty();
    validate();
  });

  contactTbody.addEventListener('blur', function (event) {
    var input = event.target.closest('[data-contact-field]');
    if (!input) {
      return;
    }
    var row = input.closest('[data-contact-index]');
    var index = Number(row.getAttribute('data-contact-index'));
    var field = input.getAttribute('data-contact-field');
    touched['contact-' + index + '-' + field] = true;
    validate();
  }, true);

  contactTbody.addEventListener('change', function (event) {
    if (event.target.name !== 'primary-contact') {
      return;
    }
    var index = Number(event.target.value);
    draft.contacts.forEach(function (contact, contactIndex) {
      contact.primary = contactIndex === index;
    });
    markDirty();
    renderContacts();
    validate();
  });

  contactTbody.addEventListener('click', function (event) {
    var removeButton = event.target.closest('[data-remove-contact]');
    if (removeButton) {
      if (removeButton.disabled) {
        return;
      }
      syncDraftFromDom();
      var removeIndex = Number(removeButton.getAttribute('data-remove-contact'));
      var removed = draft.contacts[removeIndex];
      draft.contacts.splice(removeIndex, 1);
      if (removed && removed.primary && draft.contacts.length) {
        draft.contacts[0].primary = true;
      }
      markDirty();
      renderContacts();
      validate();
      return;
    }
    var primaryButton = event.target.closest('[data-set-primary]');
    if (primaryButton) {
      syncDraftFromDom();
      var primaryIndex = Number(primaryButton.getAttribute('data-set-primary'));
      draft.contacts.forEach(function (contact, index) {
        contact.primary = index === primaryIndex;
      });
      markDirty();
      renderContacts();
      validate();
    }
  });

  document
    .getElementById('btn-upload-unit-file')
    .addEventListener('click', function () {
      fileInput.click();
    });

  fileInput.addEventListener('change', function () {
    var files = Array.prototype.slice.call(this.files || []);
    if (!files.length) {
      return;
    }
    files.forEach(function (file) {
      draft.attachments.push({
        id: CustomerStore.uid('file'),
        name: file.name,
        size: CustomerStore.fileSize(file.size),
        uploader: '管理员',
        uploadedAt: CustomerStore.now(),
      });
    });
    fileInput.value = '';
    markDirty();
    renderAttachments();
    validate();
    ProtoUI.toast('附件已加入原型列表');
  });

  fileTbody.addEventListener('click', function (event) {
    var previewButton = event.target.closest('[data-unit-file-preview]');
    if (previewButton) {
      var previewFile =
        draft.attachments[
          Number(previewButton.getAttribute('data-unit-file-preview'))
        ];
      if (previewFile) {
        CustomerStore.showFileInfo(previewFile, draft.name || '委托单位附件');
      }
      return;
    }
    var downloadButton = event.target.closest('[data-unit-file-download]');
    if (downloadButton) {
      var downloadFile =
        draft.attachments[
          Number(downloadButton.getAttribute('data-unit-file-download'))
        ];
      if (downloadFile) {
        CustomerStore.downloadFile(downloadFile);
      }
      return;
    }
    var deleteButton = event.target.closest('[data-unit-file-delete]');
    if (deleteButton) {
      var deleteIndex = Number(
        deleteButton.getAttribute('data-unit-file-delete'),
      );
      draft.attachments.splice(deleteIndex, 1);
      markDirty();
      renderAttachments();
      validate();
      ProtoUI.toast('附件已移除');
    }
  });

  function buildChangeRows() {
    var rows = [];
    var fieldLabels = {
      name: '委托单位名称',
      creditCode: '统一社会信用代码',
      unitType: '单位类型',
      regAddress: '注册地址',
      officeAddress: '办公地址',
      remark: '备注',
    };
    Object.keys(fieldLabels).forEach(function (field) {
      var before = existing[field] || '';
      var after = draft[field] || '';
      if (before !== after) {
        rows.push({
          object: '单位基本信息',
          field: fieldLabels[field],
          before: before || '--',
          after: after || '--',
        });
      }
    });
    var oldContacts = existing.contacts || [];
    var oldMap = {};
    oldContacts.forEach(function (contact) {
      oldMap[contact.id] = contact;
    });
    var newIds = {};
    draft.contacts.forEach(function (contact) {
      newIds[contact.id] = true;
      var old = oldMap[contact.id];
      if (!old) {
        rows.push({
          object: '业务联系人',
          field: '新增联系人',
          before: '--',
          after: (contact.name || '--') + ' / ' + (contact.phone || '--'),
        });
        return;
      }
      var before = [old.name, old.phone, old.email, old.title]
        .filter(Boolean)
        .join(' / ');
      var after = [
        contact.name,
        contact.phone,
        contact.email,
        contact.title,
      ]
        .filter(Boolean)
        .join(' / ');
      if (
        before !== after ||
        Boolean(old.primary) !== Boolean(contact.primary)
      ) {
        rows.push({
          object: '业务联系人',
          field: '联系人信息',
          before: before || '--',
          after: after || '--',
        });
      }
    });
    oldContacts.forEach(function (contact) {
      if (!newIds[contact.id]) {
        rows.push({
          object: '业务联系人',
          field: '删除联系人',
          before: (contact.name || '--') + ' / ' + (contact.phone || '--'),
          after: '--',
        });
      }
    });
    return rows;
  }

  saveButton.addEventListener('click', function () {
    if (!validate()) {
      return;
    }
    var now = CustomerStore.now();
    draft.contacts.forEach(function (contact, index) {
      contact.primary = index === 0 ? contact.primary : contact.primary;
    });
    if (
      !draft.contacts.some(function (contact) {
        return contact.primary;
      })
    ) {
      draft.contacts[0].primary = true;
    }
    var primaryCount = draft.contacts.filter(function (contact) {
      return contact.primary;
    }).length;
    if (primaryCount > 1) {
      var found = false;
      draft.contacts.forEach(function (contact) {
        if (contact.primary && !found) {
          found = true;
        } else if (contact.primary) {
          contact.primary = false;
        }
      });
    }

    if (isEdit) {
      var changeRows = buildChangeRows();
      existing.name = draft.name;
      existing.creditCode = draft.creditCode;
      existing.unitType = draft.unitType;
      existing.regAddress = draft.regAddress;
      existing.officeAddress = draft.officeAddress;
      existing.remark = draft.remark;
      existing.contacts = copy(draft.contacts);
      existing.attachments = copy(draft.attachments);
      CustomerStore.addChange('customer', existing.id, changeRows, '管理员');
    } else {
      var newUnit = {
        id: CustomerStore.uid('cu'),
        name: draft.name,
        creditCode: draft.creditCode,
        unitType: draft.unitType,
        regAddress: draft.regAddress,
        officeAddress: draft.officeAddress,
        remark: draft.remark,
        status: 'normal',
        registeredBy: '管理员',
        registeredAt: now,
        delegationCount: 0,
        contacts: copy(draft.contacts),
        attachments: copy(draft.attachments),
      };
      CustomerStore.state.customers.push(newUnit);
    }
    try {
      localStorage.setItem(
        MEMORY_KEY,
        JSON.stringify({
          unitType: draft.unitType,
          regAddress: draft.regAddress,
          officeAddress: draft.officeAddress,
          remark: draft.remark,
          contacts: draft.contacts.map(function (contact) {
            return {
              name: contact.name,
              phone: contact.phone,
              email: contact.email,
              primary: contact.primary,
            };
          }),
          savedAt: now,
        }),
      );
    } catch (error) {
      /* Input memory is optional when storage is unavailable. */
    }
    CustomerStore.persist();
    dirty = false;
    window.location.href = 'customer-units.html';
  });

  function leavePage() {
    if (!dirty) {
      window.location.href = 'customer-units.html';
      return;
    }
    ProtoUI.confirm({
      title: '放弃未保存内容',
      message: '当前表单有未保存内容，离开后将丢失。是否继续？',
      confirmText: '放弃并返回',
      danger: true,
      onConfirm: function () {
        dirty = false;
        window.location.href = 'customer-units.html';
      },
    });
  }

  document.getElementById('btn-back').addEventListener('click', function (event) {
    event.preventDefault();
    leavePage();
  });
  document.getElementById('btn-cancel').addEventListener('click', leavePage);

  function renderChangeRecords() {
    visibleChangeExportRows = [];
    document.getElementById('change-unit-name').textContent =
      (isEdit ? existing.name : draft.name) || '委托单位';
    var groups = isEdit
      ? CustomerStore.changesFor('customer', existing.id)
      : [];
    var body = document.getElementById('unit-change-body');
    if (!groups.length) {
      body.innerHTML =
        '<div class="drawer-empty"><strong>暂无变更记录</strong><span>保存修改后将自动生成字段级变更记录</span></div>';
      return;
    }
    groups = groups.slice().sort(function (a, b) {
      var result = a.time.localeCompare(b.time);
      return changeDirection === 'asc' ? result : -result;
    });
    var filterButtons = ['全部', '单位基本信息', '业务联系人'];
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
              '" data-change-object="' +
              objectName +
              '">' +
              objectName +
              '</button>'
            );
          })
          .join('') +
        '</div><button type="button" class="text-action" data-change-sort>时间' +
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
            '" data-change-object="' +
            objectName +
            '">' +
            objectName +
            '</button>'
          );
        })
        .join('') +
      '</div><button type="button" class="text-action" data-change-sort>时间' +
      (changeDirection === 'desc' ? '倒序 ↓' : '正序 ↑') +
      '</button></div>' +
      '<div class="record-count-line" style="margin-bottom: 12px">共 <strong>' +
      visibleGroups.length +
      '</strong> 组变更记录</div><div class="change-list">' +
      visibleGroups
        .map(function (entry) {
          var group = entry.group;
          return (
            '<section class="change-group">' +
            '<div class="change-group-head"><span><strong>' +
            esc(group.time) +
            '</strong>　操作人：' +
            esc(group.operator) +
            '</span><span>' +
            entry.rows.length +
            ' 项字段变更</span></div>' +
            '<table class="change-table"><thead><tr><th>变更对象</th><th>变更字段</th><th>变更前</th><th>变更后</th></tr></thead><tbody>' +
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
    renderChangeRecords();
    ProtoUI.openDrawer('drawer-unit-changes');
  });

  document
    .querySelector('[data-export-unit-changes]')
    .addEventListener('click', function () {
      if (!visibleChangeExportRows.length) {
        ProtoUI.toast('当前筛选下暂无变更记录，无可导出数据');
        return;
      }
      var unitName = ((isEdit ? existing.name : draft.name) || '委托单位')
        .replace(/[\\/:*?"<>|]/g, '_');
      CustomerStore.exportCsv(
        '变更记录_' +
          unitName +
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
    .getElementById('unit-change-body')
    .addEventListener('click', function (event) {
      var objectButton = event.target.closest('[data-change-object]');
      if (objectButton) {
        changeObject = objectButton.getAttribute('data-change-object');
        renderChangeRecords();
        return;
      }
      if (event.target.closest('[data-change-sort]')) {
        changeDirection = changeDirection === 'desc' ? 'asc' : 'desc';
        renderChangeRecords();
      }
    });

  document
    .getElementById('form-memory-hint')
    .addEventListener('click', function (event) {
      if (event.target.closest('[data-dismiss-memory]')) {
        this.innerHTML = '';
        return;
      }
      if (event.target.closest('[data-use-memory-contact]')) {
        var remembered =
          memory &&
          memory.contacts &&
          (memory.contacts.filter(function (contact) {
            return contact.primary;
          })[0] ||
            memory.contacts[0]);
        if (!remembered) {
          return;
        }
        if (!draft.contacts.length) {
          draft.contacts.push(blankContact(true));
        }
        draft.contacts[0].name = remembered.name || '';
        draft.contacts[0].phone = remembered.phone || '';
        draft.contacts[0].email = remembered.email || '';
        draft.contacts[0].primary = true;
        draft.contacts.forEach(function (contact, index) {
          if (index > 0) {
            contact.primary = false;
          }
        });
        markDirty();
        renderContacts();
        validate();
        ProtoUI.toast('已带入上次主联系人，请核对');
      }
    });

  fillBaseValues();
  renderContacts();
  renderAttachments();
  validate();
  showMemoryHint();
})();
