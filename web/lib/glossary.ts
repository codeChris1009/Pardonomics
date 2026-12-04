// What every number on the site means, in three depths (progressive disclosure):
// one line → how to read it → how it is computed. Written from src/pardonomics/indicators.py
// and stats.py; lib/glossary.test.ts fails when an indicator ships without an entry here.
import type { IconName } from "@/components/icon/Icon";
import type { Family, Grade, Indicator } from "./schemas";

export type Depths = { one: string; read: string; how: string };

export const TERMS = {
  excess: {
    label: "超額報酬",
    one: "感恩節後買進的平均報酬, 減掉同一年隨便挑一天買進的平均報酬",
    read: "正值 = 感恩節這個時間點贏過同年其他日子; 負值 = 輸; 0 附近 = 跟亂挑一天差不多, 感恩節沒有魔法",
    how: "每年把「同長度、起點落在當年任一交易日」的報酬全部收成一個池, 每年隨機抽一個, 算平均, 重複上萬次; 這個平均的平均就是基準, 保留了每年的多空氣候, 只打亂買進日期",
  },
  group_diff: {
    label: "平均報酬差",
    one: "第一組年份之後的平均報酬, 減掉第二組年份的平均報酬",
    read: "例如政黨因子 -0.4% 代表共和黨年份比民主黨年份少 0.4 個百分點; 正負只說明方向, 要看證據等級才知道是否只是巧合",
    how: "把組別標籤隨機打亂上萬次, 每次重算兩組差距, 實際差距在這個隨機分配的位置決定 p 值 (排列檢定), 不假設報酬是常態分配",
  },
  rho: {
    label: "Spearman rho",
    one: "兩件事「排名」一起高低的程度, 介於 -1 到 +1",
    read: "+1 = 越大越好且完全照順序; -1 = 越大越差; 0 = 沒有單調關係; |rho| < 0.2 通常可以視為沒關係",
    how: "先把兩個數列各自換成名次, 再算名次的相關係數, 所以一兩個極端年份不會主導結果; p 值來自隨機打亂配對上萬次",
  },
  trend_rho: {
    label: "與年份的 Spearman rho",
    one: "這個傳統本身是不是隨年份穩定往上或往下漂移",
    read: "正值 = 越近年越大 (例如演講越講越長); 負值 = 越來越小; 這組不預測股市, 只描述傳統怎麼變",
    how: "把指標對年份做等級相關, 證據等級在趨勢自己的檢定池裡做多重檢定校正",
  },
  level_r: {
    label: "水準相關 r",
    one: "兩個數列原始數值的相關係數, 偽相關展示用",
    read: "兩個都隨時間變大的東西, 水準值一定看起來高度相關; 要看旁邊的「差分後 r」, 逐年變化幾乎不相關才是真相",
    how: "Pearson 相關係數; 差分後 r 是把每個數列換成「今年減去年」再算一次, 共同的時間趨勢就被拿掉了",
  },
  diff_r: {
    label: "差分後 r",
    one: "把兩個數列都換成逐年變化後的相關係數",
    read: "接近 0 代表水準相關只是兩者都隨時間成長造成的假象",
    how: "x 與 y 各自做一階差分 (今年 - 去年), 再算 Pearson 相關",
  },
  n: {
    label: "樣本年數 n",
    one: "實際拿來計算的年份數",
    read: "資料從 1987 年開始, 但不是每年都有每個欄位 (例如早年沒有逐字稿、比特幣只有近十幾年), n 越小結論越不穩",
    how: "只用同時具備因子值與報酬的年份; 群組因子每組至少 3 年, 相關因子至少 8 組配對才會檢定",
  },
  p: {
    label: "p 值",
    one: "如果其實沒有任何效果, 光靠運氣得到至少這麼極端結果的機率",
    read: "越小越不像巧合; 0.05 是常見門檻, 但一次測 100 多個指標, 總會有幾個靠運氣過關, 所以還要看 q 值",
    how: "排列檢定或重抽樣 (預設各 10000 次, 固定亂數種子可重現), 雙尾",
  },
  q: {
    label: "q 值 (FDR)",
    one: "考慮「同時測了很多指標」之後的校正 p 值",
    read: "q < 0.05 才算統計顯著: 在所有被判定顯著的指標中, 預期誤判比例不超過 5%",
    how: "Benjamini-Hochberg 程序, 所有預測型指標放進同一個池一起校正; 趨勢指標另成一池",
  },
  grade: {
    label: "證據等級",
    one: "把 p 值與 q 值翻成白話的四個等級",
    read: "統計顯著 (q < 0.05) > 可能是巧合 (p < 0.05 但校正後不成立) > 微弱 (p 0.05 到 0.10) > 純屬巧合 (p ≥ 0.10)",
    how: "等級只依 p 與 q 決定, 不看效果大小; 顯著不等於有用, 歷史樣本只有約 40 年",
  },
  horizon: {
    label: "期間",
    one: "從感恩節前最後一個收盤買進後持有多久",
    read: "感恩節週 = 週二收盤到黑色星期五收盤; 其餘是 1、3、6、12 個月 (30、91、182、365 天); 因子指標只看 3 與 6 個月",
    how: "起點是感恩節前最後一個交易日收盤, 終點取持有天數後最近的收盤價, 報酬不含股利",
  },
  percentile: {
    label: "歷史百分位",
    one: "今年的數值在所有年份中排第幾",
    read: "36 百分位 = 比 36% 的年份大; 只是定位, 不是預測",
    how: "今年數值在歷年數值中的經驗累積分配位置",
  },
  tilt: {
    label: "偏多 / 偏空",
    one: "今年所屬那一組, 歷史平均報酬比全部年份平均多或少多少",
    read: "正值記為偏多、負值記為偏空; 大多數因子證據等級是純屬巧合, 這個讀數純屬娛樂",
    how: "今年分組的歷史 6 個月標普 500 平均報酬減掉全部年份平均",
  },
} satisfies Record<string, { label: string } & Depths>;

export type TermKey = keyof typeof TERMS;

export function effectTerm(ind: Pick<Indicator, "method">): TermKey {
  switch (ind.method) {
    case "baseline":
      return "excess";
    case "group":
      return "group_diff";
    case "rank":
      return "rho";
    case "trend":
      return "trend_rho";
    case "spurious":
      return "level_r";
  }
}

export const GRADE_TERM: Record<Grade, string> = {
  significant: "通過全目錄多重檢定校正, 不太可能是運氣; 但仍只是約 40 年的歷史",
  fragile: "單看像有效果, 但同時測了這麼多指標, 這種程度的結果靠運氣也很常見",
  weak: "有一點跡象, 不足以下結論",
  noise: "跟隨機分組沒有差別, 看成巧合就對了",
};

export const FAMILY_INFO: Record<Family, { icon: IconName } & Pick<Depths, "one" | "read">> = {
  gobblealpha: {
    icon: "alpha",
    one: "感恩節後買進, 有沒有贏過同一年隨便挑一天買進",
    read: "9 種市場 x 5 個期間的季節性檢定, 數值是超額報酬",
  },
  turquant: {
    icon: "feather",
    one: "火雞本身的特徵: 體重、名字、產地、退休去處",
    read: "看這些特徵與之後 3、6 個月報酬的關係; 純粹是好玩的假說, 用嚴格檢定把關",
  },
  turketrics: {
    icon: "mic",
    one: "赦免典禮與總統演講的量測: 笑聲、字數、咯咯叫、提前天數",
    read: "數據來自官方逐字稿裡的 [Laughter] 等標記",
  },
  politics: {
    icon: "capitol",
    one: "誰在赦免: 政黨、任期第幾年、大選年",
    read: "群組比較, 數值是兩組之後平均報酬的差",
  },
  calendar: {
    icon: "calendar",
    one: "感恩節落在哪一天",
    read: "感恩節是 11 月第 4 個星期四, 落在 22 到 28 日; 越晚購物季越短",
  },
  kitchen: {
    icon: "pot",
    one: "火雞桌的經濟: 晚餐成本、火雞與飼料價格",
    read: "來源是 AFBF 晚餐調查與美國勞工統計局 PPI、CPI",
  },
  macro: {
    icon: "gauge",
    one: "感恩節前的總體環境: 恐慌指數、殖利率曲線",
    read: "對照組: 如果火雞因子都不如這些常見總體變數, 那就更像巧合",
  },
  trend: {
    icon: "trend",
    one: "傳統本身的長期變化: 演講越來越長? 火雞越來越重?",
    read: "對年份做檢定, 不預測股市; 這裡有幾個是真的趨勢",
  },
  spurious: {
    icon: "unlink",
    one: "故意示範的假相關: 兩件都隨時間成長的事, 看起來很相關",
    read: "教學展示, 不分證據等級; 看差分後 r 拆穿",
  },
};

const ASSET_NOTE: Record<string, string> = {
  spx: "標普 500 是美股大型股基準, 也是所有因子指標的預設市場",
  nasdaq: "那斯達克綜合指數偏重科技股",
  dji: "道瓊工業 30 檔藍籌股, 價格加權",
  rut: "羅素 2000 代表美國小型股, 年底常被拿來談「元月效應」",
  hrl: "荷美爾食品, 旗下 Jennie-O 是美國最大的火雞品牌之一",
  tsn: "泰森食品, 美國最大的肉品公司之一, 也生產火雞",
  gold: "黃金期貨, 非股票資產的對照",
  oil: "WTI 原油期貨, 感恩節是美國公路旅行高峰",
  btc: "比特幣, 價格資料只從 2010 年代開始, 樣本年數最少",
};

const FACTORS: Record<string, Depths> = {
  "turquant.weight": {
    one: "被赦免那隻火雞的體重 (磅)",
    read: "rho 為正 = 火雞越重之後越漲; 官方或新聞來源的體重偶有出入, 以核實值為準",
    how: "體重對之後報酬做 Spearman 等級相關; 體重來自 NTF 新聞稿與白宮公告",
  },
  "turquant.food_name": {
    one: "火雞名字是不是食物 (Popcorn、Mac、Cheese…)",
    read: "數值 = 食物名字年份減其他名字年份的平均報酬差",
    how: "名字分類: 1987-2026 人工標註, 之後由 naming.py 規則判定; 無名年份不列入",
  },
  "turquant.patriotic_name": {
    one: "火雞名字是不是愛國詞 (Liberty、Freedom、Courage…)",
    read: "數值 = 愛國名字年份減其他名字年份的平均報酬差",
    how: "分類規則同食物名字因子, 無名年份不列入",
  },
  "turquant.unnamed": {
    one: "正式赦免但沒有公布名字的火雞 (主要在 1989-1998)",
    read: "數值 = 無名年份減有名年份的平均報酬差; 無名年份集中在 90 年代, 和那段多頭重疊",
    how: "只看有正式赦免的年份, 依名字欄位是否空白分組",
  },
  "turquant.name_length": {
    one: "被赦免火雞名字的字母數",
    read: "rho 為正 = 名字越長之後越漲",
    how: "只數英文字母, 不算空白與符號, 再對報酬做等級相關",
  },
  "turquant.phrase_pair": {
    one: "兩隻火雞名字湊成固定詞組 (Mac & Cheese、Liberty & Bell)",
    read: "數值 = 湊成詞組年份減其他配對年份的平均報酬差",
    how: "配對類型: 詞組、押韻、頭韻、同主題; 只有一隻火雞的年份不列入",
  },
  "turquant.minnesota": {
    one: "火雞是不是來自全美最大火雞產地明尼蘇達",
    read: "數值 = 明尼蘇達年份減其他州年份的平均報酬差",
    how: "依火雞產地州別分組, 產地不明的年份不列入",
  },
  "turquant.university": {
    one: "火雞退休去大學家禽系 (2016 年起的慣例) 而不是農場或迪士尼",
    read: "數值 = 大學年份減非大學年份的平均報酬差; 大學年份全在近十年, 和近年行情重疊",
    how: "退休地點含 University 或 Virginia Tech 即算大學",
  },
  "turketrics.laughter": {
    one: "官方逐字稿中標記 [Laughter] 的次數",
    read: "rho 為正 = 總統越能逗笑, 之後越漲",
    how: "逐字稿方括號註記中含 laughter 的次數, 來源是 GovInfo 或 American Presidency Project; 兩者 2024 年計數完全相同",
  },
  "turketrics.words": {
    one: "總統赦免演講的字數",
    read: "rho 為正 = 講越久之後越漲",
    how: "逐字稿正文字數, 不含標題與註記",
  },
  "turketrics.laugh_density": {
    one: "每 100 個字的笑聲次數",
    read: "比單純笑聲次數公平: 演講長短不同時, 看的是笑點有多密",
    how: "笑聲次數 / 字數 x 100, 再對報酬做等級相關",
  },
  "turketrics.gobble": {
    one: "逐字稿有沒有記錄到火雞在典禮上咯咯叫",
    read: "數值 = 有叫年份減沒叫年份的平均報酬差",
    how: "逐字稿方括號註記中含 gobble 的次數 (例如 [A turkey gobbled.])",
  },
  "turketrics.turkey_mentions": {
    one: "演講中說了幾次 turkey",
    read: "rho 為正 = 越常提到火雞之後越漲",
    how: "逐字稿正文中 turkey 或 turkeys 的出現次數, 不分大小寫",
  },
  "turketrics.lead_days": {
    one: "赦免典禮比感恩節早幾天舉行",
    read: "rho 為正 = 越早赦免之後越漲",
    how: "感恩節日期減典禮日期; 典禮日期優先取 GovInfo 官方紀錄",
  },
  "politics.party": {
    one: "赦免火雞的總統屬於哪個政黨",
    read: "數值 = 共和黨年份減民主黨年份的平均報酬差",
    how: "總統與政黨來自 Wikidata, 年份依感恩節當天在任者決定",
  },
  "politics.term_year_1": {
    one: "總統任期第 1 年的感恩節",
    read: "數值 = 第 1 年減其他年份的平均報酬差; 對照華爾街常說的「總統任期週期」",
    how: "任期年 = (感恩節年份 - 就職年份) 除以 4 的餘數 + 1, 所以連任後同樣每 4 年循環",
  },
  "politics.term_year_2": {
    one: "總統任期第 2 年 (期中選舉年) 的感恩節",
    read: "數值 = 第 2 年減其他年份的平均報酬差",
    how: "任期年依就職日推算",
  },
  "politics.term_year_3": {
    one: "總統任期第 3 年的感恩節",
    read: "數值 = 第 3 年減其他年份的平均報酬差; 任期週期理論認為這年最強",
    how: "任期年依就職日推算",
  },
  "politics.term_year_4": {
    one: "總統任期第 4 年 (大選年) 的感恩節",
    read: "數值 = 第 4 年減其他年份的平均報酬差",
    how: "任期年依就職日推算",
  },
  "politics.lame_duck": {
    one: "總統卸任前赦免的最後一隻火雞",
    read: "數值 = 最後一隻減其他年份的平均報酬差",
    how: "總統任期在隔年 1 月結束且由另一人接任的年份; 連任者第一任結束不算",
  },
  "politics.election_year": {
    one: "總統大選剛結束的那個感恩節",
    read: "數值 = 大選年減其他年份的平均報酬差",
    how: "總統大選年 (每 4 年) 的感恩節",
  },
  "calendar.late_thanksgiving": {
    one: "感恩節落在 11/25 之後, 年底購物季比較短",
    read: "數值 = 晚感恩節 (11/25-28) 減早感恩節 (11/22-24) 的平均報酬差",
    how: "感恩節日期由日曆規則推算",
  },
  "kitchen.dinner_yoy": {
    one: "AFBF 10 人份感恩節晚餐成本的年增率",
    read: "rho 為正 = 晚餐漲越多之後越漲",
    how: "AFBF 每年調查的經典晚餐總價, 今年除以去年減 1",
  },
  "kitchen.gravy_spread": {
    one: "晚餐通膨減掉整體 CPI 通膨",
    read: "正值 = 火雞桌漲得比一般物價快; rho 為正 = 這個差距越大之後越漲",
    how: "AFBF 晚餐年增率 - CPI 10 月年增率",
  },
  "kitchen.turkey_ppi_yoy": {
    one: "屠宰用活火雞的生產者物價指數 (PPI) 10 月年增率",
    read: "rho 為正 = 火雞批發價漲越多之後越漲",
    how: "美國勞工統計局 PPI, 經 FRED 取得",
  },
  "kitchen.feed_ppi_yoy": {
    one: "雞與火雞飼料 PPI 10 月年增率",
    read: "rho 為正 = 飼料成本漲越多之後越漲",
    how: "美國勞工統計局 PPI, 經 FRED 取得",
  },
  "kitchen.price_to_dinner": {
    one: "本夕比 P/D: 標普 500 點數除以一頓感恩節晚餐的價格",
    read: "像本益比: 數值高 = 股市相對晚餐很貴; rho 為負代表「貴了之後漲比較少」",
    how: "感恩節前標普 500 收盤 / AFBF 晚餐總價, 再對之後報酬做等級相關",
  },
  "macro.vix": {
    one: "感恩節前的 VIX 恐慌指數 (這裡叫「怕被吃掉指數」)",
    read: "rho 為正 = 越恐慌之後越漲, 符合「別人恐懼時貪婪」",
    how: "感恩節前最後一個收盤的 VIX, 經 FRED 取得",
  },
  "macro.curve_inverted": {
    one: "10 年期減 2 年期公債殖利率是否倒掛 (< 0)",
    read: "數值 = 倒掛年份減正常年份的平均報酬差; 倒掛常被視為衰退前兆",
    how: "感恩節前的 10 年減 2 年利差, 經 FRED 取得",
  },
  "macro.dgs10": {
    one: "感恩節前的 10 年期美國公債殖利率",
    read: "rho 為正 = 利率越高之後越漲",
    how: "FRED DGS10, 感恩節前最後一筆",
  },
  "trend.laughter": {
    one: "赦免演講的笑聲次數隨年份變化",
    read: "正值 = 總統越來越會 (或越來越想) 逗笑",
    how: "笑聲次數對年份做等級相關",
  },
  "trend.words": {
    one: "赦免演講的字數隨年份變化",
    read: "正值 = 演講越講越長",
    how: "字數對年份做等級相關",
  },
  "trend.laugh_density": {
    one: "每百字笑聲隨年份變化",
    read: "正值 = 笑點越來越密",
    how: "每百字笑聲對年份做等級相關",
  },
  "trend.weight": {
    one: "被赦免火雞的體重隨年份變化",
    read: "正值 = 火雞越來越重",
    how: "體重對年份做等級相關",
  },
  "trend.lead_days": {
    one: "典禮比感恩節提前的天數隨年份變化",
    read: "正值 = 赦免越辦越早",
    how: "提前天數對年份做等級相關",
  },
  "trend.food_names": {
    one: "火雞取食物名字的比例隨年份變化",
    read: "正值 = 名字越來越像菜單",
    how: "食物名字記 1、其他記 0, 對年份做等級相關",
  },
  "trend.university": {
    one: "火雞退休去大學的比例隨年份變化",
    read: "正值 = 退休地點越來越學院化",
    how: "大學記 1、其他記 0, 對年份做等級相關",
  },
  "trend.turkey_mentions": {
    one: "演講中 turkey 出現次數隨年份變化",
    read: "正值 = 火雞在自己的典禮上越來越有存在感",
    how: "turkey 次數對年份做等級相關",
  },
  "spurious.laughter_spx": {
    one: "笑聲次數與標普 500 點數一起長大",
    read: "水準相關很高, 但逐年變化幾乎無關: 總統講笑話不會推升大盤",
    how: "笑聲次數與標普點數的 Pearson r, 對照兩者差分後的 r",
  },
  "spurious.weight_dinner": {
    one: "火雞體重與晚餐成本一起上升",
    read: "通膨讓晚餐變貴, 育種讓火雞變重, 兩件事各自隨時間成長",
    how: "體重與 AFBF 晚餐總價的 Pearson r, 對照差分後的 r",
  },
  "spurious.words_nasdaq": {
    one: "演講字數與那斯達克點數一起變大",
    read: "總統多講一個字, 那斯達克不會多漲一點",
    how: "字數與那斯達克點數的 Pearson r, 對照差分後的 r",
  },
  "spurious.dinner_spx": {
    one: "感恩節晚餐成本與標普 500 點數一起上升",
    read: "兩者都是名目價格, 都隨通膨與時間成長",
    how: "晚餐總價與標普點數的 Pearson r, 對照差分後的 r",
  },
};

/** "turquant.weight.spx.6m" → "turquant.weight" */
export function factorKey(id: string): string {
  return id.split(".").slice(0, 2).join(".");
}

export function factorInfo(id: string): Depths | undefined {
  const key = factorKey(id);
  if (key.startsWith("gobblealpha.")) {
    const note = ASSET_NOTE[key.split(".")[1] ?? ""];
    if (!note) return undefined;
    return {
      one: `感恩節前最後一個收盤買進; ${note}`,
      read: TERMS.excess.read,
      how: TERMS.excess.how,
    };
  }
  return FACTORS[key];
}
