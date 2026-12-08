(function () {
  'use strict';

  var ProtoUI = (window.ProtoUI = {});

  function dataUri(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  /* ---------- 演示图片生成：手写签名 / 部门红章 / 二维码 ---------- */

  ProtoUI.signatureSvg = function (name, seed) {
    var rotate = -5 + ((seed || 0) % 6) * 1.6;
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 100">' +
      '<text x="150" y="66" text-anchor="middle" font-size="52" ' +
      'font-family="Xingkai SC, STXingkai, KaiTi, STKaiti, serif" ' +
      'fill="#1c2430" transform="rotate(' +
      rotate.toFixed(1) +
      ' 150 50)">' +
      name +
      '</text>' +
      '<path d="M66 82 C120 70 190 90 238 76" stroke="#1c2430" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="0.85"/>' +
      '</svg>';
    return dataUri(svg);
  };

  ProtoUI.sealSvg = function (topText, bottomText, variant) {
    var v = variant || 0;
    var rotate = [-6, 0, 5][v % 3];
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">' +
      '<defs><path id="sealArc" d="M 30 112 A 70 70 0 0 1 170 112"/></defs>' +
      '<g transform="rotate(' +
      rotate +
      ' 100 100)">' +
      '<circle cx="100" cy="100" r="92" fill="none" stroke="#c22a1e" stroke-width="4.5"/>' +
      '<circle cx="100" cy="100" r="84" fill="none" stroke="#c22a1e" stroke-width="1.4"/>' +
      '<text font-size="21" font-weight="600" fill="#c22a1e" ' +
      'font-family="STKaiti, KaiTi, serif">' +
      '<textPath href="#sealArc" startOffset="50%" text-anchor="middle">' +
      topText +
      '</textPath></text>' +
      '<text x="100" y="152" text-anchor="middle" font-size="20" font-weight="600" ' +
      'fill="#c22a1e" font-family="STKaiti, KaiTi, serif">' +
      bottomText +
      '</text>' +
      '<path d="M100 78 l5.9 12 13.2 1.9-9.5 9.3 2.2 13.1L100 108l-11.8 6.3 2.2-13.1-9.5-9.3 13.2-1.9z" fill="#c22a1e"/>' +
      '</g>' +
      '</svg>';
    return dataUri(svg);
  };

  ProtoUI.qrSvg = function (seed) {
    var n = 25;
    var state = ((seed || 1) * 9301 + 49297) % 233280;

    function rand() {
      state = (state * 9301 + 49297) % 233280;
      return state / 233280;
    }

    var cells = '';
    for (var y = 0; y < n; y += 1) {
      for (var x = 0; x < n; x += 1) {
        var inFinder =
          (x < 8 && y < 8) ||
          (x > n - 9 && y < 8) ||
          (x < 8 && y > n - 9);
        if (!inFinder && rand() > 0.55) {
          cells +=
            '<rect x="' + x + '" y="' + y + '" width="1" height="1"/>';
        }
      }
    }

    function finder(fx, fy) {
      return (
        '<rect x="' + fx + '" y="' + fy + '" width="7" height="7"/>' +
        '<rect x="' + (fx + 1) + '" y="' + (fy + 1) + '" width="5" height="5" fill="#fff"/>' +
        '<rect x="' + (fx + 2) + '" y="' + (fy + 2) + '" width="3" height="3"/>'
      );
    }

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' +
      n +
      ' ' +
      n +
      '">' +
      '<rect width="' +
      n +
      '" height="' +
      n +
      '" fill="#fff"/>' +
      '<g fill="#111">' +
      cells +
      finder(0, 0) +
      finder(n - 7, 0) +
      finder(0, n - 7) +
      '</g></svg>';
    return dataUri(svg);
  };

  ProtoUI.escape = function (value) {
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

  /* ---------- 共享浮层 ---------- */

  var overlayHtml =
    '<div class="toast-wrap" id="toast-wrap"></div>' +
    '<div class="modal-overlay" id="ui-image-modal">' +
    '<div class="modal modal-image" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h3>查看原图</h3>' +
    '<button type="button" class="modal-close" data-close aria-label="关闭">×</button></div>' +
    '<div class="modal-body image-body"><img id="ui-image-img" alt="" /></div>' +
    '</div></div>' +
    '<div class="modal-overlay" id="ui-confirm-modal">' +
    '<div class="modal modal-sm" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h3 id="ui-confirm-title">提示</h3>' +
    '<button type="button" class="modal-close" data-close aria-label="关闭">×</button></div>' +
    '<div class="modal-body"><p class="confirm-text" id="ui-confirm-text"></p></div>' +
    '<div class="modal-foot">' +
    '<button type="button" class="btn btn-default" data-close>取消</button>' +
    '<button type="button" class="btn btn-primary" id="ui-confirm-ok">确定</button>' +
    '</div></div></div>';

  document.body.insertAdjacentHTML('beforeend', overlayHtml);

  var confirmHandler = null;

  ProtoUI.openModal = function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.classList.add('is-open');
    }
  };

  ProtoUI.closeModal = function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.classList.remove('is-open');
    }
  };

  ProtoUI.closeAllModals = function () {
    Array.prototype.forEach.call(
      document.querySelectorAll('.modal-overlay.is-open'),
      function (el) {
        el.classList.remove('is-open');
      },
    );
  };

  ProtoUI.openDrawer = function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.classList.add('is-open');
    }
  };

  ProtoUI.closeDrawer = function (id) {
    var el = document.getElementById(id);
    if (el) {
      el.classList.remove('is-open');
    }
  };

  ProtoUI.closeAllDrawers = function () {
    Array.prototype.forEach.call(
      document.querySelectorAll('.drawer-overlay.is-open'),
      function (el) {
        el.classList.remove('is-open');
      },
    );
  };

  ProtoUI.toast = function (text) {
    var wrap = document.getElementById('toast-wrap');
    var item = document.createElement('div');
    item.className = 'toast';
    item.innerHTML =
      '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>' +
      '<span>' +
      ProtoUI.escape(text) +
      '</span>';
    wrap.appendChild(item);
    window.setTimeout(function () {
      item.remove();
    }, 2200);
  };

  ProtoUI.preview = function (src, alt) {
    var img = document.getElementById('ui-image-img');
    img.src = src;
    img.alt = alt || '';
    ProtoUI.openModal('ui-image-modal');
  };

  ProtoUI.confirm = function (options) {
    var opts = options || {};
    document.getElementById('ui-confirm-title').textContent =
      opts.title || '提示';
    document.getElementById('ui-confirm-text').textContent = opts.message || '';
    var ok = document.getElementById('ui-confirm-ok');
    ok.textContent = opts.confirmText || '确定';
    ok.className =
      'btn ' + (opts.danger ? 'btn-danger-ghost' : 'btn-primary');
    confirmHandler = typeof opts.onConfirm === 'function' ? opts.onConfirm : null;
    ProtoUI.openModal('ui-confirm-modal');
  };

  document.getElementById('ui-confirm-ok').addEventListener('click', function () {
    var handler = confirmHandler;
    confirmHandler = null;
    ProtoUI.closeModal('ui-confirm-modal');
    if (handler) {
      handler();
    }
  });

  /* 点击遮罩或关闭按钮 */
  document.addEventListener('click', function (event) {
    var closeBtn = event.target.closest('[data-close]');
    if (closeBtn) {
      var modal = closeBtn.closest('.modal-overlay');
      if (modal) {
        modal.classList.remove('is-open');
      }
      return;
    }

    var drawerClose = event.target.closest('[data-close-drawer]');
    if (drawerClose) {
      var drawer = drawerClose.closest('.drawer-overlay');
      if (drawer) {
        drawer.classList.remove('is-open');
      }
      return;
    }

    if (event.target.classList.contains('modal-overlay')) {
      event.target.classList.remove('is-open');
    }

    if (
      event.target.classList.contains('drawer-overlay') ||
      event.target.classList.contains('drawer-mask')
    ) {
      var overlay = event.target.closest('.drawer-overlay');
      if (overlay) {
        overlay.classList.remove('is-open');
      }
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') {
      return;
    }
    var openModals = document.querySelectorAll('.modal-overlay.is-open');
    if (openModals.length) {
      openModals[openModals.length - 1].classList.remove('is-open');
      return;
    }
    ProtoUI.closeAllDrawers();
  });
})();
