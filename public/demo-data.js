/* 脑梗死工作台 v0.2.0 演示数据（全部为虚构合成示例，非真实病例，不用于临床决策） */
window.DEMO_DATA = {
  TODAY: '2026-12-02',
  EMERGENCY_HOSPITAL_GROUPS: [
    { key: 'stroke_ivt', label: '静脉溶栓卒中中心组（4.5h 绿道）' },
    { key: 'stroke_evt', label: '机械取栓高级卒中中心组（6–24h LVO）' },
    { key: 'stroke_unit', label: '卒中单元与稳态监护组' },
    { key: 'stroke_neurosurg', label: '神经外科与降颅压减压组（NICU）' }
  ],
  INTERVENTION_PATHWAYS: [
    {
      key: 'ivt_45h',
      badge: '黄金窗 · ≤4.5h',
      title: '静脉溶栓 rt-PA / TNK（4.5h 窗）路径',
      subtitle: '发病或最后正常时间（LKW）4.5 小时内，急诊头颅 CT 排除颅内出血后由卒中团队评估静脉溶栓',
      linkedGroup: 'stroke_ivt',
      reminders: [
        '优先记录“最后一次看起来正常的时间（LKW）”，醒后卒中记入睡前最后正常时刻，切勿猜测。',
        '院前及候诊期间切勿自行喂水、喂药或口服降压药，防止吞咽呛咳及脑灌注骤降。',
        '携带正在服用的抗凝药（华法林、利伐沙班、达比加群等）与抗板药药盒及最近一次服药时间给急诊医生核对。'
      ],
      doctorQuestions: [
        '按当前最后正常时间（LKW）与急诊头颅 CT 结果，本例是否处于静脉溶栓评估时间窗内？',
        '当前血压、血糖与近期抗凝/手术病史中，有哪些需要在溶栓前先处理或重点核对的条目？',
        '若溶栓启动，院内 DNT 流程及溶栓后 24 小时神经功能与头颅复查安排是什么？'
      ],
      dims: {
        windowRule: '发病/最后正常时间 ≤4.5h（指南亦记载特定影像错配筛选下的扩展窗评估，由卒中团队判断）',
        imagingReq: '急诊平扫头颅 CT 优先排除颅内出血；扩展窗或醒后卒中按医院条件补充多模态 CT/MRI 灌注或 DWI-FLAIR',
        contraindication: '严查颅内出血史、近 3 个月重大头外伤/卒中、近 48h 抗凝药物（尤其 INR/DOAC 末次服药时间）、近期大手术或活动性出血',
        bpVital: '指南记载静脉溶栓前常规核对血压上限 185/110 mmHg，溶栓后维持 <180/105 mmHg；核对指尖血糖排除低血糖模拟卒中',
        handoffKey: '首句报清 LKW 精确时间、BE-FAST 突发体征、抗凝/抗板药清单及直系家属签署知情同意联系方式',
        followupWatch: '溶栓后 24h 密切观察意识变化、新发剧烈头痛/呕吐、血压波动及牙龈/消化道出血征象，复查头颅影像前暂缓常规抗栓启动'
      }
    },
    {
      key: 'evt_6_24h',
      badge: '大血管闭塞 · 6–24h',
      title: '血管内机械取栓 EVT（6–24h 窗）路径',
      subtitle: '疑似前循环或后循环大血管闭塞（LVO），经 CTA/CTP 或 MRI 灌注筛选后评估血管内取栓',
      linkedGroup: 'stroke_evt',
      reminders: [
        '即使超过 4.5 小时甚至发病达 6–24 小时，仍不可自行判断“过窗”，大血管闭塞患者仍有机会接受取栓筛选。',
        '拨打 120 时主动询问附近具备 24 小时急诊 CTA/CTP 及全天神经介入取栓能力的高级卒中中心。',
        '配合急诊团队尽快完成静脉通道建立与造影前肾功能/造影剂过敏史告知，缩短院内转运耗时。'
      ],
      doctorQuestions: [
        '头颈部 CTA/CTP 影像是否提示颅内大血管闭塞？核心梗死与缺血半暗带比例是否满足取栓筛选条件？',
        '若本地医院已启动静脉溶栓，是否需要桥接取栓或启动绿道转诊至高级卒中中心？',
        '取栓术后血管再通情况、穿刺部位护理以及术后血压控制目标区间是多少？'
      ],
      dims: {
        windowRule: '前循环大血管闭塞常规 6h 内评估；经多模态影像筛选符合条件者可扩展至发病 6–24h 评估机械取栓',
        imagingReq: '平扫 CT 排除出血 + 头颈 CTA 明确大血管闭塞（ICA/M1/基底动脉等）+ 6–24h 窗通常需 CTP/MRI 灌注评估半暗带',
        contraindication: '核对严重造影剂过敏、肾功能不全、严重凝血障碍、动脉穿刺路径禁忌及已存在大面积不可逆核心梗死伴出血转化',
        bpVital: '取栓前按卒中团队方案维持合理脑灌注压；血管成功再通后遵医嘱避免血压骤升引发高灌注出血转化',
        handoffKey: '交接既往外院 CT/CTA 光盘或云影像二维码、是否已用静脉溶栓药物及时间、肾功能与造影剂过敏史',
        followupWatch: '术后重点监测股动脉/桡动脉穿刺点渗血或血肿、远端足背动脉搏动、意识与肢体肌力变化及 24h 头颅 CT 复查'
      }
    },
    {
      key: 'stroke_unit',
      badge: '稳态监护 · 急性/亚急性期',
      title: '卒中单元血压 / 抗板 / 吞咽筛查稳态路径',
      subtitle: '卒中单元多学科规范管理：允许性高血压边界、抗栓原话核对、吞咽功能筛查与早期床旁康复',
      linkedGroup: 'stroke_unit',
      reminders: [
        '未完成正式床旁吞咽功能筛查（如洼田饮水试验）前，严格禁经口饮水、进食或喂服口服药，防止吸入性肺炎。',
        '急性期未溶栓患者的血压管理遵循指南“允许性高血压”口径，切勿家属自行加服短效降压药快速降压。',
        '按日记录偏瘫侧肌力变化、体温、饮水呛咳及大小便情况，便于查房时向神经内科团队准确反馈。'
      ],
      doctorQuestions: [
        '患者当前是否已完成床旁吞咽评估？经口进食/饮水或鼻饲管喂养的具体安全要求是什么？',
        '结合本次梗死病因分型与出血评估，抗血小板或抗凝方案、他汀与血糖/血压目标区间以哪份医嘱原话为准？',
        '生命体征平稳后，何时启动床旁体位摆放、肢体被动/主动康复及言语吞咽训练？'
      ],
      dims: {
        windowRule: '贯穿急性期入院至亚急性期出院全过程（通常覆盖起病后 24h 至数周二级预防衔接）',
        imagingReq: '头颅 MRI/DWI 明确新发梗死灶范围，颈动脉超声/TCD、心电图/动态心电图及心脏超声排查心源性栓塞与动脉粥样硬化病因',
        contraindication: '未通过吞咽筛查严禁经口进食水；存在消化道出血或出血转化时由主诊医生重新核对抗栓方案',
        bpVital: '未溶栓者指南常规在血压 ≥220/120 mmHg 等情形下由医生谨慎控压；血糖维持平稳区间，警惕发热加重脑缺血',
        handoffKey: '整理出院/住院期间全部化验（血脂 LDL-C、HbA1c、凝血、肝肾功）、心电图房颤记录与二级预防医嘱原话',
        followupWatch: '预防深静脉血栓（DVT）、吸入性肺炎、压疮及跌倒；记录吞咽评分、血压日志与复诊检验周期'
      }
    },
    {
      key: 'decompress_icu',
      badge: '红线危重 · 脑疝防线',
      title: '大面积脑梗降颅压 / 去骨瓣减压路径',
      subtitle: '大脑中动脉大面积梗死或小脑大面积梗死伴进行性脑水肿、意识下降时的 NICU 降颅压与神经外科减压路径',
      linkedGroup: 'stroke_neurosurg',
      reminders: [
        '大面积脑梗死发病后第 2–5 天为脑水肿高峰期，若出现嗜睡加重、叫不醒、瞳孔不等大或呼吸节律异常，须立刻呼叫医生/进入 NICU。',
        '抬高床头 30° 保持头颈中立位，避免剧烈咳嗽、用力排便或情绪激动诱发颅内压骤升。',
        '若神经外科提示需评估早期去骨瓣减压（多在发病 48 小时内评估），请直系家属保持 24 小时通讯畅通。'
      ],
      doctorQuestions: [
        '最新头颅 CT 是否出现明显脑水肿、中线移位或脑室受压？目前是否处于水肿高峰警戒窗？',
        '若药物降颅压反应有限，本例是否具备早期去骨瓣减压（或小脑减压）的神经外科指征与最佳时机窗口？',
        'NICU 监护期间，家属需要重点了解哪些生命体征、电解质/肾功及后续颅骨修补随访节点？'
      ],
      dims: {
        windowRule: '重点警戒发病后 24–120h 脑水肿高峰；指南记载恶性大脑中动脉梗死去骨瓣减压常于起病 ≤48h 内多学科评估',
        imagingReq: '动态复查头颅 CT 观察低密度灶体积、占位效应、中线移位毫米数及环池/脑干受压征象',
        contraindication: '严查凝血功能严重异常、不可逆脑干衰竭或严重多器官功能障碍；渗透性脱水药物须严密核对血钠、渗透压与肾功能',
        bpVital: 'NICU 持续监护意识（GCS）、双侧瞳孔对光反射、血压、血氧、血钠/血浆渗透压与出入量平衡',
        handoffKey: '明确起病精确时刻、历次头颅 CT 中线移位演变、已用脱水降颅压药物及家属手术沟通意愿',
        followupWatch: '术后监护减压窗张力、颅内感染/脑积水征象、气道与营养支持，稳定后衔接重症康复与颅骨修补评估'
      }
    }
  ],
  METRIC_DEFS: [
    { key: 'NIHSS_SCORE', title: 'NIHSS 神经缺损分', unit: '分', refText: '0–42 分；用于记录神经功能缺损程度（由医生/卒中团队评估原话照录）', color: '#a3232d', dec: 0 },
    { key: 'SBP_MMHG', title: '收缩压 (SBP)', unit: 'mmHg', refText: '溶栓前阈值参考 <185 mmHg；长期二级预防目标以主诊医生医嘱为准', color: '#c4414b', dec: 0 },
    { key: 'DBP_MMHG', title: '舒张压 (DBP)', unit: 'mmHg', refText: '溶栓前阈值参考 <110 mmHg；避免急性期自行大幅骤降', color: '#3b5978', dec: 0 },
    { key: 'GLUCOSE_MMOL', title: '指尖/静脉血糖', unit: 'mmol/L', refText: '急诊优先排除低血糖（<2.8 mmol/L）模拟卒中；高血糖记录供医生控糖', color: '#9c6510', dec: 1 },
    { key: 'LDL_C', title: '低密度脂蛋白 LDL-C', unit: 'mmol/L', refText: '动脉粥样硬化性卒中二级预防核心复查指标（目标值以医生医嘱为准）', color: '#1f6a50', dec: 2 },
    { key: 'HBA1C', title: '糖化血红蛋白 HbA1c', unit: '%', refText: '反映近 2–3 个月平均血糖水平，用于卒中二级预防随访记录', color: '#6d5aa6', dec: 1 },
    { key: 'INR_VAL', title: '凝血 INR', unit: '', refText: '服用华法林者核心核对值；溶栓/取栓急诊交接必查', color: '#2b6cb0', dec: 2 },
    { key: 'MRS_SCORE', title: 'mRS 功能恢复评分', unit: '级', refText: '0–6 级；记录出院及 90 天随访生活自理功能状态', color: '#2d7d6b', dec: 0 }
  ],
  profiles: [
    {
      id: 'demo-limited-001',
      displayLabel: '合成示例 A · 资料较少',
      subjectRole: 'self',
      ageYears: 62,
      isDemo: true,
      summaryTag: '62岁 · 突发右侧肢体无力与言语含混 · 疑似急性缺血性卒中院前交接示例（合成）',
      lkwText: '2026-10-01 08:30（距评估约 2.5 小时 · 家属目击）',
      discoveredText: '2026-10-01 09:05（晨起买菜返家后突发口角歪斜、右手持物脱落）',
      imagingVerbatim: '【头颅平扫 CT 原话（合成 2026-10-01）】脑实质未见明显高密度出血灶，左侧基底节区可见可疑低密度影，建议结合 MRI 及临床进一步评估。',
      historyVerbatim: '高血压病史 8 年，平素不规律测血压；否认糖尿病及房颤病史；否认脑出血、消化道出血及近 3 个月外伤/手术史。',
      actionPlan: '【卒中绿道交接与复诊提示原话（合成）】1）如再次出现突发口角歪斜、单侧肢体麻木无力、说话含混或视物重影，立即拨打 120 呼救并携带本接手卡直奔已核实 24h 溶栓/取栓能力的首选卒中中心；2）院前切勿自行口服降压药或喂水；3）出院后按神经内科医嘱规律记录晨起血压、血糖及复诊化验原件。',
      meds: [
        { name: '氨氯地平片（既往降压药 · 原话记录）', schedule: '5 mg 口服 qd（发病前在用，急性期是否继续遵急诊医生医嘱）', since: '2024-05-01', note: '未服用华法林/新型口服抗凝药' }
      ],
      metrics: [
        { metricKey: 'NIHSS_SCORE', date: '2026-10-01', value: 6, unit: '分', note: '急诊初评（合成）' },
        { metricKey: 'NIHSS_SCORE', date: '2026-10-03', value: 4, unit: '分', note: '卒中单元复评（合成）' },
        { metricKey: 'NIHSS_SCORE', date: '2026-10-07', value: 3, unit: '分', note: '病房随访（合成）' },
        { metricKey: 'NIHSS_SCORE', date: '2026-10-12', value: 2, unit: '分', note: '出院前复评（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-10-01', value: 168, unit: 'mmHg', note: '急诊首测（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-10-03', value: 158, unit: 'mmHg', note: '住院第 3 天（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-10-07', value: 142, unit: 'mmHg', note: '降压调整后（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-10-12', value: 136, unit: 'mmHg', note: '出院随访（合成）' },
        { metricKey: 'DBP_MMHG', date: '2026-10-01', value: 94, unit: 'mmHg', note: '急诊首测（合成）' },
        { metricKey: 'DBP_MMHG', date: '2026-10-03', value: 92, unit: 'mmHg', note: '住院第 3 天（合成）' },
        { metricKey: 'DBP_MMHG', date: '2026-10-07', value: 86, unit: 'mmHg', note: '病房随访（合成）' },
        { metricKey: 'DBP_MMHG', date: '2026-10-12', value: 82, unit: 'mmHg', note: '出院随访（合成）' },
        { metricKey: 'GLUCOSE_MMOL', date: '2026-10-01', value: 7.4, unit: 'mmol/L', note: '急诊指尖血糖（合成）' },
        { metricKey: 'GLUCOSE_MMOL', date: '2026-10-03', value: 8.1, unit: 'mmol/L', note: '应激期波动（合成）' },
        { metricKey: 'GLUCOSE_MMOL', date: '2026-10-07', value: 6.7, unit: 'mmol/L', note: '病房复测（合成）' },
        { metricKey: 'GLUCOSE_MMOL', date: '2026-10-12', value: 6.1, unit: 'mmol/L', note: '空腹复查（合成）' },
        { metricKey: 'LDL_C', date: '2026-10-02', value: 3.45, unit: 'mmol/L', note: '入院血脂（合成）' },
        { metricKey: 'LDL_C', date: '2026-11-05', value: 1.85, unit: 'mmol/L', note: '1 月复查（合成）' },
        { metricKey: 'HBA1C', date: '2026-10-02', value: 6.0, unit: '%', note: '入院筛查（合成）' },
        { metricKey: 'INR_VAL', date: '2026-10-01', value: 1.02, unit: '', note: '急诊凝血（合成）' },
        { metricKey: 'MRS_SCORE', date: '2026-10-12', value: 1, unit: '级', note: '出院功能记录（合成）' }
      ],
      scoreInputs: {
        date: '2026-10-01',
        lkwHours: '2.5',
        sbp: '168',
        dbp: '94',
        glucose: '7.4',
        befastBalance: '0',
        befastEye: '0',
        befastFace: '1',
        befastArm: '1',
        befastSpeech: '1',
        nihssLoc: '0',
        nihssGazeVisual: '1',
        nihssFacial: '1',
        nihssArm: '2',
        nihssLeg: '1',
        nihssAtaxiaSensory: '0',
        nihssLangNeglect: '1',
        anticoagRecent: '0',
        bleedingHistory: '0',
        recentSurgery: '0',
        voiceNote: ''
      },
      emergencyHospitals: [
        {
          id: 'eh-ivt-1', group: 'stroke_ivt', rank: 1,
          name: '示范高级卒中中心（急诊溶栓绿道）', dept: '急诊神经科 / 溶栓绿道',
          doctor: '林致远 主任医师（卒中绿道值班组）', phone: '010-81001120',
          distanceKm: 3.2, capabilityVerified: true,
          note: '24h 急诊头颅 CT 优先通道、DNT 目标管理与 rt-PA / TNK 静脉溶栓能力'
        },
        {
          id: 'eh-ivt-2', group: 'stroke_ivt', rank: 2,
          name: '市第二人民医院（卒中防治中心）', dept: '急诊科 / 神经内科',
          doctor: '周敏 副主任医师', phone: '010-81002120',
          distanceKm: 5.8, capabilityVerified: false,
          note: '24h 急诊头颅 CT 与静脉溶栓能力待家属电话复核'
        },
        {
          id: 'eh-evt-1', group: 'stroke_evt', rank: 1,
          name: '示范高级卒中中心（神经介入取栓中心）', dept: '神经介入科 / 脑血管病中心',
          doctor: '陈明轩 主任（24h 机械取栓团队）', phone: '010-81001188',
          distanceKm: 3.2, capabilityVerified: true,
          note: '24h 急诊 CTA/CTP 灌注评估与大血管闭塞（LVO）6–24h 机械取栓 DSA 绿道'
        },
        {
          id: 'eh-evt-2', group: 'stroke_evt', rank: 2,
          name: '省立脑科医学中心（东院）', dept: '神经介入 / 急诊卒中科',
          doctor: '赵启航 副主任', phone: '010-81003188',
          distanceKm: 9.4, capabilityVerified: false,
          note: '跨区备选高级卒中中心，夜间 DSA 值班与转诊流程待核实'
        },
        {
          id: 'eh-unit-1', group: 'stroke_unit', rank: 1,
          name: '示范高级卒中中心（神经内科卒中单元）', dept: '神经内科卒中单元 / 康复科',
          doctor: '苏婉清 主任医师', phone: '010-81001260',
          distanceKm: 3.2, capabilityVerified: true,
          note: '卒中单元多学科管理：血压/血糖稳态监护、洼田饮水吞咽筛查与早期床旁康复'
        },
        {
          id: 'eh-unit-2', group: 'stroke_unit', rank: 2,
          name: '区中心医院神经内科', dept: '神经内科病房',
          doctor: '吴磊 主治医师', phone: '010-81004260',
          distanceKm: 2.1, capabilityVerified: false,
          note: '距家最近，吞咽评估与卒中单元床位配置待复核'
        },
        {
          id: 'eh-ns-1', group: 'stroke_neurosurg', rank: 1,
          name: '示范高级卒中中心（神经外科 / NICU）', dept: '神经外科 / 神经重症 NICU',
          doctor: '韩正阳 主任（脑疝减压绿道）', phone: '010-81001999',
          distanceKm: 3.2, capabilityVerified: true,
          note: '24h 神经重症监护、颅内压监测与大面积脑梗死去骨瓣减压急诊手术能力'
        },
        {
          id: 'eh-ns-2', group: 'stroke_neurosurg', rank: 2,
          name: '市第一人民医院神经外科', dept: '神经外科急诊',
          doctor: '孙立峰 副主任', phone: '010-81005999',
          distanceKm: 6.5, capabilityVerified: false,
          note: '24h NICU 床位与急诊去骨瓣减压能力待核实'
        }
      ],
      documents: [
        { id: 'demo-doc-a1', documentKind: 'discharge_summary', displayLabel: '出院记录（合成）', documentDate: '2026-10-01', relativePath: 'demo/a/discharge-summary.txt', reviewState: 'unreviewed', isPrivate: false }
      ],
      questions: [
        { id: 'demo-q-a1', questionText: '这份出院记录中有哪些术语需要我请医生解释？', state: 'draft', isPrivate: false, updatedAt: '2026-10-01' }
      ],
      acuteEvents: []
    },
    {
      id: 'demo-followup-002',
      displayLabel: '合成示例 B · 随访资料较多',
      subjectRole: 'care_recipient',
      ageYears: 71,
      isDemo: true,
      summaryTag: '71岁 · 房颤病史伴左侧大脑中动脉 M1 闭塞取栓后随访示例（合成）',
      lkwText: '2026-08-03 22:00（醒后发现，距急诊约 7.5 小时 · 家属照护记录）',
      discoveredText: '2026-08-04 05:30（晨起发现右侧上下肢偏瘫、凝视偏斜、不能言语）',
      imagingVerbatim: '【头颈部 CTA + CTP 原话（合成 2026-08-04）】左侧大脑中动脉 M1 段闭塞，左侧额颞顶叶可见显著缺血半暗带错配，未见颅内出血。复查 CT（2026-08-05）：取栓术后未见出血转化。',
      historyVerbatim: '阵发性心房颤动 4 年（近期曾口服抗凝药，具体末次服药时间已记录）；2 型糖尿病 6 年；高脂血症。',
      actionPlan: '【主诊神经内科随访原话（合成）】1）若出现新发偏瘫加重、意识嗜睡、饮水呛咳或牙龈/黑便出血，立刻前往首选高级卒中中心急诊；2）严格遵医嘱记录抗凝药服药时间与吞咽状态，任何停药或换药前必须先由神经内科与心内科复核。',
      meds: [
        { name: '阿哌沙班片（原话记录 · 房颤抗凝）', schedule: '按神经内科/心内科出院医嘱原话规律服用，急诊交接须第一时间出示末次服药时间', since: '2026-08-18', note: '⚠️ 抗凝用药：急诊必告知！' },
        { name: '阿托伐他汀钙片（原话记录）', schedule: '每晚口服一次，按出院医嘱复查 LDL-C 与肝功能', since: '2026-08-05', note: '二级预防随访' }
      ],
      metrics: [
        { metricKey: 'NIHSS_SCORE', date: '2026-08-04', value: 13, unit: '分', note: '取栓前急诊评估（合成）' },
        { metricKey: 'NIHSS_SCORE', date: '2026-08-06', value: 7, unit: '分', note: '取栓后 48h（合成）' },
        { metricKey: 'NIHSS_SCORE', date: '2026-09-12', value: 4, unit: '分', note: '1 月门诊随访（合成）' },
        { metricKey: 'NIHSS_SCORE', date: '2026-10-15', value: 3, unit: '分', note: '2 月复诊（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-08-04', value: 176, unit: 'mmHg', note: '急诊首测（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-09-12', value: 138, unit: 'mmHg', note: '门诊复测（合成）' },
        { metricKey: 'SBP_MMHG', date: '2026-10-15', value: 132, unit: 'mmHg', note: '居家记录（合成）' },
        { metricKey: 'DBP_MMHG', date: '2026-08-04', value: 98, unit: 'mmHg', note: '急诊首测（合成）' },
        { metricKey: 'DBP_MMHG', date: '2026-10-15', value: 78, unit: 'mmHg', note: '居家记录（合成）' },
        { metricKey: 'GLUCOSE_MMOL', date: '2026-08-04', value: 8.9, unit: 'mmol/L', note: '急诊血糖（合成）' },
        { metricKey: 'GLUCOSE_MMOL', date: '2026-10-15', value: 6.6, unit: 'mmol/L', note: '空腹血糖（合成）' },
        { metricKey: 'LDL_C', date: '2026-08-05', value: 3.12, unit: 'mmol/L', note: '入院血脂（合成）' },
        { metricKey: 'LDL_C', date: '2026-09-12', value: 1.62, unit: 'mmol/L', note: '复查血脂（合成）' },
        { metricKey: 'HBA1C', date: '2026-08-05', value: 7.4, unit: '%', note: '入院糖化（合成）' },
        { metricKey: 'HBA1C', date: '2026-10-15', value: 6.7, unit: '%', note: '复查糖化（合成）' },
        { metricKey: 'INR_VAL', date: '2026-08-04', value: 1.18, unit: '', note: '急诊凝血（合成）' },
        { metricKey: 'MRS_SCORE', date: '2026-08-18', value: 3, unit: '级', note: '出院评估（合成）' },
        { metricKey: 'MRS_SCORE', date: '2026-10-15', value: 2, unit: '级', note: '2 月随访（合成）' }
      ],
      scoreInputs: {
        date: '2026-10-15',
        lkwHours: '7.5',
        sbp: '176',
        dbp: '98',
        glucose: '8.9',
        befastBalance: '1',
        befastEye: '1',
        befastFace: '1',
        befastArm: '1',
        befastSpeech: '1',
        nihssLoc: '1',
        nihssGazeVisual: '2',
        nihssFacial: '2',
        nihssArm: '3',
        nihssLeg: '2',
        nihssAtaxiaSensory: '1',
        nihssLangNeglect: '2',
        anticoagRecent: '1',
        bleedingHistory: '0',
        recentSurgery: '0',
        voiceNote: ''
      },
      emergencyHospitals: [
        {
          id: 'eh-evt-b1', group: 'stroke_evt', rank: 1,
          name: '示范高级卒中中心（神经介入取栓中心）', dept: '神经介入科 / 脑血管病中心',
          doctor: '陈明轩 主任（24h 机械取栓团队）', phone: '010-81001188',
          distanceKm: 3.2, capabilityVerified: true,
          note: '24h 急诊 CTA/CTP + 6–24h 机械取栓绿道'
        },
        {
          id: 'eh-evt-b2', group: 'stroke_evt', rank: 2,
          name: '省立脑科医学中心（东院）', dept: '神经介入科',
          doctor: '赵启航 副主任', phone: '010-81003188',
          distanceKm: 9.4, capabilityVerified: false,
          note: '跨区备选，夜间取栓值班待复核'
        },
        {
          id: 'eh-ivt-b1', group: 'stroke_ivt', rank: 1,
          name: '示范高级卒中中心（急诊溶栓绿道）', dept: '急诊神经科',
          doctor: '林致远 主任医师', phone: '010-81001120',
          distanceKm: 3.2, capabilityVerified: true,
          note: '24h 急诊 CT + 静脉溶栓绿道'
        },
        {
          id: 'eh-unit-b1', group: 'stroke_unit', rank: 1,
          name: '示范高级卒中中心（神经内科卒中单元）', dept: '神经内科卒中单元',
          doctor: '苏婉清 主任医师', phone: '010-81001260',
          distanceKm: 3.2, capabilityVerified: true,
          note: '房颤卒中二级预防与康复随访'
        },
        {
          id: 'eh-ns-b1', group: 'stroke_neurosurg', rank: 1,
          name: '示范高级卒中中心（神经外科 / NICU）', dept: '神经外科 / NICU',
          doctor: '韩正阳 主任', phone: '010-81001999',
          distanceKm: 3.2, capabilityVerified: true,
          note: '24h 颅内压监护与减压绿道'
        }
      ],
      documents: [
        { id: 'demo-doc-b1', documentKind: 'visit_note', displayLabel: '门诊记录（合成）', documentDate: '2026-08-03', relativePath: 'demo/b/visit-note-2026-08.txt', reviewState: 'user_confirmed', isPrivate: false },
        { id: 'demo-doc-b2', documentKind: 'imaging_report', displayLabel: '影像报告（合成）', documentDate: '2026-08-04', relativePath: 'demo/b/imaging-2026-08.txt', reviewState: 'unreviewed', isPrivate: false },
        { id: 'demo-doc-b3', documentKind: 'laboratory_report', displayLabel: '化验报告（合成）', documentDate: '2026-09-12', relativePath: 'demo/b/lab-2026-09.txt', reviewState: 'transcribed', isPrivate: false },
        { id: 'demo-doc-b4', documentKind: 'visit_note', displayLabel: '复诊记录（合成）', documentDate: '2026-10-15', relativePath: 'demo/b/visit-note-2026-10.txt', reviewState: 'unreviewed', isPrivate: false }
      ],
      questions: [
        { id: 'demo-q-b1', questionText: '两份影像报告的描述是否提到不同部位？请医生解释原文。', state: 'open', isPrivate: false, updatedAt: '2026-10-15' },
        { id: 'demo-q-b2', questionText: '复诊时我需要补充哪些资料来源？', state: 'draft', isPrivate: true, updatedAt: '2026-10-15' }
      ],
      acuteEvents: []
    }
  ]
}
