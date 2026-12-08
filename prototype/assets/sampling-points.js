(function () {
  'use strict';

  var esc = SamplingCommon.esc;
  var STORE = SamplingStore;
  var view = {
    keyword: '',
    area: '',
    line: '',
    status: '',
    page: 1,
    pageSize: 10,
    sort: 'updatedAt',
    direction: 'desc',
  };
  var authPoint = null;
  var authSelected = {};
  var tableWrap = document.getElementById('points-table-wrap');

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
    document.getElementById('point-area-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        STORE.AREAS.map(function (area) {
          return { value: area, label: area };
        }),
      ),
      view.area,
      'area',
    );
    var pointLines = unique(
      STORE.LINES.concat(
        STORE.state.points.map(function (point) {
          return point.line;
        }),
      ),
    );
    document.getElementById('point-line-filter').innerHTML = filterChipHtml(
      [{ value: '', label: '全部' }].concat(
        pointLines.map(function (line) {
          return { value: line, label: line };
        }),
      ),
      view.line,
      'line',
    );
    document.getElementById('point-status-filter').innerHTML = filterChipHtml(
      [
        { value: '', label: '全部' },
        { value: 'enabled', label: '已启用' },
        { value: 'disabled', label: '已停用' },
      ],
      view.status,
      'status',
    );
  }

  function filteredPoints() {
    var keyword = view.keyword.toLowerCase();
    return STORE.state.points
      .filter(function (point) {
        var haystack = [point.code, point.name, point.sampleName]
          .join(' ')
          .toLowerCase();
        return (
          (!keyword || haystack.indexOf(keyword) !== -1) &&
          (!view.area || point.area === view.area) &&
          (!view.line || point.line === view.line) &&
          (!view.status || point.status === view.status)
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

  function render() {
    renderFilters();
    var list = filteredPoints();
    var totalPages = Math.max(1, Math.ceil(list.length / view.pageSize));
    if (view.page > totalPages) {
      view.page = totalPages;
    }
    var start = (view.page - 1) * view.pageSize;
    var rows = list.slice(start, start + view.pageSize);
    document.getElementById('points-total').textContent =
      '共 ' + list.length + ' 个点位';
    document.getElementById('points-pager').innerHTML = pagerHtml(totalPages);
    if (!rows.length) {
      document.getElementById('points-tbody').innerHTML = SamplingCommon.emptyRow(
        11,
        '当前筛选没有采样点',
        '<button type="button" class="btn btn-primary" id="empty-add-point">新增采样点</button>',
      );
      var emptyAdd = document.getElementById('empty-add-point');
      if (emptyAdd) {
        emptyAdd.addEventListener('click', addPoint);
      }
      return;
    }
    document.getElementById('points-tbody').innerHTML = rows
      .map(function (point, index) {
        var active = point.status === 'enabled';
        var users = (point.authorizedUsers || []).join('、') || '--';
        return (
          '<tr data-id="' +
          point.id +
          '"><td class="col-index">' +
          (start + index + 1) +
          '</td>' +
          '<td><span class="sampling-mono is-copyable" data-copy-filter="' +
          esc(point.code) +
          '" data-copy-target="point-keyword">' +
          esc(point.code) +
          '</span></td>' +
          '<td><span class="cell-wrap is-copyable" data-copy-filter="' +
          esc(point.name) +
          '" data-copy-target="point-keyword">' +
          esc(point.name) +
          '</span></td>' +
          '<td>' +
          esc(point.area) +
          '</td>' +
          '<td><span class="cell-wrap">' +
          esc(point.workshop) +
          '</span></td>' +
          '<td>' +
          esc(point.line) +
          '</td>' +
          '<td>' +
          esc(point.sampleName) +
          '</td>' +
          '<td><span class="cell-wrap auth-users">' +
          esc(users) +
          '</span></td>' +
          '<td><span class="status-tag ' +
          (active ? 'is-success' : 'is-neutral') +
          '">' +
          (active ? '已启用' : '已停用') +
          '</span></td>' +
          '<td>' +
          esc(point.updatedAt) +
          '</td>' +
          '<td class="col-actions"><div class="row-actions">' +
          '<button type="button" class="link-btn" data-point-action="edit" data-id="' +
          point.id +
          '">编辑</button>' +
          '<button type="button" class="link-btn" data-point-action="auth" data-id="' +
          point.id +
          '">授权</button>' +
          '<button type="button" class="link-btn ' +
          (active ? 'link-danger' : '') +
          '" data-point-action="toggle" data-id="' +
          point.id +
          '">' +
          (active ? '停用' : '启用') +
          '</button>' +
          '</div></td></tr>'
        );
      })
      .join('');
    Array.prototype.forEach.call(
      document.querySelectorAll('.points-table th[data-sort-key]'),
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

  function setView(key, value) {
    view[key] = value;
    view.page = 1;
    render();
  }

  document.getElementById('point-keyword').addEventListener('input', function () {
    setView('keyword', this.value.trim());
  });

  document.querySelector('.sampling-filter-panel').addEventListener('change', function (event) {
    var select = event.target.closest('select[data-filter]');
    if (!select) {
      return;
    }
    setView(select.getAttribute('data-filter'), select.value);
  });

  document.getElementById('btn-point-query').addEventListener('click', render);
  document.getElementById('btn-point-reset').addEventListener('click', function () {
    view = {
      keyword: '',
      area: '',
      line: '',
      status: '',
      page: 1,
      pageSize: view.pageSize,
      sort: 'updatedAt',
      direction: 'desc',
    };
    document.getElementById('point-keyword').value = '';
    render();
  });

  document.getElementById('points-page-size').addEventListener('change', function () {
    view.pageSize = Number(this.value) || 10;
    view.page = 1;
    render();
  });

  document.getElementById('points-pager').addEventListener('click', function (event) {
    var button = event.target.closest('[data-page]');
    if (!button || button.disabled) {
      return;
    }
    var page = button.getAttribute('data-page');
    if (page === 'prev') {
      view.page = Math.max(1, view.page - 1);
    } else if (page === 'next') {
      view.page = Math.min(
        Math.max(1, Math.ceil(filteredPoints().length / view.pageSize)),
        view.page + 1,
      );
    } else {
      view.page = Number(page);
    }
    render();
  });

  document.querySelector('.points-table thead').addEventListener('click', function (event) {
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

  function addPoint() {
    SamplingCommon.openPointModal({
      onSaved: function () {
        render();
      },
    });
  }

  document.getElementById('btn-add-point').addEventListener('click', addPoint);

  var AUTH_USER_DEPT = {
    李水香: '采矿场 / 采矿车间 / 取样一班',
    刘雅飞: '采矿场 / 采矿车间 / 取样四班',
    吴建涛: '采矿场 / 采矿车间 / 综合组',
    祝寿根: '选矿厂 / 磨浮车间 / 取样二班',
    徐小芳: '选矿厂 / 磨浮车间 / 取样三班',
    周兴明: '选矿厂 / 精矿车间 / 取样四班',
    祝启航: '化验室 / 化验室 / 检测班',
  };
  var authExpanded = {};

  function authOrgData() {
    return STORE.AREAS.map(function (area) {
      var byWorkshop = {};
      STORE.workshopsForArea(area).forEach(function (path) {
        var parts = String(path).split('/');
        var workshop = (parts[0] || '').trim();
        var team = parts.slice(1).join('/').trim() || workshop;
        if (!byWorkshop[workshop]) {
          byWorkshop[workshop] = { name: workshop, teams: [] };
        }
        byWorkshop[workshop].teams.push({ name: team, path: path });
      });
      var workshops = Object.keys(byWorkshop).map(function (key) {
        return byWorkshop[key];
      });
      workshops.forEach(function (workshop) {
        workshop.teams.forEach(function (team) {
          team.users = STORE.USERS.filter(function (user) {
            return AUTH_USER_DEPT[user] === area + ' / ' + team.path;
          });
        });
      });
      return { name: area, workshops: workshops };
    });
  }

  function authUserVisible(user, areaName, workshopName, teamName, keyword) {
    if (!keyword) {
      return true;
    }
    return [user, areaName, workshopName, teamName]
      .join(' ')
      .toLowerCase()
      .indexOf(keyword) !== -1;
  }

  function authTreeNodeHtml(id, label, meta, expanded, childrenHtml) {
    return (
      '<div class="auth-org-node">' +
      '<div class="auth-org-row">' +
      '<button type="button" class="auth-org-toggle" data-auth-toggle="' +
      esc(id) +
      '" aria-expanded="' +
      expanded +
      '" aria-label="' +
      (expanded ? '收起' : '展开') +
      esc(label) +
      '"><span class="auth-org-chevron"></span></button>' +
      '<span class="auth-org-label">' +
      esc(label) +
      '</span>' +
      (meta ? '<span class="auth-org-meta">' + esc(meta) + '</span>' : '') +
      '</div>' +
      '<div class="auth-org-children"' +
      (expanded ? '' : ' hidden') +
      '>' +
      childrenHtml +
      '</div></div>'
    );
  }

  function renderAuthOrg() {
    var keyword = document
      .getElementById('auth-user-search')
      .value.trim()
      .toLowerCase();
    var html = authOrgData()
      .map(function (area, areaIndex) {
        var areaId = 'auth-area-' + areaIndex;
        var areaExpanded = keyword ? true : !!authExpanded[areaId];
        var workshopsHtml = area.workshops
          .map(function (workshop, workshopIndex) {
            var workshopId = areaId + '-w-' + workshopIndex;
            var workshopExpanded = keyword ? true : !!authExpanded[workshopId];
            var teamsHtml = workshop.teams
              .map(function (team, teamIndex) {
                var users = team.users.filter(function (user) {
                  return authUserVisible(
                    user,
                    area.name,
                    workshop.name,
                    team.name,
                    keyword,
                  );
                });
                if (!users.length) {
                  return '';
                }
                var teamId = workshopId + '-t-' + teamIndex;
                var teamExpanded = keyword ? true : !!authExpanded[teamId];
                var usersHtml = users
                  .map(function (user) {
                    return (
                      '<label class="auth-org-user">' +
                      '<input type="checkbox" data-auth-user="' +
                      esc(user) +
                      '"' +
                      (authSelected[user] ? ' checked' : '') +
                      ' /><span>' +
                      esc(user) +
                      '</span></label>'
                    );
                  })
                  .join('');
                return authTreeNodeHtml(
                  teamId,
                  team.name,
                  users.length + ' 人',
                  teamExpanded,
                  usersHtml,
                );
              })
              .filter(Boolean)
              .join('');
            if (!teamsHtml) {
              return '';
            }
            return authTreeNodeHtml(
              workshopId,
              workshop.name,
              '',
              workshopExpanded,
              teamsHtml,
            );
          })
          .filter(Boolean)
          .join('');
        if (!workshopsHtml) {
          return '';
        }
        return authTreeNodeHtml(areaId, area.name, '', areaExpanded, workshopsHtml);
      })
      .filter(Boolean)
      .join('');
    document.getElementById('point-auth-org').innerHTML =
      html || '<div class="auth-org-empty">没有匹配的登记员或部门</div>';
  }

  function renderAuthSelected() {
    var users = Object.keys(authSelected);
    document.getElementById('auth-selected-count').textContent = users.length;
    document.getElementById('auth-selected-list').innerHTML = users.length
      ? users
          .map(function (user) {
            return (
              '<span class="auth-selected-chip">' +
              esc(user) +
              '<button type="button" class="auth-chip-remove" data-auth-remove="' +
              esc(user) +
              '" aria-label="移除' +
              esc(user) +
              '">×</button></span>'
            );
          })
          .join('')
      : '<span class="auth-selected-empty">尚未选择登记员</span>';
  }

  function openAuth(id) {
    var point = STORE.getPoint(id);
    if (!point) {
      return;
    }
    authPoint = point;
    authSelected = {};
    (point.authorizedUsers || []).forEach(function (user) {
      authSelected[user] = true;
    });
    authExpanded = {};
    var org = authOrgData();
    var areaIndex = STORE.AREAS.indexOf(point.area);
    if (areaIndex !== -1) {
      var areaId = 'auth-area-' + areaIndex;
      authExpanded[areaId] = true;
      var workshopIndex = org[areaIndex].workshops.findIndex(function (workshop) {
        return point.workshop && point.workshop.indexOf(workshop.name) === 0;
      });
      if (workshopIndex !== -1) {
        var workshopId = areaId + '-w-' + workshopIndex;
        authExpanded[workshopId] = true;
        var workshop = org[areaIndex].workshops[workshopIndex];
        var teamPath = String(point.workshop || '')
          .split('/')
          .slice(1)
          .join('/')
          .trim();
        var teamIndex = workshop.teams.findIndex(function (team) {
          return team.name === teamPath || team.path === point.workshop;
        });
        if (teamIndex !== -1) {
          authExpanded[workshopId + '-t-' + teamIndex] = true;
        }
      }
    }
    document.getElementById('auth-user-search').value = '';
    document.getElementById('point-auth-title').textContent = '采样点授权';
    document.getElementById('point-auth-subtitle').textContent =
      point.code + ' · ' + point.name + ' · ' + point.area;
    document.getElementById('auth-org-hint').textContent =
      '所属部门：' + point.area + (point.workshop ? ' / ' + point.workshop : '');
    renderAuthOrg();
    renderAuthSelected();
    ProtoUI.openModal('point-auth-modal');
  }

  document
    .getElementById('auth-user-search')
    .addEventListener('input', renderAuthOrg);

  document
    .getElementById('point-auth-org')
    .addEventListener('click', function (event) {
      var toggle = event.target.closest('[data-auth-toggle]');
      if (!toggle) {
        return;
      }
      var id = toggle.getAttribute('data-auth-toggle');
      var next = toggle.getAttribute('aria-expanded') !== 'true';
      authExpanded[id] = next;
      toggle.setAttribute('aria-expanded', String(next));
      var children = toggle
        .closest('.auth-org-node')
        .querySelector(':scope > .auth-org-children');
      if (children) {
        children.hidden = !next;
      }
    });

  document
    .getElementById('point-auth-org')
    .addEventListener('change', function (event) {
      var check = event.target.closest('[data-auth-user]');
      if (!check) {
        return;
      }
      var user = check.getAttribute('data-auth-user');
      if (check.checked) {
        authSelected[user] = true;
      } else {
        delete authSelected[user];
      }
      renderAuthSelected();
    });

  document
    .getElementById('auth-selected-list')
    .addEventListener('click', function (event) {
      var remove = event.target.closest('[data-auth-remove]');
      if (!remove) {
        return;
      }
      delete authSelected[remove.getAttribute('data-auth-remove')];
      var check = document.querySelector(
        '[data-auth-user="' + remove.getAttribute('data-auth-remove') + '"]',
      );
      if (check) {
        check.checked = false;
      }
      renderAuthSelected();
    });

  document.getElementById('btn-save-auth').addEventListener('click', function () {
    if (!authPoint) {
      return;
    }
    authPoint.authorizedUsers = Object.keys(authSelected);
    authPoint.updatedAt = STORE.now();
    STORE.persist();
    ProtoUI.closeModal('point-auth-modal');
    SamplingCommon.toast('采样点授权已保存');
    render();
  });

  document.getElementById('points-tbody').addEventListener('click', function (event) {
    var button = event.target.closest('[data-point-action]');
    if (!button) {
      return;
    }
    var action = button.getAttribute('data-point-action');
    var id = button.getAttribute('data-id');
    var point = STORE.getPoint(id);
    if (!point) {
      return;
    }
    if (action === 'edit') {
      SamplingCommon.openPointModal({
        point: point,
        onSaved: function () {
          render();
        },
      });
      return;
    }
    if (action === 'auth') {
      openAuth(id);
      return;
    }
    if (action === 'toggle') {
      var next = point.status === 'enabled' ? 'disabled' : 'enabled';
      SamplingCommon.confirm(
        next === 'disabled'
          ? '停用后该点位不再出现在登记页；历史样品保留登记时信息。'
          : '启用后该点位可按授权情况用于登记。',
        function () {
          STORE.updatePointStatus(id, next);
          SamplingCommon.toast(next === 'enabled' ? '采样点已启用' : '采样点已停用');
          render();
        },
        { title: next === 'enabled' ? '启用采样点' : '停用采样点', confirmText: '确定' },
      );
    }
  });

  document.getElementById('btn-export-points').addEventListener('click', function () {
    var list = filteredPoints();
    SamplingCommon.exportCsv(
      '采样点管理_' + STORE.now().replace(/[: ]/g, '-') + '.csv',
      ['采样点编号', '采样点名称', '采样区域', '车间/工段/班组', '生产线', '默认样品名称', '授权登记员', '状态', '最后更新'],
      list.map(function (point) {
        return [
          point.code,
          point.name,
          point.area,
          point.workshop,
          point.line,
          point.sampleName,
          (point.authorizedUsers || []).join('、'),
          point.status === 'enabled' ? '已启用' : '已停用',
          point.updatedAt,
        ];
      }),
    );
  });

  SamplingCommon.bindCopy(tableWrap);
  SamplingCommon.flashFromQuery();
  SamplingCommon.syncMenuBadge();
  render();

  var query = new URLSearchParams(window.location.search);
  if (query.get('action') === 'add') {
    addPoint();
  }
})();
