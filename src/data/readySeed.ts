import type { BagType, PrepStage, ReadyItem, ReadyState } from '../types';

export const DEFAULT_PREP_CATEGORIES = ['證件與保險', '交通與網路', '預約與訂位', '金流與 App'];
export const DEFAULT_PACK_CATEGORIES = ['證件與錢包', '冬季衣物', '3C 與電器', '保養與醫美', '生活小物'];

const BASE_TS = 1700000000000;

interface PrepSeedInput {
  id: string;
  title: string;
  category: string;
  stage: PrepStage;
  important?: boolean;
  note?: string;
}

interface PackSeedInput {
  id: string;
  title: string;
  category: string;
  bag: BagType;
  qty?: number;
  note?: string;
}

const PREP_SEEDS: PrepSeedInput[] = [
  {
    id: 'rp1',
    title: '確認護照效期（需 6 個月以上）',
    category: '證件與保險',
    stage: 'before',
    important: true,
    note: '檢查有無破損或塗改',
  },
  {
    id: 'rp2',
    title: '備份電子機票與 3 間飯店憑證截圖',
    category: '證件與保險',
    stage: 'soon',
    important: true,
    note: '南浦洞、慶州、海雲台飯店地址韓文一併存離線',
  },
  {
    id: 'rp3',
    title: '投保海外旅平險＋不便險',
    category: '證件與保險',
    stage: 'before',
    note: '冬季班機與海外醫療備案',
  },
  {
    id: 'rp4',
    title: '購買並設定韓國 eSIM／漫遊方案',
    category: '交通與網路',
    stage: 'soon',
    important: true,
    note: '確認手機解鎖與掃描 QR Code 流程',
  },
  {
    id: 'rp5',
    title: '預訂 KTX 車票（Day 3 釜山 → 慶州）',
    category: '交通與網路',
    stage: 'before',
    important: true,
    note: '09:49–10:24 班次，建議提前訂位',
  },
  {
    id: 'rp6',
    title: '預約海雲台海岸列車（Day 4 尾浦 → 松亭）',
    category: '交通與網路',
    stage: 'before',
    note: '旺季時段建議先預約',
  },
  {
    id: 'rp7',
    title: '確認西面醫美 Dr.Evers 預約時間',
    category: '預約與訂位',
    stage: 'soon',
    important: true,
    note: 'Day 2 14:30 樂天飯店 7 樓，帶護照退稅用',
  },
  {
    id: 'rp8',
    title: '預約慶州韓屋飯店／韓服體驗',
    category: '預約與訂位',
    stage: 'before',
    note: 'Day 3 15:00 時段',
  },
  {
    id: 'rp9',
    title: '準備韓元現金與確認 WOWPASS／T-money',
    category: '金流與 App',
    stage: 'before',
    note: '市場小吃、攤販多用現金',
  },
  {
    id: 'rp10',
    title: '下載並登入 Naver Map、Papago、Uber',
    category: '金流與 App',
    stage: 'soon',
    note: '先收藏機場、飯店與餐廳韓文地標',
  },
  {
    id: 'rp11',
    title: '查詢釜山・慶州 12 月下旬天氣預報',
    category: '交通與網路',
    stage: 'soon',
    note: '海邊風大體感溫度低，調整衣物厚度',
  },
  {
    id: 'rp12',
    title: '出發前 24 小時完成航空公司線上報到',
    category: '證件與保險',
    stage: 'day',
    important: true,
    note: '確認登機門與託運行李額度',
  },
];

const PACK_SEEDS: PackSeedInput[] = [
  {
    id: 'rk1',
    title: '護照正本（＋影本或手機照片備份）',
    category: '證件與錢包',
    bag: 'carry',
    note: '退稅與醫美核對身分必帶',
  },
  {
    id: 'rk2',
    title: '信用卡（開通海外刷卡）與提款卡',
    category: '證件與錢包',
    bag: 'carry',
    note: '多帶一張不同發卡組織備用',
  },
  {
    id: 'rk3',
    title: '韓元現金、台幣與 WOWPASS／T-money',
    category: '證件與錢包',
    bag: 'carry',
  },
  {
    id: 'rk4',
    title: '防風羽絨衣／保暖厚外套',
    category: '冬季衣物',
    bag: 'carry',
    note: '登機穿身上最省空間，海雲台海風強',
  },
  {
    id: 'rk5',
    title: '發熱衣',
    category: '冬季衣物',
    bag: 'checked',
    qty: 3,
    note: '韓國室內暖氣強，洋蔥式穿法最實用',
  },
  {
    id: 'rk6',
    title: '毛衣／針織上衣',
    category: '冬季衣物',
    bag: 'checked',
    qty: 3,
  },
  {
    id: 'rk7',
    title: '長褲／內搭褲',
    category: '冬季衣物',
    bag: 'checked',
    qty: 3,
  },
  {
    id: 'rk8',
    title: '貼身衣物與睡衣',
    category: '冬季衣物',
    bag: 'checked',
    qty: 5,
  },
  {
    id: 'rk9',
    title: '保暖厚襪',
    category: '冬季衣物',
    bag: 'checked',
    qty: 5,
  },
  {
    id: 'rk10',
    title: '圍巾、毛帽、手套',
    category: '冬季衣物',
    bag: 'carry',
    note: '慶州古蹟與海邊傍晚很冷',
  },
  {
    id: 'rk11',
    title: '好走的防滑步鞋',
    category: '冬季衣物',
    bag: 'carry',
    note: '甘川文化村與皇理團路坡道多',
  },
  {
    id: 'rk12',
    title: '行動電源（務必隨身，禁止託運）',
    category: '3C 與電器',
    bag: 'carry',
    note: '檢查 Wh 標示清楚且符合航空規範',
  },
  {
    id: 'rk13',
    title: '韓國 220V 兩孔圓頭轉接頭',
    category: '3C 與電器',
    bag: 'checked',
    qty: 2,
    note: 'Type C/F 圓柱形雙孔',
  },
  {
    id: 'rk14',
    title: '多孔 USB 充電器與充電線',
    category: '3C 與電器',
    bag: 'carry',
    note: '手機、行動電源、相機一起充',
  },
  {
    id: 'rk15',
    title: '卡針（若有換實體 SIM 卡需求）',
    category: '3C 與電器',
    bag: 'carry',
  },
  {
    id: 'rk16',
    title: '高保濕乳液、護唇膏、護手霜',
    category: '保養與醫美',
    bag: 'checked',
    note: '冬季乾冷＋醫美術後加強保濕',
  },
  {
    id: 'rk17',
    title: '醫美術後防曬乳與口罩',
    category: '保養與醫美',
    bag: 'carry',
    note: 'Day 2 術後物理防曬遮陽必備',
  },
  {
    id: 'rk18',
    title: '牙刷、牙膏與個人盥洗包',
    category: '保養與醫美',
    bag: 'checked',
    note: '韓國環保法規多數飯店不免費提供牙刷組',
  },
  {
    id: 'rk19',
    title: '日常眼鏡／隱形眼鏡（含藥水）',
    category: '保養與醫美',
    bag: 'carry',
    note: 'Day 2 驗光配眼鏡記得戴慣用度數',
  },
  {
    id: 'rk20',
    title: '個人常備藥品（感冒、腸胃、止痛、OK繃）',
    category: '生活小物',
    bag: 'carry',
  },
  {
    id: 'rk21',
    title: '行李真空壓縮袋（手捲／附抽氣泵）',
    category: '生活小物',
    bag: 'checked',
    qty: 3,
    note: '國際市場買棉被、冬衣壓縮超省空間',
  },
  {
    id: 'rk22',
    title: '大型摺疊購物袋',
    category: '生活小物',
    bag: 'carry',
    qty: 2,
    note: 'Olive Young、樂天超市、市場採購用',
  },
  {
    id: 'rk23',
    title: '隨身暖暖包',
    category: '生活小物',
    bag: 'checked',
    qty: 5,
  },
  {
    id: 'rk24',
    title: '手持行李電子秤',
    category: '生活小物',
    bag: 'checked',
    note: '回程前秤重防超重',
  },
];

export function createSeedReady(): ReadyState {
  const prepItems: ReadyItem[] = PREP_SEEDS.map((p, idx) => ({
    id: p.id,
    kind: 'prep',
    title: p.title,
    category: p.category,
    done: false,
    note: p.note ?? '',
    createdAt: BASE_TS + idx,
    stage: p.stage,
    important: !!p.important,
  }));

  const packItems: ReadyItem[] = PACK_SEEDS.map((p, idx) => {
    const item: ReadyItem = {
      id: p.id,
      kind: 'pack',
      title: p.title,
      category: p.category,
      done: false,
      note: p.note ?? '',
      createdAt: BASE_TS + 100 + idx,
      bag: p.bag,
    };
    if (p.qty && p.qty > 1) item.qty = p.qty;
    return item;
  });

  return {
    items: [...prepItems, ...packItems],
    prepCategories: [...DEFAULT_PREP_CATEGORIES],
    packCategories: [...DEFAULT_PACK_CATEGORIES],
  };
}
