(function () {
  'use strict';

  var esc = ProtoUI.escape;

  function deptParts(dept) {
    var parts = dept.split(' / ');
    return {
      top: parts[0],
      bottom: parts.length > 1 ? parts[1] : parts[0],
    };
  }

  function sealImage(dept, variant) {
    var parts = deptParts(dept);
    return ProtoUI.sealSvg(parts.top, parts.bottom, variant);
  }

  var nextId = 9;
  var seals = [
    { id: 1, dept: '工程管理部 / 工建室', remark: '工建室日常用章', operator: '李四', updated: '2026-12-04 11:30', variant: 0, action: '移动所属单位' },
    { id: 2, dept: '工程管理部 / 技术部', remark: '技术部日常用章', operator: '张三', updated: '2026-12-04 09:02', variant: 2, action: '修改' },
    { id: 3, dept: '工程管理部 / 民建室', remark: '民建室项目章', operator: '张三', updated: '2026-12-03 14:22', variant: 0, action: '修改' },
    { id: 4, dept: '工程管理部 / 工建室', remark: '工建室合同专用', operator: '张三', updated: '2026-12-03 09:15', variant: 1, action: '修改' },
    { id: 5, dept: '工程管理部 / 工建室', remark: '', operator: '李四', updated: '2026-12-02 16:40', variant: 2, action: '新增' },
    { id: 6, dept: '工程管理部 / 民建室', remark: '', operator: '李四', updated: '2026-12-01 10:05', variant: 1, action: '新增' },
    { id: 7, dept: '工程管理部 / 技术部', remark: '技术部出图章', operator: '李四', updated: '2026-11-30 15:48', variant: 0, action: '修改' },
    { id: 8, dept: '工程管理部', remark: '部门公章', operator: '张三', updated: '2026-11-29 11:12', variant: 1, action: '新增' },
  ];

  seals.forEach(function (seal) {
    seal.image = sealImage(seal.dept, seal.variant);
  });

  var filteredSeals = seals.slice();
  var page = 1;
  var pageSize = 20;
  var editingSeal = null;
  var movingSeal = null;
  var currentImage = null;

  var tbody = document.getElementById('seal-tbody');
  var totalEl = document.getElementById('seal-total');
  var pagerEl = document.getElementById('seal-pager');
  var detailBody = document.getElementById('seal-detail-body');
  var sealDeptSelect = document.getElementById('seal-dept');
  var sealDeptReadonly = document.getElementById('seal-dept-readonly');
  var uploadBox = document.getElementById('seal-upload-box');
  var uploadPreview = document.getElementById('seal-upload-preview');
  var previewImg = document.getElementById('seal-preview-img');
  var fileInput = document.getElementById('seal-file');
  var remarkInput = document.getElementById('seal-remark');
  var remarkCount = document.getElementById('seal-remark-count');

  function findSeal(id) {
    for (var i = 0; i < seals.length; i += 1) {
      if (String(seals[i].id) === String(id)) {
        return seals[i];
      }
    }
    return null;
  }

  /* ---------- 列表 ---------- */

  function renderPager(totalPages) {
    var html =
      '<button type="button" data-page="prev"' + (page <= 1 ? ' disabled' : '') + '>‹</button>';
    for (var i = 1; i <= totalPages; i += 1) {
      html +=
        '<button type="button" data-page="' + i + '"' +
        (i === page ? ' class="is-current"' : '') +
        '>' + i + '</button>';
    }
    html +=
      '<button type="button" data-page="next"' +
      (page >= totalPages ? ' disabled' : '') +
      '>›</button>';
    pagerEl.innerHTML = html;
  }

  function renderSeals() {
    var totalPages = Math.max(1, Math.ceil(filteredSeals.length / pageSize));
    if (page > totalPages) {
      page = totalPages;
    }

    var start = (page - 1) * pageSize;
    var rows = filteredSeals.slice(start, start + pageSize);

    if (!rows.length) {
      tbody.innerHTML =
        '<tr><td colspan="7" class="empty-cell">暂无签章</td></tr>';
    } else {
      tbody.innerHTML = rows
        .map(function (seal, index) {
          var remark = seal.remark
            ? '<span class="remark-cell">' + esc(seal.remark) + '</span>'
            : '<span>--</span>';
          return (
            '<tr>' +
            '<td class="col-index">' + (start + index + 1) + '</td>' +
            '<td>' + esc(seal.dept) + '</td>' +
            '<td><img class="seal-thumb" src="' + seal.image + '" alt="' + esc(seal.dept) + ' 的签章" /></td>' +
            '<td>' + remark + '</td>' +
            '<td>' + esc(seal.operator) + '</td>' +
            '<td>' + esc(seal.updated) + '</td>' +
            '<td class="col-actions"><div class="row-actions">' +
            '<button type="button" class="link-btn" data-action="detail" data-id="' + seal.id + '">详情</button>' +
            '<button type="button" class="link-btn" data-action="edit" data-id="' + seal.id + '">编辑</button>' +
            '<button type="button" class="link-btn" data-action="move" data-id="' + seal.id + '">移动</button>' +
            '<button type="button" class="link-btn link-danger" data-action="delete" data-id="' + seal.id + '">删除</button>' +
            '</div></td>' +
            '</tr>'
          );
        })
        .join('');
    }

    totalEl.textContent = filteredSeals.length;
    renderPager(totalPages);
  }

  tbody.addEventListener('click', function (event) {
    var thumb = event.target.closest('img.seal-thumb');
    if (thumb) {
      ProtoUI.preview(thumb.src, thumb.alt);
      return;
    }

    var button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }
    var seal = findSeal(button.getAttribute('data-id'));
    if (!seal) {
      return;
    }

    var action = button.getAttribute('data-action');
    if (action === 'detail') {
      openSealDetail(seal);
    } else if (action === 'edit') {
      openSealModal(seal);
    } else if (action === 'move') {
      openMoveModal(seal);
    } else if (action === 'delete') {
      ProtoUI.confirm({
        title: '删除签章',
        message: '确认删除该签章？删除后不可恢复，历史已盖章文件仍保留原章图和位置。',
        confirmText: '删除',
        danger: true,
        onConfirm: function () {
          seals = seals.filter(function (item) {
            return item.id !== seal.id;
          });
          filteredSeals = filteredSeals.filter(function (item) {
            return item.id !== seal.id;
          });
          renderSeals();
          ProtoUI.toast('删除成功');
        },
      });
    }
  });

  /* ---------- 筛选与分页 ---------- */

  document.getElementById('btn-seal-search').addEventListener('click', function () {
    var dept = document.getElementById('seal-dept-filter').value;
    var remark = document.getElementById('seal-remark-filter').value.trim();

    filteredSeals = seals.filter(function (seal) {
      return (
        (!dept || seal.dept.indexOf(dept) !== -1) &&
        (!remark || seal.remark.indexOf(remark) !== -1)
      );
    });
    page = 1;
    renderSeals();
  });

  document.getElementById('btn-seal-reset').addEventListener('click', function () {
    document.getElementById('seal-dept-filter').value = '';
    document.getElementById('seal-remark-filter').value = '';
    filteredSeals = seals.slice();
    page = 1;
    renderSeals();
  });

  document.getElementById('seal-page-size').addEventListener('change', function () {
    pageSize = Number(this.value);
    page = 1;
    renderSeals();
  });

  pagerEl.addEventListener('click', function (event) {
    var button = event.target.closest('[data-page]');
    if (!button || button.disabled) {
      return;
    }
    var value = button.getAttribute('data-page');
    if (value === 'prev') {
      page -= 1;
    } else if (value === 'next') {
      page += 1;
    } else {
      page = Number(value);
    }
    renderSeals();
  });

  /* ---------- 详情 ---------- */

  function openSealDetail(seal) {
    var records =
      '<tr>' +
      '<td>' + esc(seal.updated) + '</td>' +
      '<td>' + esc(seal.operator) + '</td>' +
      '<td>' + esc(seal.action || '修改') + '</td>' +
      '<td class="result-success">成功</td>' +
      '<td>--</td>' +
      '</tr>' +
      '<tr>' +
      '<td>2026-11-20 09:20</td>' +
      '<td>张三</td>' +
      '<td>新增</td>' +
      '<td class="result-success">成功</td>' +
      '<td>--</td>' +
      '</tr>';

    detailBody.innerHTML =
      '<div class="detail-info">' +
      '<div class="detail-row full"><span class="detail-key">所属部门</span><span class="detail-val">' + esc(seal.dept) + '</span></div>' +
      '<div class="detail-row"><span class="detail-key">最后操作人</span><span class="detail-val">' + esc(seal.operator) + '</span></div>' +
      '<div class="detail-row"><span class="detail-key">最后更新时间</span><span class="detail-val">' + esc(seal.updated) + '</span></div>' +
      '<div class="detail-row full"><span class="detail-key">备注</span><span class="detail-val">' + (seal.remark ? esc(seal.remark) : '--') + '</span></div>' +
      '</div>' +
      '<div class="detail-block">' +
      '<div class="detail-block-title"><span>签章图片</span>' +
      '<button type="button" class="link-btn" data-preview-detail>查看原图</button></div>' +
      '<div class="detail-img"><img class="js-detail-img" src="' + seal.image + '" alt="签章图片" /></div>' +
      '</div>' +
      '<div class="detail-block">' +
      '<div class="detail-block-title"><span>操作记录</span></div>' +
      '<table class="mini-table">' +
      '<thead><tr><th>操作时间</th><th>操作人</th><th>操作类型</th><th>结果</th><th>失败原因</th></tr></thead>' +
      '<tbody>' + records + '</tbody></table>' +
      '</div>';

    ProtoUI.openDrawer('drawer-seal-detail');
  }

  detailBody.addEventListener('click', function (event) {
    if (event.target.closest('[data-preview-detail]')) {
      var img = detailBody.querySelector('.js-detail-img');
      if (img) {
        ProtoUI.preview(img.src, img.alt);
      }
    }
  });

  /* ---------- 新增 / 编辑 ---------- */

  function updateRemarkCount() {
    document.getElementById('seal-remark-count').textContent =
      remarkInput.value.length;
  }

  function setPreview(src) {
    currentImage = src || null;
    if (currentImage) {
      previewImg.src = currentImage;
      uploadPreview.hidden = false;
      uploadBox.hidden = true;
    } else {
      previewImg.removeAttribute('src');
      uploadPreview.hidden = true;
      uploadBox.hidden = false;
    }
  }

  function openSealModal(seal) {
    editingSeal = seal || null;
    document.getElementById('seal-modal-title').textContent = seal
      ? '编辑签章'
      : '新增签章';

    if (seal) {
      sealDeptSelect.hidden = true;
      sealDeptSelect.disabled = true;
      sealDeptReadonly.hidden = false;
      sealDeptReadonly.textContent = seal.dept;
      remarkInput.value = seal.remark || '';
      setPreview(seal.image);
    } else {
      sealDeptSelect.hidden = false;
      sealDeptSelect.disabled = false;
      sealDeptSelect.value = '';
      sealDeptReadonly.hidden = true;
      sealDeptReadonly.textContent = '';
      remarkInput.value = '';
      setPreview(null);
    }

    fileInput.value = '';
    updateRemarkCount();
    ProtoUI.openModal('modal-seal');
  }

  document.getElementById('btn-add-seal').addEventListener('click', function () {
    openSealModal(null);
  });

  uploadBox.addEventListener('click', function () {
    fileInput.click();
  });

  fileInput.addEventListener('change', function () {
    var file = this.files && this.files[0];
    if (!file) {
      return;
    }
    setPreview(URL.createObjectURL(file));
  });

  document.getElementById('seal-remove-img').addEventListener('click', function () {
    fileInput.value = '';
    setPreview(null);
  });

  remarkInput.addEventListener('input', updateRemarkCount);

  document.getElementById('seal-save').addEventListener('click', function () {
    if (!editingSeal) {
      var dept = sealDeptSelect.value;
      if (!dept) {
        ProtoUI.toast('请选择所属部门');
        return;
      }
      if (!currentImage) {
        ProtoUI.toast('请上传签章图片');
        return;
      }

      var newSeal = {
        id: nextId,
        dept: dept,
        remark: remarkInput.value.trim(),
        operator: '张三',
        updated: '2026-12-04 12:00',
        variant: nextId % 3,
        image: currentImage,
        action: '新增',
      };
      nextId += 1;
      seals.unshift(newSeal);
      filteredSeals = seals.slice();
      page = 1;
      renderSeals();
      ProtoUI.closeModal('modal-seal');
      ProtoUI.toast('新增成功');
      return;
    }

    editingSeal.remark = remarkInput.value.trim();
    editingSeal.image = currentImage || editingSeal.image;
    editingSeal.operator = '张三';
    editingSeal.updated = '2026-12-04 12:05';
    editingSeal.action = '修改';
    renderSeals();
    ProtoUI.closeModal('modal-seal');
    ProtoUI.toast('保存成功');
  });

  /* ---------- 移动 ---------- */

  function openMoveModal(seal) {
    movingSeal = seal;
    document.getElementById('move-current').textContent = seal.dept;
    var target = document.getElementById('move-target');
    target.value = '';
    ProtoUI.openModal('modal-move');
  }

  document.getElementById('move-confirm').addEventListener('click', function () {
    if (!movingSeal) {
      return;
    }
    var target = document.getElementById('move-target').value;
    if (!target) {
      ProtoUI.toast('请选择目标所属部门');
      return;
    }
    if (target === movingSeal.dept) {
      ProtoUI.toast('目标部门不能与当前所属部门相同');
      return;
    }

    movingSeal.dept = target;
    movingSeal.operator = '张三';
    movingSeal.updated = '2026-12-04 12:10';
    movingSeal.action = '移动所属单位';
    renderSeals();
    ProtoUI.closeModal('modal-move');
    ProtoUI.toast('移动成功');
  });

  renderSeals();
})();
