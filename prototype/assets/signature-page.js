(function () {
  'use strict';

  var esc = ProtoUI.escape;

  var MY = {
    name: '张三',
    account: 'zhangsan',
    dept: '工程管理部 / 工建室',
    source: 'SELF',
    updated: '2026-12-04 10:20',
    seed: 7,
  };

  var members = [
    { name: '王五', account: 'wangwu', dept: '工程管理部 / 工建室', source: 'SELF', seed: 2 },
    { name: '周婷', account: 'zhouting', dept: '工程管理部 / 工建室', source: 'SELF', seed: 3 },
    { name: '冯涛', account: 'fengtao', dept: '工程管理部 / 工建室', source: 'SELF', seed: 4 },
    { name: '黄蕾', account: 'huanglei', dept: '工程管理部 / 工建室', source: 'SELF', seed: 5 },
    { name: '李四', account: 'lisi', dept: '工程管理部 / 民建室', source: 'ADMIN_PROXY', seed: 8 },
    { name: '赵六', account: 'zhaoliu', dept: '工程管理部 / 民建室', source: 'SELF', seed: 9 },
    { name: '吴磊', account: 'wulei', dept: '工程管理部 / 民建室', source: 'SELF', seed: 10 },
    { name: '陈静', account: 'chenjing', dept: '工程管理部 / 民建室', source: 'SELF', seed: 11 },
    { name: '徐强', account: 'xuqiang', dept: '工程管理部 / 民建室', source: 'SELF', seed: 12 },
    { name: '孙明', account: 'sunming', dept: '工程管理部 / 技术部', source: 'SELF', seed: 13 },
    { name: '郑洁', account: 'zhengjie', dept: '工程管理部 / 技术部', source: 'SELF', seed: 14 },
    { name: '杨帆', account: 'yangfan', dept: '工程管理部 / 技术部', source: 'SELF', seed: 15 },
  ];

  var candidates = [
    { name: '马丽', account: 'mali', dept: '工程管理部 / 工建室' },
    { name: '罗成', account: 'luocheng', dept: '工程管理部 / 工建室' },
    { name: '钱峰', account: 'qianfeng', dept: '工程管理部 / 民建室' },
    { name: '何静', account: 'hejing', dept: '工程管理部 / 技术部' },
  ];

  var filteredMembers = members.slice();
  var selectedCandidate = null;
  var page = 1;
  var pageSize = 20;
  var qrSeed = 3;

  var myImg = document.getElementById('my-signature-img');
  var myCard = document.getElementById('my-signature-card');
  var myEmpty = document.getElementById('my-signature-empty');
  var tbody = document.getElementById('member-tbody');
  var totalEl = document.getElementById('member-total');
  var pagerEl = document.getElementById('member-pager');
  var addBtn = document.getElementById('btn-add-signature');
  var detailBody = document.getElementById('detail-body');
  var qrImg = document.getElementById('qr-img');
  var nextBtn = document.getElementById('btn-next-qr');
  var candidateSelectedEl = document.getElementById('candidate-selected');

  myImg.src = ProtoUI.signatureSvg(MY.name, MY.seed);

  function pad(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function memberUpdated(member) {
    var day = 1 + (member.seed % 4);
    var hour = 10 + (member.seed % 8);
    var minute = 5 + ((member.seed * 7) % 50);
    return '2026-12-0' + day + ' ' + pad(hour) + ':' + pad(minute);
  }

  function sourceTag(member) {
    return member.source === 'ADMIN_PROXY'
      ? '<span class="tag tag-proxy">管理员代签</span>'
      : '<span class="tag tag-self">本人签名</span>';
  }

  function recordRows(member) {
    var updated = member.updated || memberUpdated(member);
    if (member.source === 'ADMIN_PROXY') {
      return [
        [updated, '张三', '管理员代签', '成功', '--'],
        ['2026-11-20 09:15', member.name, '新增', '成功', '--'],
      ];
    }
    return [
      [updated, member.name, '修改', '成功', '--'],
      ['2026-11-20 09:15', member.name, '新增', '成功', '--'],
    ];
  }

  function recordsTable(member) {
    var rows = recordRows(member)
      .map(function (row) {
        return (
          '<tr>' +
          '<td>' + esc(row[0]) + '</td>' +
          '<td>' + esc(row[1]) + '</td>' +
          '<td>' + esc(row[2]) + '</td>' +
          '<td class="result-success">' + esc(row[3]) + '</td>' +
          '<td>' + esc(row[4]) + '</td>' +
          '</tr>'
        );
      })
      .join('');
    return (
      '<table class="mini-table">' +
      '<thead><tr><th>操作时间</th><th>操作人</th><th>操作类型</th><th>结果</th><th>失败原因</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table>'
    );
  }

  function openDetail(member) {
    var image = ProtoUI.signatureSvg(member.name, member.seed);
    var updatedRow = member.source === 'ADMIN_PROXY'
      ? ''
      : '<div class="detail-row"><span class="detail-key">最后更新时间</span><span class="detail-val">' +
        esc(member.updated || memberUpdated(member)) +
        '</span></div>';

    detailBody.innerHTML =
      '<div class="detail-info">' +
      '<div class="detail-row"><span class="detail-key">姓名</span><span class="detail-val">' + esc(member.name) + '</span></div>' +
      '<div class="detail-row"><span class="detail-key">账号</span><span class="detail-val">' + esc(member.account) + '</span></div>' +
      '<div class="detail-row full"><span class="detail-key">所属部门</span><span class="detail-val">' + esc(member.dept) + '</span></div>' +
      '<div class="detail-row"><span class="detail-key">来源</span><span class="detail-val">' + sourceTag(member) + '</span></div>' +
      updatedRow +
      '</div>' +
      '<div class="detail-block">' +
      '<div class="detail-block-title"><span>签名图片</span>' +
      '<button type="button" class="link-btn" data-preview-detail>查看原图</button></div>' +
      '<div class="detail-img signature"><img class="js-detail-img" src="' + image + '" alt="' + esc(member.name) + ' 的签名" /></div>' +
      '</div>' +
      '<div class="detail-block">' +
      '<div class="detail-block-title"><span>操作记录</span></div>' +
      recordsTable(member) +
      '</div>';

    ProtoUI.openDrawer('drawer-detail');
  }

  detailBody.addEventListener('click', function (event) {
    if (event.target.closest('[data-preview-detail]')) {
      var img = detailBody.querySelector('.js-detail-img');
      if (img) {
        ProtoUI.preview(img.src, img.alt);
      }
    }
  });

  /* ---------- 我的签名 ---------- */

  document.getElementById('btn-my-preview').addEventListener('click', function () {
    ProtoUI.preview(myImg.src, '我的签名');
  });

  document.getElementById('btn-my-logs').addEventListener('click', function () {
    openDetail(MY);
  });

  document.getElementById('btn-my-edit').addEventListener('click', function () {
    openQr('修改签名', MY, false);
  });

  document.getElementById('btn-my-delete').addEventListener('click', function () {
    ProtoUI.confirm({
      title: '删除签名',
      message: '确认删除当前签名？删除后不可恢复，业务中将按无签名处理。',
      confirmText: '删除',
      danger: true,
      onConfirm: function () {
        myCard.hidden = true;
        myEmpty.hidden = false;
        ProtoUI.toast('删除成功');
      },
    });
  });

  document.getElementById('btn-my-add').addEventListener('click', function () {
    openQr('新增签名', MY, false);
  });

  /* ---------- 成员签名列表 ---------- */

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

  function renderMembers() {
    var totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
    if (page > totalPages) {
      page = totalPages;
    }

    var start = (page - 1) * pageSize;
    var rows = filteredMembers.slice(start, start + pageSize);

    if (!rows.length) {
      tbody.innerHTML =
        '<tr><td colspan="7" class="empty-cell">暂无已上传签名的成员</td></tr>';
    } else {
      tbody.innerHTML = rows
        .map(function (member, index) {
          var signature = ProtoUI.signatureSvg(member.name, member.seed);
          return (
            '<tr>' +
            '<td class="col-index">' + (start + index + 1) + '</td>' +
            '<td>' + esc(member.name) + '</td>' +
            '<td>' + esc(member.account) + '</td>' +
            '<td>' + esc(member.dept) + '</td>' +
            '<td><img class="sig-thumb" src="' + signature + '" alt="' + esc(member.name) + ' 的签名" /></td>' +
            '<td>' + sourceTag(member) + '</td>' +
            '<td class="col-actions"><div class="row-actions">' +
            '<button type="button" class="link-btn" data-action="detail" data-account="' + esc(member.account) + '">详情</button>' +
            '<button type="button" class="link-btn" data-action="edit" data-account="' + esc(member.account) + '">修改</button>' +
            '<button type="button" class="link-btn link-danger" data-action="delete" data-account="' + esc(member.account) + '">删除</button>' +
            '</div></td>' +
            '</tr>'
          );
        })
        .join('');
    }

    totalEl.textContent = filteredMembers.length;
    renderPager(totalPages);
  }

  tbody.addEventListener('click', function (event) {
    var thumb = event.target.closest('img.sig-thumb');
    if (thumb) {
      ProtoUI.preview(thumb.src, thumb.alt);
      return;
    }

    var button = event.target.closest('[data-action]');
    if (!button) {
      return;
    }

    var account = button.getAttribute('data-account');
    var member = null;
    for (var i = 0; i < members.length; i += 1) {
      if (members[i].account === account) {
        member = members[i];
        break;
      }
    }
    if (!member) {
      return;
    }

    var action = button.getAttribute('data-action');
    if (action === 'detail') {
      openDetail(member);
    } else if (action === 'edit') {
      openQr('修改签名', member, true);
    } else if (action === 'delete') {
      ProtoUI.confirm({
        title: '删除签名',
        message: '确认删除 ' + member.name + ' 的当前签名？删除后不可恢复，该成员在业务中将按无签名处理。',
        confirmText: '删除',
        danger: true,
        onConfirm: function () {
          members = members.filter(function (item) {
            return item.account !== account;
          });
          filteredMembers = filteredMembers.filter(function (item) {
            return item.account !== account;
          });
          renderMembers();
          ProtoUI.toast('删除成功');
        },
      });
    }
  });

  document.getElementById('btn-member-search').addEventListener('click', function () {
    var dept = document.getElementById('member-dept').value;
    var name = document.getElementById('member-name').value.trim();
    var account = document.getElementById('member-account').value.trim();

    filteredMembers = members.filter(function (member) {
      return (
        (!dept || member.dept.indexOf(dept) !== -1) &&
        (!name || member.name.indexOf(name) !== -1) &&
        (!account || member.account.indexOf(account) !== -1)
      );
    });
    page = 1;
    renderMembers();
  });

  document.getElementById('btn-member-reset').addEventListener('click', function () {
    document.getElementById('member-dept').value = '';
    document.getElementById('member-name').value = '';
    document.getElementById('member-account').value = '';
    filteredMembers = members.slice();
    page = 1;
    renderMembers();
  });

  document.getElementById('member-page-size').addEventListener('change', function () {
    pageSize = Number(this.value);
    page = 1;
    renderMembers();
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
    renderMembers();
  });

  /* ---------- Tab 切换 ---------- */

  var tabs = document.querySelectorAll('.tab');
  var panelMine = document.getElementById('panel-mine');
  var panelMembers = document.getElementById('panel-members');

  function activateTab(name) {
    Array.prototype.forEach.call(tabs, function (item) {
      item.classList.toggle('is-active', item.getAttribute('data-tab') === name);
    });
    panelMine.hidden = name !== 'mine';
    panelMembers.hidden = name !== 'members';
    addBtn.hidden = name !== 'members';
    if (name === 'members') {
      renderMembers();
    }
  }

  Array.prototype.forEach.call(tabs, function (tab) {
    tab.addEventListener('click', function () {
      activateTab(tab.getAttribute('data-tab'));
    });
  });

  /* ---------- 二维码弹窗 ---------- */

  function openQr(title, member, proxy) {
    qrSeed += 1;
    document.getElementById('qr-title').textContent = title;
    document.getElementById('qr-name').textContent = member.name;
    document.getElementById('qr-account').textContent = member.account;
    document.getElementById('qr-dept').textContent = member.dept;
    document.getElementById('qr-proxy').hidden = !proxy;
    qrImg.src = ProtoUI.qrSvg(qrSeed);
    ProtoUI.openModal('modal-qr');
  }

  document.getElementById('qr-regenerate').addEventListener('click', function () {
    qrSeed += 5;
    qrImg.src = ProtoUI.qrSvg(qrSeed);
    ProtoUI.toast('二维码已重新生成，旧二维码已失效');
  });

  /* ---------- 选择成员 ---------- */

  function renderCandidates() {
    var dept = document.getElementById('candidate-dept').value;
    var name = document.getElementById('candidate-name').value.trim();
    var account = document.getElementById('candidate-account').value.trim();

    var list = candidates.filter(function (candidate) {
      return (
        (!dept || candidate.dept.indexOf(dept) !== -1) &&
        (!name || candidate.name.indexOf(name) !== -1) &&
        (!account || candidate.account.indexOf(account) !== -1)
      );
    });

    var candidateBody = document.getElementById('candidate-tbody');
    if (!list.length) {
      candidateBody.innerHTML =
        '<tr><td colspan="4" class="modal-empty">当前范围内暂无可新增签名的成员</td></tr>';
    } else {
      candidateBody.innerHTML = list
        .map(function (candidate) {
          var checked =
            selectedCandidate && selectedCandidate.account === candidate.account;
          return (
            '<tr data-account="' + esc(candidate.account) + '"' +
            (checked ? ' class="is-selected"' : '') + '>' +
            '<td class="col-check"><input type="radio" name="candidate" value="' +
            esc(candidate.account) + '"' + (checked ? ' checked' : '') + ' /></td>' +
            '<td>' + esc(candidate.name) + '</td>' +
            '<td>' + esc(candidate.account) + '</td>' +
            '<td>' + esc(candidate.dept) + '</td>' +
            '</tr>'
          );
        })
        .join('');
    }

    updateCandidateSelection();
  }

  function updateCandidateSelection() {
    if (selectedCandidate) {
      candidateSelectedEl.textContent =
        selectedCandidate.name + '（' + selectedCandidate.account + '）';
      nextBtn.disabled = false;
    } else {
      candidateSelectedEl.textContent = '--';
      nextBtn.disabled = true;
    }
  }

  function findCandidate(account) {
    for (var i = 0; i < candidates.length; i += 1) {
      if (candidates[i].account === account) {
        return candidates[i];
      }
    }
    return null;
  }

  document.getElementById('candidate-tbody').addEventListener('click', function (event) {
    var row = event.target.closest('tr[data-account]');
    if (!row) {
      return;
    }
    selectedCandidate = findCandidate(row.getAttribute('data-account'));
    Array.prototype.forEach.call(
      document.querySelectorAll('#candidate-tbody tr'),
      function (item) {
        item.classList.toggle('is-selected', item === row);
      },
    );
    var radio = row.querySelector('input[type="radio"]');
    if (radio) {
      radio.checked = true;
    }
    updateCandidateSelection();
  });

  document.getElementById('candidate-tbody').addEventListener('change', function (event) {
    if (event.target.name === 'candidate') {
      selectedCandidate = findCandidate(event.target.value);
      Array.prototype.forEach.call(
        document.querySelectorAll('#candidate-tbody tr'),
        function (item) {
          item.classList.toggle(
            'is-selected',
            item.getAttribute('data-account') ===
              (selectedCandidate && selectedCandidate.account),
          );
        },
      );
      updateCandidateSelection();
    }
  });

  document.getElementById('candidate-search').addEventListener('click', function () {
    selectedCandidate = null;
    renderCandidates();
  });

  document.getElementById('candidate-reset').addEventListener('click', function () {
    document.getElementById('candidate-dept').value = '';
    document.getElementById('candidate-name').value = '';
    document.getElementById('candidate-account').value = '';
    selectedCandidate = null;
    renderCandidates();
  });

  document.getElementById('btn-add-signature').addEventListener('click', function () {
    selectedCandidate = null;
    document.getElementById('candidate-dept').value = '';
    document.getElementById('candidate-name').value = '';
    document.getElementById('candidate-account').value = '';
    renderCandidates();
    ProtoUI.openModal('modal-select-member');
  });

  nextBtn.addEventListener('click', function () {
    if (!selectedCandidate) {
      return;
    }
    ProtoUI.closeModal('modal-select-member');
    openQr('新增签名', selectedCandidate, true);
  });

  activateTab(location.hash === '#members' ? 'members' : 'mine');
})();
