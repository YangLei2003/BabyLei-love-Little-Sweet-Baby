(function () {
  'use strict';

  var MENU = window.PROTOTYPE_MENU || [];
  var ACTIVE = document.body.dataset.active || '';
  var USER = {
    name: '管理员',
    tag: 'admin',
    description: '未设置邮箱',
    avatar: '../assets/avatar.webp',
  };

  var ICONS = {
    menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v5h-5"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    'chevron-down': '<path d="m6 9 6 6 6-6"/>',
    'chevron-right': '<path d="m9 18 6-6-6-6"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    'chevrons-left': '<path d="m11 17-5-5 5-5"/><path d="m18 17-5-5 5-5"/>',
    'chevrons-right': '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    pin: '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>',
    'pin-off': '<path d="M12 17v5"/><path d="M15 9.34V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H7.89"/><path d="m2 2 20 20"/><path d="M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11"/>',
    'log-out': '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    'mail-check': '<path d="M22 13V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h8"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/><path d="m16 19 2 2 4-4"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    'layout-dashboard': '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    'file-text': '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    'list-todo': '<rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>',
    'pen-line': '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    stamp: '<path d="M5 22h14"/><path d="M19.27 13.73A2.5 2.5 0 0 0 17.5 13h-11A2.5 2.5 0 0 0 4 15.5V16a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-.5a2.5 2.5 0 0 0-.73-1.77Z"/><path d="M14 13V8.5C14 7 15 7 15 5a3 3 0 0 0-3-3 3 3 0 0 0-3 3c0 2 1 2 1 3.5V13"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    'contact-round': '<path d="M16 2v2"/><path d="M8 2v2"/><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M8 10h.01"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 14h.01"/><path d="M16 14h.01"/><path d="M12 14h.01"/><path d="M8 18h.01"/><path d="M16 18h.01"/><path d="M12 18h.01"/>',
    'building-2': '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z"/><path d="M6 12h4"/><path d="M6 16h4"/><path d="M14 8h2"/><path d="M14 12h2"/><path d="M14 16h2"/><path d="M3 22h18"/>',
    truck: '<path d="M14 18V6a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h1"/><path d="M14 9h4l4 4v4a1 1 0 0 1-1 1h-1"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M9 18h6"/>',
    'flask-conical': '<path d="M9 3h6"/><path d="M10 3v5.5L5.4 17A2 2 0 0 0 7.1 20h9.8a2 2 0 0 0 1.7-3L14 8.5V3"/><path d="M7.5 14h9"/>',
    'clipboard-list': '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    'map-pin': '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    'file-sliders': '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6"/><path d="M8 13h8"/><path d="M8 17h5"/>',
  };

  function escAttr(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function icon(name, className) {
    var cls = 'ico' + (className ? ' ' + className : '');
    return (
      '<svg class="' +
      cls +
      '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (ICONS[name] || '') +
      '</svg>'
    );
  }

  window.ProtoChrome = { icon: icon };

  function findChain(items, key, parents) {
    var path = parents || [];
    for (var i = 0; i < items.length; i += 1) {
      var item = items[i];
      var chain = path.concat(item);
      if (item.key === key) {
        return chain;
      }
      if (item.children && item.children.length) {
        var found = findChain(item.children, key, chain);
        if (found) {
          return found;
        }
      }
    }
    return null;
  }

  function firstHref(items) {
    for (var i = 0; i < items.length; i += 1) {
      var item = items[i];
      if (item.href) {
        return item.href;
      }
      if (item.children && item.children.length) {
        var nested = firstHref(item.children);
        if (nested) {
          return nested;
        }
      }
    }
    return '';
  }

  var chain = findChain(MENU, ACTIVE) || [];
  var activeTitle = chain.length ? chain[chain.length - 1].title : '需求原型';
  var pageLabel = document.body.dataset.pageLabel || '';
  document.title = (pageLabel || activeTitle) + ' - 极沛LIMS';

  var MENU_OPEN_KEY = 'jplims_prototype_menu_open';

  function getOpenKeys() {
    try {
      var raw = localStorage.getItem(MENU_OPEN_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (error) {
      return [];
    }
  }

  function saveOpenKeys() {
    var keys = [];
    Array.prototype.forEach.call(
      document.querySelectorAll('#app-sidebar .submenu.is-open'),
      function (li) {
        var head = li.querySelector('.submenu-head');
        var key = head && head.getAttribute('data-menu-key');
        if (key) {
          keys.push(key);
        }
      },
    );
    try {
      localStorage.setItem(MENU_OPEN_KEY, JSON.stringify(keys));
    } catch (error) {
      /* keep working without storage */
    }
  }

  var rememberedOpenKeys = getOpenKeys();

  function renderMenu(items) {
    return items
      .map(function (item) {
        if (item.children && item.children.length) {
          var hasActive = !!findChain(item.children, ACTIVE);
          var isOpen =
            hasActive || rememberedOpenKeys.indexOf(item.key) !== -1;
          return (
            '<li class="submenu' +
            (isOpen ? ' is-open' : '') +
            (hasActive ? ' has-active' : '') +
            '">' +
            '<button type="button" class="submenu-head" aria-expanded="' +
            isOpen +
            '" data-menu-key="' +
            escAttr(item.key) +
            '" data-first-href="' +
            escAttr(firstHref(item.children)) +
            '">' +
            icon(item.icon || 'layers', 'menu-ico') +
            '<span class="menu-title">' +
            item.title +
            '</span>' +
            icon('chevron-down', 'menu-arrow') +
            '</button>' +
            '<ul class="submenu-body">' +
            renderMenu(item.children) +
            '</ul>' +
            '</li>'
          );
        }
        var isActive = item.key === ACTIVE;
        var badge =
          item.badge != null
            ? '<span class="menu-badge" data-badge-key="' +
              (item.badgeKey || '') +
              '">' +
              item.badge +
              '</span>'
            : '';
        return (
          '<li>' +
          '<a class="menu-item' +
          (isActive ? ' is-active' : '') +
          '" href="' +
          (item.href || 'javascript:void(0)') +
          '" target="_top" title="' +
          item.title +
          '">' +
          (item.icon ? icon(item.icon, 'menu-ico') : '') +
          '<span class="menu-title">' +
          item.title +
          '</span>' +
          badge +
          '</a>' +
          '</li>'
        );
      })
      .join('');
  }

  function renderBreadcrumb() {
    var items = chain.map(function (item) {
      return {
        title: item.title,
        href: item.href || '',
      };
    });
    if (pageLabel) {
      items.push({ title: pageLabel, href: '' });
    }
    if (!items.length) {
      return '<span class="breadcrumb-current">' + activeTitle + '</span>';
    }
    return items
      .map(function (item, index) {
        var isLast = index === items.length - 1;
        var content = isLast
          ? '<span class="breadcrumb-current">' +
            item.title +
            '</span>'
          : item.href
            ? '<a class="breadcrumb-link" href="' +
              item.href +
              '" target="_top">' +
              item.title +
              '</a>'
            : '<span>' + item.title + '</span>';
        var sep = isLast ? '' : icon('chevron-right', 'breadcrumb-sep');
        return '<span class="breadcrumb-item">' + content + sep + '</span>';
      })
      .join('');
  }

  var sidebarHtml =
    '<aside class="app-sidebar" id="app-sidebar">' +
    '<div class="sidebar-logo">' +
    '<a class="logo-link" href="../index.html" target="_top">' +
    '<img class="logo-img" src="../assets/logo.png" alt="极沛LIMS" />' +
    '<span class="logo-text">极沛LIMS</span>' +
    '</a>' +
    '</div>' +
    '<div class="sidebar-scroll">' +
    '<ul class="menu">' +
    renderMenu(MENU) +
    '</ul>' +
    '</div>' +
    '<button type="button" class="side-btn side-collapse" id="btn-collapse" aria-label="收起菜单" title="收起菜单">' +
    icon('chevrons-left') +
    '</button>' +
    '<button type="button" class="side-btn side-pin" id="btn-pin" aria-label="固定菜单" title="固定菜单">' +
    icon('pin-off') +
    '</button>' +
    '</aside>';

  var headerHtml =
    '<header class="app-header" id="app-header">' +
    '<button type="button" class="icon-btn" id="btn-toggle" aria-label="收起菜单" title="收起菜单">' +
    icon('menu') +
    '</button>' +
    '<button type="button" class="icon-btn" id="btn-refresh" aria-label="刷新" title="刷新">' +
    icon('refresh') +
    '</button>' +
    '<nav class="breadcrumb" aria-label="breadcrumb">' +
    renderBreadcrumb() +
    '</nav>' +
    '<div class="header-right">' +
    '<button type="button" class="search-trigger" id="btn-search">' +
    icon('search') +
    '<span class="search-text">搜索</span>' +
    '<span class="search-kbd">⌘ K</span>' +
    '</button>' +
    '<div class="popover-wrap bell-wrap">' +
    '<button type="button" class="icon-btn bell-btn" id="btn-bell" aria-label="通知" title="通知">' +
    icon('bell') +
    '</button>' +
    '<div class="panel notice-panel" id="notice-panel">' +
    '<div class="notice-head"><span>通知</span>' +
    '<button type="button" class="icon-btn" disabled title="全部已读">' +
    icon('mail-check') +
    '</button></div>' +
    '<div class="notice-empty">暂无数据</div>' +
    '<div class="notice-foot">' +
    '<button type="button" class="btn btn-ghost" disabled>清空通知</button>' +
    '<button type="button" class="btn btn-primary">查看全部</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div class="popover-wrap">' +
    '<button type="button" class="avatar-btn" id="btn-user" aria-label="用户菜单">' +
    '<img class="avatar-img" src="' +
    USER.avatar +
    '" alt="' +
    USER.name +
    '" />' +
    '</button>' +
    '<div class="panel user-panel" id="user-panel">' +
    '<div class="user-label">' +
    '<div class="avatar-lg">' +
    '<img src="' +
    USER.avatar +
    '" alt="' +
    USER.name +
    '" />' +
    '<span class="avatar-status"></span>' +
    '</div>' +
    '<div class="user-meta">' +
    '<div class="user-name">' +
    USER.name +
    '<span class="badge">' +
    USER.tag +
    '</span></div>' +
    '<div class="user-desc">' +
    USER.description +
    '</div>' +
    '</div>' +
    '</div>' +
    '<div class="panel-sep"></div>' +
    '<button type="button" class="dropdown-item" id="btn-logout">' +
    icon('log-out') +
    '退出登录<span class="shortcut-key">⌥ Q</span>' +
    '</button>' +
    '</div>' +
    '</div>' +
    '</div>' +
    '</header>';

  var searchHtml =
    '<div class="modal-overlay" id="search-overlay" hidden>' +
    '<div class="search-dialog" role="dialog" aria-modal="true" aria-label="搜索">' +
    '<div class="search-dialog-head">' +
    icon('search') +
    '<input id="search-input" type="text" placeholder="搜索需求原型" autocomplete="off" />' +
    '<button type="button" class="icon-btn search-close" id="search-close" aria-label="关闭" title="关闭">' +
    icon('x') +
    '</button>' +
    '</div>' +
    '<div class="search-dialog-body">' +
    '<div class="search-empty">' +
    icon('search') +
    '<span>输入关键字搜索需求原型页面</span>' +
    '</div>' +
    '</div>' +
    '<div class="search-dialog-foot">' +
    '<span><kbd>↵</kbd>选择</span>' +
    '<span><kbd>↑</kbd><kbd>↓</kbd>切换</span>' +
    '<span><kbd>esc</kbd>关闭</span>' +
    '</div>' +
    '</div>' +
    '</div>';

  document.body.insertAdjacentHTML('afterbegin', sidebarHtml + headerHtml);
  document.body.insertAdjacentHTML('beforeend', searchHtml);

  function syncMenuBadges() {
    var badges = document.querySelectorAll(
      '[data-badge-key="sampling-pending"]',
    );
    if (!badges.length) {
      return;
    }
    try {
      var raw = localStorage.getItem('jplims_sampling_prototype_v3');
      if (!raw) {
        return;
      }
      var state = JSON.parse(raw);
      var count = (state.records || []).filter(function (record) {
        return record.status === 'draft' || record.status === 'returned';
      }).length;
      Array.prototype.forEach.call(badges, function (badge) {
        badge.textContent = String(count);
        badge.hidden = !count;
      });
    } catch (error) {
      /* keep the static prototype count */
    }
  }

  syncMenuBadges();
  window.addEventListener('storage', syncMenuBadges);

  // 初始渲染后记录当前展开的分组（含当前页面所在分组）
  saveOpenKeys();

  var body = document.body;
  var toggleBtn = document.getElementById('btn-toggle');
  var collapseBtn = document.getElementById('btn-collapse');
  var pinBtn = document.getElementById('btn-pin');
  var refreshBtn = document.getElementById('btn-refresh');
  var bellBtn = document.getElementById('btn-bell');
  var userBtn = document.getElementById('btn-user');
  var noticePanel = document.getElementById('notice-panel');
  var userPanel = document.getElementById('user-panel');
  var appHeader = document.getElementById('app-header');
  var searchOverlay = document.getElementById('search-overlay');
  var searchInput = document.getElementById('search-input');

  function isCollapsed() {
    return body.classList.contains('sidebar-collapsed');
  }

  function syncCollapseButtons() {
    var name = isCollapsed() ? 'chevrons-right' : 'chevrons-left';
    var label = isCollapsed() ? '展开菜单' : '收起菜单';
    collapseBtn.innerHTML = icon(name);
    collapseBtn.setAttribute('aria-label', label);
    collapseBtn.setAttribute('title', label);
    toggleBtn.setAttribute('aria-label', label);
    toggleBtn.setAttribute('title', label);
  }

  function toggleCollapsed() {
    body.classList.toggle('sidebar-collapsed');
    syncCollapseButtons();
    closePanels();
  }

  toggleBtn.addEventListener('click', toggleCollapsed);
  collapseBtn.addEventListener('click', toggleCollapsed);

  pinBtn.addEventListener('click', function () {
    var pinned = pinBtn.classList.toggle('is-pinned');
    pinBtn.innerHTML = icon(pinned ? 'pin' : 'pin-off');
  });

  refreshBtn.addEventListener('click', function () {
    refreshBtn.classList.add('is-spinning');
    window.setTimeout(function () {
      refreshBtn.classList.remove('is-spinning');
    }, 700);
  });

  document
    .getElementById('app-sidebar')
    .addEventListener('click', function (event) {
      var head = event.target.closest('.submenu-head');
      if (!head) {
        return;
      }
      if (isCollapsed()) {
        // 收起状态下子菜单被隐藏，点分组图标直接进入该分组的第一个页面
        var first = head.getAttribute('data-first-href');
        if (first) {
          window.top.location.href = first;
        }
        return;
      }
      var submenu = head.parentElement;
      var willOpen = !submenu.classList.contains('is-open');

      // 允许多个分组同时展开，不再互斥收起其他分组
      submenu.classList.toggle('is-open', willOpen);
      head.setAttribute('aria-expanded', String(willOpen));
      saveOpenKeys();
    });

    // 点击页面链接时记录当前展开状态，跳转后保持一致
    document.getElementById('app-sidebar').addEventListener('click', function (event) {
      if (event.target.closest('a.menu-item')) {
        saveOpenKeys();
      }
    });

  function closePanels() {
    noticePanel.classList.remove('is-open');
    userPanel.classList.remove('is-open');
  }

  bellBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    userPanel.classList.remove('is-open');
    noticePanel.classList.toggle('is-open');
  });

  userBtn.addEventListener('click', function (event) {
    event.stopPropagation();
    noticePanel.classList.remove('is-open');
    userPanel.classList.toggle('is-open');
  });

  document.getElementById('btn-logout').addEventListener('click', closePanels);

  document.addEventListener('click', function (event) {
    if (!event.target.closest('.popover-wrap')) {
      closePanels();
    }
  });

  function openSearch() {
    closePanels();
    searchOverlay.hidden = false;
    window.setTimeout(function () {
      searchInput.focus();
    }, 0);
  }

  function closeSearch() {
    searchOverlay.hidden = true;
    searchInput.value = '';
  }

  document.getElementById('btn-search').addEventListener('click', openSearch);
  document
    .getElementById('search-close')
    .addEventListener('click', closeSearch);

  searchOverlay.addEventListener('click', function (event) {
    if (event.target === searchOverlay) {
      closeSearch();
    }
  });

  document.addEventListener('keydown', function (event) {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearch();
      return;
    }
    if (event.key === 'Escape') {
      closeSearch();
      closePanels();
    }
  });

  window.addEventListener('scroll', function () {
    appHeader.classList.toggle('is-scrolled', window.scrollY > 20);
  });

  syncCollapseButtons();
})();
