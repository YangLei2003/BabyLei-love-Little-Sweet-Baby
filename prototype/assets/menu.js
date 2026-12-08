/**
 * 需求原型菜单配置
 * 一级：需求批次（域导航）；二级及以下：需求中的真实菜单页面。
 *  - key: 页面唯一标识，页面 body 的 data-active 与之一致
 *  - href: 页面静态文件地址
 */
window.PROTOTYPE_MENU = [
  {
    key: 'workbench',
    title: '工作台',
    icon: 'layout-dashboard',
    href: '../工作台/index.html',
  },
  {
    key: 'req-signature-20241203',
    title: '12.3 签字管理需求原型',
    icon: 'layers',
    children: [
      {
        key: 'signature-manage',
        title: '签字管理',
        icon: 'pen-line',
        href: '../12.3-签字管理需求原型/index.html',
      },
      {
        key: 'seal-manage',
        title: '签章管理',
        icon: 'stamp',
        href: '../12.3-签字管理需求原型/seal.html',
      },
    ],
  },
  {
    key: 'req-customer-20261207',
    title: '12.7 客户管理需求原型',
    icon: 'users',
    children: [
      {
        key: 'customer-group',
        title: '客户管理',
        icon: 'contact-round',
        children: [
          {
            key: 'customer-units',
            title: '委托单位管理',
            icon: 'building-2',
            href: '../12.7-客户管理需求原型/customer-units.html',
          },
          {
            key: 'supplier-units',
            title: '供应商单位管理',
            icon: 'truck',
            href: '../12.7-客户管理需求原型/supplier-units.html',
          },
        ],
      },
    ],
  },
  {
    key: 'req-sampling-20261207',
    title: '12.7 采样样品登记需求原型',
    icon: 'flask-conical',
    children: [
      {
        key: 'sampling-group',
        title: '采样管理',
        icon: 'clipboard-list',
        children: [
          {
            key: 'sampling-samples',
            title: '采样样品登记',
            icon: 'clipboard-list',
            href: '../12.7-采样样品登记需求原型/sampling-samples.html',
            badge: '4',
            badgeKey: 'sampling-pending',
          },
          {
            key: 'sampling-points',
            title: '采样点管理',
            icon: 'map-pin',
            href: '../12.7-采样样品登记需求原型/sampling-points.html',
          },
          {
            key: 'sampling-templates',
            title: '登记模板管理',
            icon: 'file-sliders',
            href: '../12.7-采样样品登记需求原型/sampling-templates.html',
          },
        ],
      },
    ],
  },
];
