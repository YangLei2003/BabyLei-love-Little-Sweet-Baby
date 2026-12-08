(function () {
  'use strict';

  var esc = window.ProtoUI ? ProtoUI.escape : function (value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[ch];
    });
  };

  var STATUS_CLASS = {
    draft: 'is-neutral',
    returned: 'is-danger',
    pending: 'is-primary',
    received: 'is-success',
  };

  var pointModal = null;
  var pointDraft = {
    point: null,
    area: '',
    workshop: '',
    line: '',
    sampleType: '固体',
    priority: '常规',
    onSaved: null,
  };

  function statusMeta(key) {
    return SamplingStore.STATUS[key] || SamplingStore.STATUS.draft;
  }

  function statusBadge(key) {
    var meta = statusMeta(key);
    return (
      '<span class="status-tag sampling-status ' +
      (STATUS_CLASS[key] || 'is-neutral') +
      '"><i></i>' +
      esc(meta.label) +
      '</span>'
    );
  }

  function modeTag(record) {
    if (record.mode === 'template') {
      return '<span class="mode-tag is-template">模板</span>';
    }
    return '<span class="mode-tag">临时</span>';
  }

  function itemNames(items) {
    if (!items || !items.length) {
      return '--';
    }
    return items
      .map(function (item) {
        return item.name;
      })
      .join('、');
  }

  function itemFullNames(items) {
    if (!items || !items.length) {
      return '--';
    }
    return items
      .map(function (item) {
        return item.name + '（' + item.method + '）';
      })
      .join('、');
  }

  function statusText(record) {
    return statusMeta(record.status).label;
  }

  function tabOf(record) {
    return statusMeta(record.status).tab;
  }

  function recordMatchesTab(record, tab) {
    return tabOf(record) === tab;
  }

  function chipHtml(items, active, dataName, className) {
    return (items || [])
      .map(function (item) {
        var value = typeof item === 'string' ? item : item.value;
        var label = typeof item === 'string' ? item : item.label;
        var disabled = typeof item === 'object' && item.disabled;
        return (
          '<button type="button" class="sampling-chip ' +
          (className || '') +
          (String(active) === String(value) ? ' is-active' : '') +
          (disabled ? ' is-disabled' : '') +
          '" data-' +
          (dataName || 'value') +
          '="' +
          esc(value) +
          '"' +
          (disabled ? ' disabled' : '') +
          '>' +
          esc(label) +
          '</button>'
        );
      })
      .join('');
  }

  function renderChips(el, items, active, dataName, className) {
    if (!el) {
      return;
    }
    el.innerHTML = chipHtml(items, active, dataName, className);
  }

  function stringOptions(values) {
    return values.map(function (value) {
      return { value: value, label: value };
    });
  }

  function nowInput() {
    return SamplingStore.minuteInput(new Date());
  }

  function displayDateTime(value) {
    return value ? String(value).replace('T', ' ') : '--';
  }

  function toast(text) {
    if (window.ProtoUI) {
      ProtoUI.toast(text);
    }
  }

  function openDrawer(id) {
    if (window.ProtoUI) {
      ProtoUI.openDrawer(id);
    }
  }

  function closeDrawer(id) {
    if (window.ProtoUI) {
      ProtoUI.closeDrawer(id);
    }
  }

  function preview(src, alt) {
    if (window.ProtoUI) {
      ProtoUI.preview(src, alt);
    }
  }

  function confirmAction(message, onConfirm, options) {
    if (window.ProtoUI) {
      ProtoUI.confirm(
        Object.assign(
          {
            title: '请确认',
            message: message,
            confirmText: '确定',
            onConfirm: onConfirm,
          },
          options || {},
        ),
      );
      return;
    }
    if (window.confirm(message)) {
      onConfirm();
    }
  }

  function copyToFilter(text, targetId) {
    var target = document.getElementById(targetId);
    if (!target) {
      return;
    }
    target.value = text;
    target.focus();
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.dispatchEvent(new Event('change', { bubbles: true }));
    toast('已复制到筛选条件');
  }

  function bindCopy(root) {
    if (!root) {
      return;
    }
    root.addEventListener('dblclick', function (event) {
      var cell = event.target.closest('[data-copy-filter]');
      if (!cell) {
        return;
      }
      copyToFilter(
        cell.getAttribute('data-copy-filter'),
        cell.getAttribute('data-copy-target'),
      );
    });
  }

  function flashFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var message = params.get('flash');
    if (!message) {
      return;
    }
    window.setTimeout(function () {
      toast(message);
    }, 260);
    params.delete('flash');
    var query = params.toString();
    try {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + (query ? '?' + query : ''),
      );
    } catch (error) {
      /* noop */
    }
  }

  function syncMenuBadge() {
    var badge = document.querySelector('[data-badge-key="sampling-pending"]');
    if (!badge) {
      return;
    }
    var count = SamplingStore.pendingCount();
    badge.textContent = String(count);
    badge.hidden = !count;
  }

  function emptyRow(colspan, text, actionHtml) {
    return (
      '<tr><td colspan="' +
      colspan +
      '" class="sampling-empty-cell"><div class="sampling-empty"><strong>' +
      esc(text || '暂无数据') +
      '</strong>' +
      (actionHtml || '') +
      '</div></td></tr>'
    );
  }

  function fieldError(message) {
    return '<div class="field-error sampling-field-error">' + esc(message) + '</div>';
  }

  function readFileAsDataUrl(file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      callback(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function photoPlaceholder() {
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">' +
      '<defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1">' +
      '<stop offset="0" stop-color="#e6f4ff"/><stop offset="1" stop-color="#f5f7fa"/>' +
      '</linearGradient></defs>' +
      '<rect width="320" height="180" fill="url(#g)"/>' +
      '<path d="M102 68h116l-12 66H114z" fill="#fff" stroke="#69b1ff" stroke-width="3"/>' +
      '<path d="M124 68V47h72v21" fill="none" stroke="#69b1ff" stroke-width="3"/>' +
      '<path d="M133 96h54M129 112h62" stroke="#91caff" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="252" cy="44" r="17" fill="#bae0ff"/>' +
      '<text x="160" y="157" text-anchor="middle" font-family="Microsoft YaHei, sans-serif" font-size="12" fill="#597ef7">本次采样照片</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function pointDepartmentTree() {
    return SamplingStore.AREAS.map(function (area) {
      var workshops = [];
      var byName = {};
      SamplingStore.workshopsForArea(area).forEach(function (path) {
        var parts = String(path).split('/');
        var workshop = (parts[0] || '').trim();
        var team = parts.slice(1).join('/').trim();
        if (!byName[workshop]) {
          byName[workshop] = { name: workshop, teams: [] };
          workshops.push(byName[workshop]);
        }
        byName[workshop].teams.push({ name: team || workshop, path: path });
      });
      return { name: area, workshops: workshops };
    });
  }

  function pointTreeChevron() {
    return '<span class="point-tree-chevron" aria-hidden="true"></span>';
  }

  function pointTreeHtml(kind) {
    var tree = pointDepartmentTree();
    if (kind === 'workshop' && pointDraft.area) {
      tree = tree.filter(function (root) {
        return root.name === pointDraft.area;
      });
    }
    if (!tree.length) {
      return '<div class="point-tree-empty">请先选择采样区域</div>';
    }
    return tree
      .map(function (root, rootIndex) {
        var rootId = 'point-tree-' + kind + '-root-' + rootIndex;
        var rootExpanded =
          kind === 'workshop' || pointDraft.area === root.name;
        var rootLabel =
          kind === 'area'
            ? '<button type="button" class="point-tree-label' +
              (pointDraft.area === root.name ? ' is-selected' : '') +
              '" data-tree-area="' +
              esc(root.name) +
              '">' +
              esc(root.name) +
              '</button>'
            : '<span class="point-tree-label is-static">' +
              esc(root.name) +
              '</span>';
        var workshopsHtml = root.workshops
          .map(function (workshop, workshopIndex) {
            if (kind === 'area') {
              return (
                '<div class="point-tree-node is-nested">' +
                '<span class="point-tree-dot"></span>' +
                '<span class="point-tree-static">' +
                esc(workshop.name) +
                '</span></div>' +
                workshop.teams
                  .map(function (team) {
                    return (
                      '<div class="point-tree-node is-leaf">' +
                      '<span class="point-tree-dot"></span>' +
                      '<span class="point-tree-static">' +
                      esc(team.name) +
                      '</span></div>'
                    );
                  })
                  .join('')
              );
            }
            var workshopId =
              rootId + '-workshop-' + workshopIndex;
            return (
              '<div class="point-tree-node is-nested">' +
              '<button type="button" class="point-tree-toggle" data-tree-toggle="' +
              workshopId +
              '" aria-expanded="true" aria-label="收起' +
              esc(workshop.name) +
              '">' +
              pointTreeChevron() +
              '</button>' +
              '<span class="point-tree-static">' +
              esc(workshop.name) +
              '</span></div>' +
              '<div class="point-tree-children" id="' +
              workshopId +
              '">' +
              workshop.teams
                .map(function (team) {
                  return (
                    '<div class="point-tree-node is-leaf">' +
                    '<span class="point-tree-dot"></span>' +
                    '<button type="button" class="point-tree-label' +
                    (pointDraft.workshop === team.path ? ' is-selected' : '') +
                    '" data-tree-workshop="' +
                    esc(team.path) +
                    '">' +
                    esc(team.name) +
                    '</button></div>'
                  );
                })
                .join('') +
              '</div>'
            );
          })
          .join('');
        return (
          '<div class="point-tree-group">' +
          '<div class="point-tree-node is-root">' +
          '<button type="button" class="point-tree-toggle" data-tree-toggle="' +
          rootId +
          '" aria-expanded="' +
          rootExpanded +
          '" aria-label="' +
          (rootExpanded ? '收起' : '展开') +
          esc(root.name) +
          '">' +
          pointTreeChevron() +
          '</button>' +
          rootLabel +
          '</div>' +
          '<div class="point-tree-children" id="' +
          rootId +
          '"' +
          (rootExpanded ? '' : ' hidden') +
          '>' +
          workshopsHtml +
          '</div></div>'
        );
      })
      .join('');
  }

  function pointModalHtml() {
    return (
      '<div class="modal-overlay" id="sampling-point-modal">' +
      '<div class="modal modal-point" role="dialog" aria-modal="true" aria-labelledby="point-modal-title">' +
      '<div class="modal-head"><div><h3 id="point-modal-title">新增采样点</h3>' +
      '<p class="modal-subtitle">保存后立即启用，并自动授权给当前登记员。</p></div>' +
      '<button type="button" class="modal-close" data-close aria-label="关闭">×</button></div>' +
      '<div class="modal-body">' +
      '<div class="point-form-grid">' +
      '<div class="field point-tree-field"><div class="field-label">采样区域 <span class="field-required">*</span></div>' +
      '<button type="button" class="point-tree-trigger" id="point-area-trigger" data-point-tree-trigger="area" aria-haspopup="tree" aria-expanded="false">' +
      '<span class="point-tree-value is-placeholder" id="point-area-value">请选择采样区域</span>' +
      '<span class="point-tree-caret" aria-hidden="true"></span></button>' +
      '<div class="point-tree-popup" id="point-area-tree" role="tree" hidden></div></div>' +
      '<div class="field point-tree-field"><div class="field-label">车间/工段/班组 <span class="field-required">*</span></div>' +
      '<button type="button" class="point-tree-trigger" id="point-workshop-trigger" data-point-tree-trigger="workshop" aria-haspopup="tree" aria-expanded="false" disabled>' +
      '<span class="point-tree-value is-placeholder" id="point-workshop-value">请先选择采样区域</span>' +
      '<span class="point-tree-caret" aria-hidden="true"></span></button>' +
      '<div class="point-tree-popup" id="point-workshop-tree" role="tree" hidden></div></div>' +
      '<div class="field"><label class="field-label" for="point-line">生产线 <span class="field-required">*</span></label>' +
      '<input id="point-line" class="ui-input" type="text" maxlength="60" placeholder="请输入生产线" /></div>' +
      '<div class="field"><label class="field-label" for="point-code">采样点编号 <span class="field-required">*</span></label>' +
      '<input id="point-code" class="ui-input" type="text" maxlength="40" placeholder="租户内唯一" /></div>' +
      '<div class="field"><label class="field-label" for="point-name">采样点名称 <span class="field-required">*</span></label>' +
      '<input id="point-name" class="ui-input" type="text" maxlength="60" placeholder="如：1号皮带" /></div>' +
      '<div class="field"><label class="field-label" for="point-sample-name">默认样品名称 <span class="field-required">*</span></label>' +
      '<input id="point-sample-name" class="ui-input" type="text" maxlength="60" placeholder="如：铜精矿" /></div>' +
      '<div class="field"><div class="field-label">默认样品类型</div><div class="sampling-chip-grid" id="point-type-chips"></div></div>' +
      '<div class="field"><label class="field-label" for="point-method">采样方法</label>' +
      '<input id="point-method" class="ui-input" type="text" maxlength="60" placeholder="如：五点取样" /></div>' +
      '<div class="field"><label class="field-label" for="point-weight">重量及单位</label>' +
      '<input id="point-weight" class="ui-input" type="text" maxlength="30" placeholder="如：2 kg" /></div>' +
      '<div class="field"><div class="field-label">优先级</div><div class="sampling-chip-grid" id="point-priority-chips"></div></div>' +
      '<div class="field"><label class="field-label" for="point-storage">保存条件</label>' +
      '<input id="point-storage" class="ui-input" type="text" maxlength="60" placeholder="如：常温避光" /></div>' +
      '<div class="field full"><label class="field-label" for="point-remark">备注</label>' +
      '<textarea id="point-remark" class="ui-textarea" rows="2" maxlength="200" placeholder="选填"></textarea></div>' +
      '</div>' +
      '<div class="form-error" id="point-form-error" hidden></div>' +
      '</div>' +
      '<div class="modal-foot"><button type="button" class="btn btn-default" data-close>取消</button>' +
      '<button type="button" class="btn btn-primary" id="point-save">保存并授权</button></div>' +
      '</div></div>'
    );
  }

  function ensurePointModal() {
    if (pointModal) {
      return pointModal;
    }
    document.body.insertAdjacentHTML('beforeend', pointModalHtml());
    pointModal = document.getElementById('sampling-point-modal');
    pointModal.addEventListener('click', function (event) {
      var treeTrigger = event.target.closest('[data-point-tree-trigger]');
      if (treeTrigger) {
        togglePointTree(treeTrigger.getAttribute('data-point-tree-trigger'));
        return;
      }
      var treeToggle = event.target.closest('[data-tree-toggle]');
      if (treeToggle) {
        var treeTarget = document.getElementById(
          treeToggle.getAttribute('data-tree-toggle'),
        );
        if (treeTarget) {
          var willOpen = treeTarget.hidden;
          treeTarget.hidden = !willOpen;
          treeToggle.setAttribute('aria-expanded', String(willOpen));
        }
        return;
      }
      var areaNode = event.target.closest('[data-tree-area]');
      if (areaNode) {
        pointDraft.area = areaNode.getAttribute('data-tree-area');
        pointDraft.workshop = '';
        closePointTrees();
        renderPointChips();
        return;
      }
      var workshopNode = event.target.closest('[data-tree-workshop]');
      if (workshopNode) {
        pointDraft.workshop = workshopNode.getAttribute('data-tree-workshop');
        closePointTrees();
        renderPointChips();
        return;
      }
      var typeChip = event.target.closest('[data-point-type]');
      if (typeChip) {
        pointDraft.sampleType = typeChip.getAttribute('data-point-type');
        renderPointChips();
        return;
      }
      var priorityChip = event.target.closest('[data-point-priority]');
      if (priorityChip) {
        pointDraft.priority = priorityChip.getAttribute('data-point-priority');
        renderPointChips();
      }
    });
    document.getElementById('point-save').addEventListener('click', savePoint);
    document.getElementById('point-line').addEventListener('input', function () {
      pointDraft.line = this.value;
    });
    document.addEventListener('click', function (event) {
      if (
        !pointModal.classList.contains('is-open') ||
        event.target.closest('.point-tree-field')
      ) {
        return;
      }
      closePointTrees();
    });
    return pointModal;
  }

  function closePointTrees() {
    ['area', 'workshop'].forEach(function (kind) {
      var popup = document.getElementById('point-' + kind + '-tree');
      var trigger = document.getElementById('point-' + kind + '-trigger');
      if (popup) {
        popup.hidden = true;
      }
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  function togglePointTree(kind) {
    var popup = document.getElementById('point-' + kind + '-tree');
    var trigger = document.getElementById('point-' + kind + '-trigger');
    if (!popup || !trigger || trigger.disabled) {
      return;
    }
    var willOpen = popup.hidden;
    closePointTrees();
    if (!willOpen) {
      return;
    }
    popup.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
  }

  function renderPointTreeControls() {
    var areaValue = document.getElementById('point-area-value');
    var workshopValue = document.getElementById('point-workshop-value');
    var workshopTrigger = document.getElementById('point-workshop-trigger');
    areaValue.textContent = pointDraft.area || '请选择采样区域';
    areaValue.classList.toggle('is-placeholder', !pointDraft.area);
    workshopTrigger.disabled = !pointDraft.area;
    workshopValue.textContent = pointDraft.workshop
      ? pointDraft.workshop
      : pointDraft.area
        ? '请选择车间/工段/班组'
        : '请先选择采样区域';
    workshopValue.classList.toggle(
      'is-placeholder',
      !pointDraft.workshop,
    );
    document.getElementById('point-area-tree').innerHTML = pointTreeHtml('area');
    document.getElementById('point-workshop-tree').innerHTML = pointTreeHtml(
      'workshop',
    );
  }

  function renderPointChips() {
    if (!pointModal) {
      return;
    }
    renderPointTreeControls();
    renderChips(
      document.getElementById('point-type-chips'),
      stringOptions(['固体', '液体', '气体']),
      pointDraft.sampleType,
      'point-type',
      'is-square',
    );
    renderChips(
      document.getElementById('point-priority-chips'),
      stringOptions(['紧急', '常规']),
      pointDraft.priority,
      'point-priority',
      'is-square',
    );
  }

  function renderPointForm() {
    if (!pointModal) {
      return;
    }
    var point = pointDraft.point;
    document.getElementById('point-modal-title').textContent = point
      ? '编辑采样点'
      : '新增采样点';
    document.getElementById('point-save').textContent = point
      ? '保存'
      : '保存并授权';
    closePointTrees();
    renderPointChips();
    document.getElementById('point-line').value = point ? point.line || '' : '';
    document.getElementById('point-code').value = point ? point.code : '';
    document.getElementById('point-name').value = point ? point.name : '';
    document.getElementById('point-sample-name').value = point
      ? point.sampleName
      : '';
    document.getElementById('point-method').value = point ? point.method || '' : '';
    document.getElementById('point-weight').value = point ? point.weight || '' : '';
    document.getElementById('point-storage').value = point ? point.storage || '' : '';
    document.getElementById('point-remark').value = point ? point.remark || '' : '';
    document.getElementById('point-form-error').hidden = true;
  }

  function savePoint() {
    var area = pointDraft.area;
    var workshop = pointDraft.workshop;
    var line = document.getElementById('point-line').value.trim();
    var code = document.getElementById('point-code').value.trim();
    var name = document.getElementById('point-name').value.trim();
    var sampleName = document.getElementById('point-sample-name').value.trim();
    var errorEl = document.getElementById('point-form-error');
    if (!area || !workshop || !line || !code || !name || !sampleName) {
      errorEl.textContent = '请选择采样区域和车间/工段/班组，并填写生产线、编号、名称和默认样品名称';
      errorEl.hidden = false;
      return;
    }
    var payload = {
      id: pointDraft.point ? pointDraft.point.id : '',
      area: area,
      workshop: workshop,
      line: line,
      code: code,
      name: name,
      sampleName: sampleName,
      sampleType: pointDraft.sampleType,
      method: document.getElementById('point-method').value.trim(),
      weight: document.getElementById('point-weight').value.trim(),
      priority: pointDraft.priority,
      storage: document.getElementById('point-storage').value.trim(),
      remark: document.getElementById('point-remark').value.trim(),
    };
    var result = SamplingStore.addPoint(payload);
    if (!result.ok) {
      errorEl.textContent = result.error;
      errorEl.hidden = false;
      return;
    }
    var onSaved = pointDraft.onSaved;
    var savedPoint = result.point;
    ProtoUI.closeModal('sampling-point-modal');
    toast(pointDraft.point ? '采样点已更新' : '采样点已保存并授权给你');
    if (onSaved) {
      onSaved(savedPoint);
    }
    syncMenuBadge();
  }

  function openPointModal(options) {
    ensurePointModal();
    var opts = options || {};
    var point = opts.point || null;
    pointDraft = {
      point: point,
      area: point ? point.area : '',
      workshop: point ? point.workshop : '',
      line: point ? point.line : '',
      sampleType: point ? point.sampleType || '固体' : '固体',
      priority:
        point && (point.priority === '紧急' || point.priority === '高')
          ? '紧急'
          : '常规',
      onSaved: opts.onSaved || null,
    };
    renderPointForm();
    ProtoUI.openModal('sampling-point-modal');
    window.setTimeout(function () {
      document.getElementById('point-code').focus();
    }, 50);
  }

  function exportCsv(filename, headers, rows) {
    SamplingStore.exportCsv(filename, headers, rows);
    toast('已导出 ' + rows.length + ' 条记录');
  }

  function sortButton(label, key, current, direction) {
    var active = current === key;
    return (
      '<button type="button" class="sampling-sort' +
      (active ? ' is-active' : '') +
      '" data-sort="' +
      key +
      '">' +
      esc(label) +
      '<span class="sort-indicator">' +
      (active ? (direction === 'asc' ? '↑' : '↓') : '↕') +
      '</span></button>'
    );
  }

  function fieldLabel(text, required) {
    return (
      '<div class="field-label">' +
      esc(text) +
      (required ? ' <span class="field-required">*</span>' : '') +
      '</div>'
    );
  }

  window.SamplingCommon = {
    esc: esc,
    statusMeta: statusMeta,
    statusBadge: statusBadge,
    modeTag: modeTag,
    itemNames: itemNames,
    itemFullNames: itemFullNames,
    statusText: statusText,
    tabOf: tabOf,
    recordMatchesTab: recordMatchesTab,
    chipHtml: chipHtml,
    renderChips: renderChips,
    stringOptions: stringOptions,
    nowInput: nowInput,
    displayDateTime: displayDateTime,
    toast: toast,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    preview: preview,
    confirm: confirmAction,
    copyToFilter: copyToFilter,
    bindCopy: bindCopy,
    flashFromQuery: flashFromQuery,
    syncMenuBadge: syncMenuBadge,
    emptyRow: emptyRow,
    fieldError: fieldError,
    readFileAsDataUrl: readFileAsDataUrl,
    photoPlaceholder: photoPlaceholder,
    openPointModal: openPointModal,
    exportCsv: exportCsv,
    sortButton: sortButton,
    fieldLabel: fieldLabel,
  };
})();
