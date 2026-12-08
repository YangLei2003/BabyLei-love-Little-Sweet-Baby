(function () {
  'use strict';

  var chrome = window.ProtoChrome || {};
  var icon = chrome.icon || function () {
    return '';
  };
  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  var MENU = (window.PROTOTYPE_MENU || []).filter(function (item) {
    return item.key !== 'workbench';
  });

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pad(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function collectPages(items, acc) {
    items.forEach(function (item) {
      if (item.href) {
        acc.push(item);
      }
      if (item.children && item.children.length) {
        collectPages(item.children, acc);
      }
    });
    return acc;
  }

  var batches = MENU.map(function (batch) {
    return {
      batch: batch,
      pages: collectPages(batch.children || [], []),
    };
  });

  var pageTotal = batches.reduce(function (sum, entry) {
    return sum + entry.pages.length;
  }, 0);

  var now = new Date();
  document.getElementById('wb-date').textContent =
    now.getFullYear() +
    '-' +
    pad(now.getMonth() + 1) +
    '-' +
    pad(now.getDate()) +
    ' ' +
    WEEK[now.getDay()];
  document.getElementById('wb-summary').textContent =
    '当前共 ' + batches.length + ' 个需求批次、' + pageTotal + ' 个原型页面';

  var stats = [
    { icon: 'layers', label: '需求批次', value: String(batches.length) },
    { icon: 'file-text', label: '原型页面', value: String(pageTotal) },
    { icon: 'list-todo', label: '今日待办', value: '—' },
    { icon: 'clock', label: '最近更新', value: '12-08' },
  ];

  document.getElementById('wb-stats').innerHTML = stats
    .map(function (stat) {
      return (
        '<div class="wb-stat">' +
        '<span class="wb-stat-icon">' +
        icon(stat.icon) +
        '</span>' +
        '<div>' +
        '<div class="wb-stat-value">' +
        stat.value +
        '</div>' +
        '<div class="wb-stat-label">' +
        stat.label +
        '</div>' +
        '</div>' +
        '</div>'
      );
    })
    .join('');

  document.getElementById('wb-grid').innerHTML = batches
    .map(function (entry) {
      var links = entry.pages
        .map(function (page) {
          return (
            '<li>' +
            '<a class="wb-link" href="' +
            esc(page.href) +
            '" target="_top">' +
            (page.icon ? icon(page.icon) : icon('file-text')) +
            '<span class="wb-link-title">' +
            esc(page.title) +
            '</span>' +
            icon('chevron-right', 'wb-link-arrow') +
            '</a>' +
            '</li>'
          );
        })
        .join('');

      return (
        '<article class="wb-card">' +
        '<header class="wb-card-head">' +
        '<span class="wb-card-icon">' +
        icon(entry.batch.icon || 'layers') +
        '</span>' +
        '<div class="wb-card-meta">' +
        '<h4 class="wb-card-title" title="' +
        esc(entry.batch.title) +
        '">' +
        esc(entry.batch.title) +
        '</h4>' +
        '<span class="wb-card-count">' +
        entry.pages.length +
        ' 个页面</span>' +
        '</div>' +
        '</header>' +
        '<ul class="wb-card-list">' +
        links +
        '</ul>' +
        '</article>'
      );
    })
    .join('');
})();
