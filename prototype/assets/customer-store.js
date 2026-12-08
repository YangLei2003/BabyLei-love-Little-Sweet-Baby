(function () {
  'use strict';

  var STORE_KEY = 'jplims_customer_prototype_v1';

  var seed = {
    customers: [
      {
        id: 'cu-1',
        name: '华东检测技术有限公司',
        creditCode: '91310115MA1K4X2L8Q',
        unitType: '国企',
        regAddress: '上海市浦东新区张江路 88 号 3 幢',
        officeAddress: '上海市浦东新区张江路 88 号研发中心 5 楼',
        remark: '重点委托单位，合同回款正常。',
        status: 'normal',
        registeredBy: '李四',
        registeredAt: '2026-12-05 09:18',
        delegationCount: 2,
        contacts: [
          {
            id: 'ct-1a',
            name: '张伟',
            title: '采购经理',
            phone: '13800138001',
            email: 'zhangwei@huadong-lab.cn',
            primary: true,
          },
          {
            id: 'ct-1b',
            name: '李娜',
            title: '技术负责人',
            phone: '13900139002',
            email: 'lina@huadong-lab.cn',
            primary: false,
          },
        ],
        attachments: [
          {
            id: 'ca-1',
            name: '营业执照.pdf',
            size: '1.2 MB',
            uploader: '李四',
            uploadedAt: '2026-12-05 09:20',
          },
          {
            id: 'ca-2',
            name: '法人授权委托书.pdf',
            size: '860 KB',
            uploader: '李四',
            uploadedAt: '2026-12-05 09:21',
          },
        ],
      },
      {
        id: 'cu-2',
        name: '苏州恒创材料有限公司',
        creditCode: '91320594MA27H6T31W',
        unitType: '民企',
        regAddress: '江苏省苏州市工业园区星湖街 218 号',
        officeAddress: '江苏省苏州市工业园区星湖街 218 号 B 座 8 楼',
        remark: '',
        status: 'normal',
        registeredBy: '张三',
        registeredAt: '2026-12-03 14:26',
        delegationCount: 0,
        contacts: [
          {
            id: 'ct-2a',
            name: '周敏',
            title: '质量经理',
            phone: '13700137003',
            email: 'zhoumin@hengchuang.cn',
            primary: true,
          },
        ],
        attachments: [
          {
            id: 'ca-3',
            name: '营业执照.pdf',
            size: '948 KB',
            uploader: '张三',
            uploadedAt: '2026-12-03 14:28',
          },
        ],
      },
      {
        id: 'cu-3',
        name: '上海远卓环境服务有限公司',
        creditCode: '91310000MA1FL9P62R',
        unitType: '外企',
        regAddress: '上海市徐汇区宜山路 700 号 C 区 2 幢',
        officeAddress: '上海市徐汇区宜山路 700 号 C 区 2 幢 6 楼',
        remark: '外资客户，联系人使用英文名。',
        status: 'normal',
        registeredBy: '李四',
        registeredAt: '2026-12-02 11:06',
        delegationCount: 0,
        contacts: [
          {
            id: 'ct-3a',
            name: '王磊',
            title: '环境业务负责人',
            phone: '13600136004',
            email: 'lei.wang@yuanzhuo.com',
            primary: true,
          },
        ],
        attachments: [],
      },
      {
        id: 'cu-4',
        name: '南京科检设备有限公司',
        creditCode: '91320115MA1N8K5J4B',
        unitType: '其他',
        regAddress: '江苏省南京市江宁区秣周东路 12 号',
        officeAddress: '江苏省南京市江宁区秣周东路 12 号 4 栋',
        remark: '历史单位，联系人待补充。',
        status: 'disabled',
        registeredBy: '王五',
        registeredAt: '2026-11-29 16:40',
        delegationCount: 1,
        contacts: [],
        attachments: [],
      },
      {
        id: 'cu-5',
        name: '杭州华测工程有限公司',
        creditCode: '91330108MA2G7H9Q6C',
        unitType: '民企',
        regAddress: '浙江省杭州市滨江区滨安路 1190 号',
        officeAddress: '浙江省杭州市滨江区滨安路 1190 号 2 号楼',
        remark: '多联系人单位，主联系人为吴昊。',
        status: 'normal',
        registeredBy: '张三',
        registeredAt: '2026-11-26 10:12',
        delegationCount: 3,
        contacts: [
          {
            id: 'ct-5a',
            name: '吴昊',
            title: '项目总监',
            phone: '13500135005',
            email: 'wuhao@huace-eng.cn',
            primary: true,
          },
          {
            id: 'ct-5b',
            name: '陈晨',
            title: '商务专员',
            phone: '15800158006',
            email: 'chenchen@huace-eng.cn',
            primary: false,
          },
        ],
        attachments: [
          {
            id: 'ca-4',
            name: '营业执照.pdf',
            size: '1.4 MB',
            uploader: '张三',
            uploadedAt: '2026-11-26 10:16',
          },
        ],
      },
      {
        id: 'cu-6',
        name: '无锡立德生物科技有限公司',
        creditCode: '91320214MA1Y3U8E2T',
        unitType: '国企',
        regAddress: '江苏省无锡市新吴区菱湖大道 200 号',
        officeAddress: '江苏省无锡市新吴区菱湖大道 200 号 D2 栋',
        remark: '',
        status: 'normal',
        registeredBy: '李四',
        registeredAt: '2026-11-20 09:34',
        delegationCount: 0,
        contacts: [
          {
            id: 'ct-6a',
            name: '孙悦',
            title: '研发主管',
            phone: '18900189007',
            email: 'sunyue@lide-bio.cn',
            primary: true,
          },
        ],
        attachments: [],
      },
      {
        id: 'cu-7',
        name: '安徽众合检测有限公司',
        creditCode: '91340100MA2R6K9P3H',
        unitType: '其他',
        regAddress: '安徽省合肥市高新区创新大道 2800 号',
        officeAddress: '安徽省合肥市高新区创新大道 2800 号二期 3 楼',
        remark: '跨省客户，合同以框架协议为主。',
        status: 'normal',
        registeredBy: '王五',
        registeredAt: '2026-11-18 13:50',
        delegationCount: 1,
        contacts: [
          {
            id: 'ct-7a',
            name: '郑凯',
            title: '实验室主任',
            phone: '18000180008',
            email: 'zhengkai@zhonghe-test.cn',
            primary: true,
          },
        ],
        attachments: [],
      },
    ],
    contracts: [
      {
        id: 'con-1',
        customerId: 'cu-1',
        no: 'HT2026-1201-001',
        name: '2026 年度环境检测框架协议',
        type: '框架协议',
        signedAt: '2026-12-01 10:30',
        performanceStatus: '执行中',
        amount: 1280000,
        delegations: ['WT2026-1201-001', 'WT2026-1203-004'],
        attachments: [
          {
            id: 'cfa-1',
            name: '电子签章合同.pdf',
            size: '2.8 MB',
          },
          {
            id: 'cfa-2',
            name: '技术附件.pdf',
            size: '1.6 MB',
          },
        ],
        effectiveStart: '2026-12-01 00:00',
        effectiveEnd: '2027-12-01 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-2',
        customerId: 'cu-1',
        no: 'HT2026-1128-006',
        name: '废水在线监测补充协议',
        type: '补充协议',
        signedAt: '2026-11-28 09:40',
        performanceStatus: '执行中',
        amount: 680000,
        delegations: ['WT2026-1129-003'],
        attachments: [
          {
            id: 'cfa-3',
            name: '补充协议签章件.pdf',
            size: '1.1 MB',
          },
        ],
        effectiveStart: '2026-11-28 00:00',
        effectiveEnd: '2027-09-30 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-3',
        customerId: 'cu-1',
        no: 'HT2025-0920-011',
        name: '实验室耗材年度采购合同',
        type: '单次委托',
        signedAt: '2025-09-20 14:00',
        performanceStatus: '已到期',
        amount: 356000,
        delegations: ['WT2025-0921-001'],
        attachments: [],
        effectiveStart: '2025-09-20 00:00',
        effectiveEnd: '2026-09-19 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-4',
        customerId: 'cu-2',
        no: 'HT2026-1105-002',
        name: '食品包装材料检测合同',
        type: '单次委托',
        signedAt: '2026-11-05 11:20',
        performanceStatus: '--',
        amount: 82000,
        delegations: [],
        attachments: [],
        effectiveStart: '',
        effectiveEnd: '',
        approvalStatus: '待签章上传',
      },
      {
        id: 'con-5',
        customerId: 'cu-4',
        no: 'HT2026-1028-009',
        name: '设备计量校准服务合同',
        type: '其他',
        signedAt: '2026-10-28 10:00',
        performanceStatus: '--',
        amount: 24000,
        delegations: [],
        attachments: [],
        effectiveStart: '',
        effectiveEnd: '',
        approvalStatus: '待修改',
      },
      {
        id: 'con-6',
        customerId: 'cu-5',
        no: 'HT2026-1110-012',
        name: '岩土工程检测框架协议',
        type: '框架协议',
        signedAt: '2026-11-10 15:30',
        performanceStatus: '执行中',
        amount: 2480000,
        delegations: ['WT2026-1111-002', 'WT2026-1115-008'],
        attachments: [
          {
            id: 'cfa-4',
            name: '岩土框架协议签章件.pdf',
            size: '3.2 MB',
          },
        ],
        effectiveStart: '2026-11-10 00:00',
        effectiveEnd: '2027-11-10 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-7',
        customerId: 'cu-5',
        no: 'HT2026-0908-003',
        name: '桥梁检测年度合同',
        type: '单次委托',
        signedAt: '2026-09-08 09:20',
        performanceStatus: '执行中',
        amount: 960000,
        delegations: ['WT2026-0909-005'],
        attachments: [
          {
            id: 'cfa-5',
            name: '桥梁检测合同.pdf',
            size: '1.7 MB',
          },
        ],
        effectiveStart: '2026-09-08 00:00',
        effectiveEnd: '2027-09-07 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-8',
        customerId: 'cu-5',
        no: 'HT2025-1230-017',
        name: '钢结构无损检测合同',
        type: '单次委托',
        signedAt: '2025-12-30 16:10',
        performanceStatus: '未生效',
        amount: 420000,
        delegations: [],
        attachments: [],
        effectiveStart: '2027-01-01 00:00',
        effectiveEnd: '2027-12-31 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-9',
        customerId: 'cu-5',
        no: 'HT2026-0715-021',
        name: '装饰材料复检服务协议',
        type: '补充协议',
        signedAt: '2026-07-15 10:05',
        performanceStatus: '执行中',
        amount: 186500,
        delegations: ['WT2026-0716-003'],
        attachments: [],
        effectiveStart: '2026-07-15 00:00',
        effectiveEnd: '2027-07-14 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-10',
        customerId: 'cu-7',
        no: 'HT2026-1102-004',
        name: '建筑材料抽检框架协议',
        type: '框架协议',
        signedAt: '2026-11-02 09:15',
        performanceStatus: '执行中',
        amount: 740000,
        delegations: ['WT2026-1103-001'],
        attachments: [],
        effectiveStart: '2026-11-02 00:00',
        effectiveEnd: '2027-11-01 00:00',
        approvalStatus: '已转委托',
      },
      {
        id: 'con-11',
        customerId: 'cu-7',
        no: 'HT2026-0603-018',
        name: '室内空气检测服务合同',
        type: '单次委托',
        signedAt: '2026-06-03 13:30',
        performanceStatus: '已到期',
        amount: 98000,
        delegations: [],
        attachments: [],
        effectiveStart: '2026-06-03 00:00',
        effectiveEnd: '2026-10-31 00:00',
        approvalStatus: '已转委托',
      },
    ],
    wechatIdentities: [
      {
        id: 'wx-1',
        customerName: '张伟',
        customerId: 'cu-1',
        unitId: 'cu-1',
        unitName: '华东检测技术有限公司',
        openId: 'oX3kL9d2aQ7mNvB1cR8sT4uW',
        appId: 'wx9d6c4f2a1b8e7c3',
        phone: '13800138001',
        status: '已绑定',
        lastLogin: '2026-12-06 16:20',
        boundAt: '2026-11-20 09:30',
      },
      {
        id: 'wx-2',
        customerName: '周敏',
        customerId: 'cu-2',
        unitId: 'cu-2',
        unitName: '苏州恒创材料有限公司',
        openId: 'oP8mR2t6yH4nJ7kL9aB1cD3e',
        appId: 'wx9d6c4f2a1b8e7c3',
        phone: '13700137003',
        status: '已绑定',
        lastLogin: '2026-12-05 11:42',
        boundAt: '2026-11-25 15:10',
      },
      {
        id: 'wx-3',
        customerName: '王磊',
        customerId: 'cu-3',
        unitId: 'cu-3',
        unitName: '上海远卓环境服务有限公司',
        openId: 'oQ6vB8nM1cX4zA7sD9fG2hJ5',
        appId: 'wx9d6c4f2a1b8e7c3',
        phone: '13600136004',
        status: '未绑定',
        lastLogin: '2026-11-28 08:16',
        boundAt: '2026-11-10 10:00',
      },
      {
        id: 'wx-4',
        customerName: '郑凯',
        customerId: 'cu-7',
        unitId: 'cu-7',
        unitName: '安徽众合检测有限公司',
        openId: 'oL2kP5d8fR1tY6uI3oA9sD4g',
        appId: 'wx9d6c4f2a1b8e7c3',
        phone: '18000180008',
        status: '已绑定',
        lastLogin: '2026-12-01 18:02',
        boundAt: '2026-11-19 09:00',
      },
    ],
    changes: [
      {
        id: 'chg-1',
        entityKind: 'customer',
        entityId: 'cu-1',
        time: '2026-12-05 15:20',
        operator: '李四',
        rows: [
          {
            object: '单位基本信息',
            field: '单位类型',
            before: '民企',
            after: '国企',
          },
          {
            object: '单位基本信息',
            field: '办公地址',
            before: '上海市浦东新区张江路 76 号 A 座',
            after: '上海市浦东新区张江路 88 号研发中心 5 楼',
          },
        ],
      },
      {
        id: 'chg-2',
        entityKind: 'customer',
        entityId: 'cu-1',
        time: '2026-11-28 09:10',
        operator: '王五',
        rows: [
          {
            object: '业务联系人',
            field: '新增联系人',
            before: '--',
            after: '李娜 / 13900139002',
          },
          {
            object: '业务联系人',
            field: '主联系人',
            before: '张伟',
            after: '张伟',
          },
        ],
      },
      {
        id: 'chg-3',
        entityKind: 'customer',
        entityId: 'cu-5',
        time: '2026-11-30 14:08',
        operator: '张三',
        rows: [
          {
            object: '业务联系人',
            field: '新增联系人',
            before: '--',
            after: '陈晨 / 15800158006',
          },
        ],
      },
      {
        id: 'chg-4',
        entityKind: 'supplier',
        entityId: 'sup-1',
        time: '2026-12-04 10:35',
        operator: '李四',
        rows: [
          {
            object: '供应商类别',
            field: '供应商类别',
            before: '仪器设备类',
            after: '仪器设备类、服务类',
          },
        ],
      },
      {
        id: 'chg-5',
        entityKind: 'supplier',
        entityId: 'sup-2',
        time: '2026-12-02 16:12',
        operator: '张三',
        rows: [
          {
            object: '供应商基本信息',
            field: '合作状态',
            before: '暂停合作',
            after: '合作中',
          },
        ],
      },
    ],
    suppliers: [
      {
        id: 'sup-1',
        code: 'GYS2026-0001',
        name: '苏州精仪实验设备有限公司',
        creditCode: '91320505MA1W7P6R2X',
        categories: ['仪器设备类', '服务类'],
        level: 'A 级',
        coopStatus: '合作中',
        systemStatus: '启用',
        contact: '陈志强',
        phone: '13600136011',
        email: 'chenzq@jingyi-lab.cn',
        remark: '主要仪器设备供应商。',
        registeredBy: '李四',
        registeredAt: '2026-12-06 10:12',
        oldSupplyType: '',
        hasReferences: true,
        files: [
          {
            id: 'sf-1',
            name: '医疗器械经营许可证.pdf',
            size: '1.1 MB',
            uploader: '李四',
            uploadedAt: '2026-12-06 10:18',
          },
          {
            id: 'sf-2',
            name: '营业执照.pdf',
            size: '960 KB',
            uploader: '李四',
            uploadedAt: '2026-12-06 10:16',
          },
        ],
      },
      {
        id: 'sup-2',
        code: 'GYS2026-0002',
        name: '上海阿拉丁生化科技股份有限公司',
        creditCode: '91310000MA1G8T4H5L',
        categories: ['试剂耗材类', '标准物质类'],
        level: 'A 级',
        coopStatus: '合作中',
        systemStatus: '启用',
        contact: '刘倩',
        phone: '13700137012',
        email: 'liuqian@aladdin-e.com',
        remark: '试剂和标准物质长期合作单位。',
        registeredBy: '张三',
        registeredAt: '2026-12-05 15:42',
        oldSupplyType: '',
        hasReferences: true,
        files: [
          {
            id: 'sf-3',
            name: '危化品经营许可证.pdf',
            size: '1.8 MB',
            uploader: '张三',
            uploadedAt: '2026-12-05 15:50',
          },
        ],
      },
      {
        id: 'sup-3',
        code: 'GYS2026-0003',
        name: '南京安环特种设备服务有限公司',
        creditCode: '91320104MA1M3C7U9E',
        categories: ['特种设备与危化品', '服务类'],
        level: 'B 级',
        coopStatus: '暂停合作',
        systemStatus: '启用',
        contact: '赵勇',
        phone: '15800158013',
        email: 'zhaoyong@anhuanservice.cn',
        remark: '特种设备维保服务供应商。',
        registeredBy: '王五',
        registeredAt: '2026-12-04 09:26',
        oldSupplyType: '',
        hasReferences: true,
        files: [
          {
            id: 'sf-4',
            name: '特种设备安装改造维修许可证.pdf',
            size: '2.2 MB',
            uploader: '王五',
            uploadedAt: '2026-12-04 09:30',
          },
        ],
      },
      {
        id: 'sup-4',
        code: 'GYS2026-0004',
        name: '杭州绿检标准物质有限公司',
        creditCode: '91330106MA2B5N8J1Q',
        categories: ['标准物质类'],
        level: 'B 级',
        coopStatus: '合作中',
        systemStatus: '启用',
        contact: '沈宁',
        phone: '18900189014',
        email: 'shenning@lvjian-rm.com',
        remark: '',
        registeredBy: '李四',
        registeredAt: '2026-12-03 13:08',
        oldSupplyType: '',
        hasReferences: false,
        files: [],
      },
      {
        id: 'sup-5',
        code: 'GYS2026-0005',
        name: '无锡实验耗材有限公司',
        creditCode: '91320213MA1K9X3U7W',
        categories: ['试剂耗材类'],
        level: 'C 级',
        coopStatus: '终止合作',
        systemStatus: '禁用',
        contact: '陆华',
        phone: '18000180015',
        email: 'luhua@wuxi-lab.com',
        remark: '合作已终止，保留历史记录。',
        registeredBy: '张三',
        registeredAt: '2026-11-30 10:54',
        oldSupplyType: '',
        hasReferences: false,
        files: [],
      },
      {
        id: 'sup-6',
        code: 'GYS2025-0018',
        name: '宁波老牌物资有限公司',
        creditCode: '91330205MA28R4L6P2',
        categories: [],
        level: 'C 级',
        coopStatus: '暂停合作',
        systemStatus: '启用',
        contact: '钱峰',
        phone: '13500135016',
        email: 'qianfeng@laopai.cn',
        remark: '历史供应商，新类别待补充。',
        registeredBy: '王五',
        registeredAt: '2026-11-27 16:20',
        oldSupplyType: '玻璃器皿、通用耗材',
        hasReferences: true,
        files: [
          {
            id: 'sf-5',
            name: '历史供应商资质.pdf',
            size: '720 KB',
            uploader: '王五',
            uploadedAt: '2025-08-18 11:20',
          },
        ],
      },
    ],
    supplies: [
      {
        id: 'suply-1',
        supplierId: 'sup-1',
        inboundNo: 'RK2026-1206-001',
        product: '电子分析天平 / BSA224S',
        batchNo: 'B20261201-A',
        quantity: 2,
        unit: '台',
        suppliedAt: '2026-12-06 10:30',
        inspection: '合格',
        qualityNote: '',
        warehouse: '设备库 A 区',
        inspector: '周涛',
        purchaseOrder: 'CG2026-1128-006',
        deliveryNote: 'SH2026-1206-02',
        conclusion: '外观、计量证书和随机附件验收通过。',
      },
      {
        id: 'suply-2',
        supplierId: 'sup-1',
        inboundNo: 'RK2026-1204-003',
        product: '移液器 / 100-1000μL',
        batchNo: 'B20261128-C',
        quantity: 8,
        unit: '支',
        suppliedAt: '2026-12-04 15:10',
        inspection: '不合格',
        qualityNote:
          '其中 1 支包装盒破裂，枪头连接处有轻微划痕，已现场退回并等待供应商补发。',
        warehouse: '设备库 A 区',
        inspector: '周涛',
        purchaseOrder: 'CG2026-1128-006',
        deliveryNote: 'SH2026-1204-01',
        conclusion: '部分数量验收不合格，已发起换货。',
      },
      {
        id: 'suply-3',
        supplierId: 'sup-1',
        inboundNo: 'RK2026-1202-005',
        product: '实验室纯水机滤芯 / 20 英寸',
        batchNo: 'B20261125-B',
        quantity: 12,
        unit: '支',
        suppliedAt: '2026-12-02 11:45',
        inspection: '合格',
        qualityNote: '',
        warehouse: '耗材库 B 区',
        inspector: '李敏',
        purchaseOrder: 'CG2026-1119-004',
        deliveryNote: 'SH2026-1202-03',
        conclusion: '数量、规格和效期均符合采购要求。',
      },
      {
        id: 'suply-4',
        supplierId: 'sup-2',
        inboundNo: 'RK2026-1205-002',
        product: '甲醇 / 色谱纯 4L',
        batchNo: 'B20261201-H',
        quantity: 20,
        unit: '瓶',
        suppliedAt: '2026-12-05 09:20',
        inspection: '合格',
        qualityNote: '',
        warehouse: '危化品库 C 区',
        inspector: '王芳',
        purchaseOrder: 'CG2026-1201-009',
        deliveryNote: 'SH2026-1205-01',
        conclusion: '标签、批次和 COA 文件齐全。',
      },
      {
        id: 'suply-5',
        supplierId: 'sup-2',
        inboundNo: 'RK2026-1201-004',
        product: '铅标准溶液 / 1000mg/L 100mL',
        batchNo: 'B20261126-P',
        quantity: 5,
        unit: '瓶',
        suppliedAt: '2026-12-01 14:36',
        inspection: '待验收',
        qualityNote: '待核对标准物质证书有效期。',
        warehouse: '标准物质库',
        inspector: '王芳',
        purchaseOrder: 'CG2026-1125-002',
        deliveryNote: 'SH2026-1201-02',
        conclusion: '待技术负责人复核证书后完成验收。',
      },
      {
        id: 'suply-6',
        supplierId: 'sup-3',
        inboundNo: 'RK2026-1129-006',
        product: '压力容器年度维保服务',
        batchNo: 'FW2026-11-29',
        quantity: 1,
        unit: '项',
        suppliedAt: '2026-11-29 16:20',
        inspection: '合格',
        qualityNote: '',
        warehouse: '特种设备台账',
        inspector: '赵宁',
        purchaseOrder: 'CG2026-1118-001',
        deliveryNote: 'FW2026-1129-01',
        conclusion: '维保记录和检测报告已归档。',
      },
      {
        id: 'suply-7',
        supplierId: 'sup-6',
        inboundNo: 'RK2026-1126-002',
        product: '玻璃量筒 / 1000mL',
        batchNo: 'B20261120-G',
        quantity: 30,
        unit: '个',
        suppliedAt: '2026-11-26 10:15',
        inspection: '合格',
        qualityNote: '',
        warehouse: '玻璃器皿库',
        inspector: '李敏',
        purchaseOrder: 'CG2026-1115-007',
        deliveryNote: 'SH2026-1126-01',
        conclusion: '抽检 5 个，刻度与容量均合格。',
      },
    ],
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
    } catch (error) {
      /* Prototype falls back to in-memory data when storage is unavailable. */
    }
    return clone(seed);
  }

  var state = loadState();

  function persist() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch (error) {
      /* The prototype remains usable without persistence. */
    }
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      }[ch];
    });
  }

  function pad(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function nowString() {
    var date = new Date();
    return (
      date.getFullYear() +
      '-' +
      pad(date.getMonth() + 1) +
      '-' +
      pad(date.getDate()) +
      ' ' +
      pad(date.getHours()) +
      ':' +
      pad(date.getMinutes())
    );
  }

  function uid(prefix) {
    return (
      prefix +
      '-' +
      Date.now().toString(36) +
      '-' +
      Math.random().toString(36).slice(2, 6)
    );
  }

  function formatMoney(value) {
    if (value == null || value === '') {
      return '--';
    }
    return Number(value)
      .toFixed(2)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) {
      return bytes + ' B';
    }
    if (bytes < 1024 * 1024) {
      return Math.round(bytes / 1024) + ' KB';
    }
    return (bytes / 1024 / 1024).toFixed(1) + ' MB';
  }

  function customerById(id) {
    for (var i = 0; i < state.customers.length; i += 1) {
      if (state.customers[i].id === id) {
        return state.customers[i];
      }
    }
    return null;
  }

  function supplierById(id) {
    for (var i = 0; i < state.suppliers.length; i += 1) {
      if (state.suppliers[i].id === id) {
        return state.suppliers[i];
      }
    }
    return null;
  }

  function contractsForCustomer(id) {
    return state.contracts.filter(function (contract) {
      return contract.customerId === id;
    });
  }

  function suppliesForSupplier(id) {
    return state.supplies
      .filter(function (supply) {
        return supply.supplierId === id;
      })
      .sort(function (a, b) {
        return b.suppliedAt.localeCompare(a.suppliedAt);
      });
  }

  function changesFor(kind, id) {
    return state.changes
      .filter(function (group) {
        return group.entityKind === kind && group.entityId === id;
      })
      .sort(function (a, b) {
        return b.time.localeCompare(a.time);
      });
  }

  function addChange(kind, id, rows, operator) {
    var meaningful = (rows || []).filter(function (row) {
      return row && String(row.before) !== String(row.after);
    });
    if (!meaningful.length) {
      return null;
    }
    var group = {
      id: uid('chg'),
      entityKind: kind,
      entityId: id,
      time: nowString(),
      operator: operator || '管理员',
      rows: meaningful,
    };
    state.changes.push(group);
    return group;
  }

  function copyText(text) {
    var value = String(text == null ? '' : text);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(value);
    }
    return new Promise(function (resolve, reject) {
      var area = document.createElement('textarea');
      area.value = value;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-1000px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      try {
        var ok = document.execCommand('copy');
        area.remove();
        if (ok) {
          resolve();
        } else {
          reject(new Error('copy failed'));
        }
      } catch (error) {
        area.remove();
        reject(error);
      }
    });
  }

  function bindCopy() {
    document.addEventListener('dblclick', function (event) {
      var target = event.target.closest('[data-copy]');
      if (!target) {
        return;
      }
      event.preventDefault();
      var copiedValue = target.getAttribute('data-copy');
      var fillValue = target.getAttribute('data-copy-fill') || copiedValue;
      var fillTargetId = target.getAttribute('data-copy-target');
      var fillTarget = fillTargetId
        ? document.getElementById(fillTargetId)
        : null;
      if (fillTarget) {
        fillTarget.value = fillValue;
        fillTarget.dispatchEvent(new Event('input', { bubbles: true }));
      }
      copyText(copiedValue)
        .then(function () {
          if (window.ProtoUI) {
            ProtoUI.toast(
              fillTarget ? '已复制并填入对应筛选框' : '已复制',
            );
          }
        })
        .catch(function () {
          if (window.ProtoUI) {
            ProtoUI.toast('复制失败，请重试');
          }
        });
    });
  }

  function statusTag(value, tone) {
    return (
      '<span class="status-tag tone-' +
      escapeHtml(tone || 'neutral') +
      '">' +
      escapeHtml(value) +
      '</span>'
    );
  }

  function saveListState(key, value) {
    try {
      sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* Optional enhancement only. */
    }
  }

  function loadListState(key) {
    try {
      var raw = sessionStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (error) {
      return null;
    }
  }

  function exportCsv(filename, headers, rows) {
    function cell(value) {
      return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"';
    }
    var content =
      '\ufeff' +
      [headers.map(cell).join(',')]
        .concat(
          (rows || []).map(function (row) {
            return row.map(cell).join(',');
          }),
        )
        .join('\r\n');
    var blob = new Blob([content], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
  }

  var fileModalHtml =
    '<div class="modal-overlay" id="customer-file-list-modal">' +
    '<div class="modal modal-lg" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h3 id="customer-file-list-title">附件列表</h3>' +
    '<button type="button" class="modal-close" data-close aria-label="关闭">×</button></div>' +
    '<div class="modal-body">' +
    '<div class="file-list-table-wrap">' +
    '<table class="file-list-table"><thead><tr><th>序号</th><th>文件名</th><th>大小</th><th>上传人</th><th>上传时间</th><th>操作</th></tr></thead>' +
    '<tbody id="customer-file-list-body"></tbody></table>' +
    '</div>' +
    '</div>' +
    '<div class="modal-foot"><button type="button" class="btn btn-default" data-close>关闭</button></div>' +
    '</div></div>' +
    '<div class="modal-overlay" id="customer-file-info-modal">' +
    '<div class="modal modal-md" role="dialog" aria-modal="true">' +
    '<div class="modal-head"><h3>文件预览</h3>' +
    '<button type="button" class="modal-close" data-close aria-label="关闭">×</button></div>' +
    '<div class="modal-body info-modal-body">' +
    '<div class="info-modal-file">' +
    '<div class="file-icon-large" id="customer-file-icon">PDF</div>' +
    '<div><div class="cell-main" id="customer-file-name">--</div>' +
    '<div class="info-modal-file-meta" id="customer-file-meta">--</div></div>' +
    '</div>' +
    '<p class="info-modal-note">当前为需求原型，文件内容以占位信息展示；下载操作会生成一个用于演示的文本文件。</p>' +
    '</div>' +
    '<div class="modal-foot">' +
    '<button type="button" class="btn btn-default" data-close>关闭</button>' +
    '<button type="button" class="btn btn-primary" id="customer-file-download">下载演示文件</button>' +
    '</div></div></div>';

  document.body.insertAdjacentHTML('beforeend', fileModalHtml);

  var activeFile = null;
  var fileDownloadContext = '';

  function fileExtension(name) {
    var match = String(name || '').match(/\.([^.]+)$/);
    return match ? match[1].toUpperCase() : 'FILE';
  }

  function showFileInfo(file, context) {
    activeFile = file;
    fileDownloadContext = context || '';
    document.getElementById('customer-file-icon').textContent = fileExtension(
      file.name,
    );
    document.getElementById('customer-file-name').textContent = file.name;
    document.getElementById('customer-file-meta').textContent =
      [file.size || '--', file.uploader || '', file.uploadedAt || '']
        .filter(Boolean)
        .join(' · ') || '--';
    if (window.ProtoUI) {
      ProtoUI.openModal('customer-file-info-modal');
    }
  }

  function downloadFile(file) {
    var fileName = String((file && file.name) || '原型附件.txt').replace(
      /[\\/:*?"<>|]/g,
      '_',
    );
    var content =
      '极沛 LIMS 客户管理需求原型\n\n文件：' +
      ((file && file.name) || fileName) +
      '\n说明：用于演示文件下载交互，不代表真实业务文件。\n';
    var blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = /\.txt$/i.test(fileName) ? fileName : fileName + '.txt';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 1000);
    if (window.ProtoUI) {
      ProtoUI.toast('已开始下载演示文件');
    }
  }

  function showFileList(title, files, context) {
    var list = (files || []).slice();
    activeFile = null;
    fileDownloadContext = context || title || '';
    document.getElementById('customer-file-list-title').textContent =
      title || '附件列表';
    var body = document.getElementById('customer-file-list-body');
    if (!list.length) {
      body.innerHTML =
        '<tr><td colspan="6" class="table-empty-inline">暂无附件</td></tr>';
    } else {
      body.innerHTML = list
        .map(function (file, index) {
          return (
            '<tr>' +
            '<td class="center-cell">' +
            (index + 1) +
            '</td>' +
            '<td><span class="file-name-text"><svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/></svg>' +
            escapeHtml(file.name) +
            '</span></td>' +
            '<td class="nowrap">' +
            escapeHtml(file.size || '--') +
            '</td>' +
            '<td class="nowrap">' +
            escapeHtml(file.uploader || '--') +
            '</td>' +
            '<td class="nowrap">' +
            escapeHtml(file.uploadedAt || '--') +
            '</td>' +
            '<td><div class="file-actions"><button type="button" class="link-btn" data-file-preview="' +
            index +
            '">预览</button><button type="button" class="link-btn" data-file-download="' +
            index +
            '">下载</button></div></td>' +
            '</tr>'
          );
        })
        .join('');
    }
    var tbody = document.getElementById('customer-file-list-body');
    tbody.onclick = function (event) {
      var preview = event.target.closest('[data-file-preview]');
      if (preview) {
        var previewFile = list[Number(preview.getAttribute('data-file-preview'))];
        if (previewFile) {
          showFileInfo(previewFile, context);
        }
        return;
      }
      var download = event.target.closest('[data-file-download]');
      if (download) {
        var downloadTarget = list[Number(download.getAttribute('data-file-download'))];
        if (downloadTarget) {
          downloadFile(downloadTarget);
        }
      }
    };
    if (window.ProtoUI) {
      ProtoUI.openModal('customer-file-list-modal');
    }
  }

  document
    .getElementById('customer-file-download')
    .addEventListener('click', function () {
      if (activeFile) {
        downloadFile(activeFile);
      }
    });

  window.CustomerStore = {
    state: state,
    persist: persist,
    now: nowString,
    uid: uid,
    escape: escapeHtml,
    money: formatMoney,
    fileSize: formatFileSize,
    customerById: customerById,
    supplierById: supplierById,
    contractsForCustomer: contractsForCustomer,
    suppliesForSupplier: suppliesForSupplier,
    changesFor: changesFor,
    addChange: addChange,
    bindCopy: bindCopy,
    statusTag: statusTag,
    saveListState: saveListState,
    loadListState: loadListState,
    showFileList: showFileList,
    showFileInfo: showFileInfo,
    downloadFile: downloadFile,
    exportCsv: exportCsv,
    reset: function () {
      state = clone(seed);
      window.CustomerStore.state = state;
      persist();
    },
  };
})();
