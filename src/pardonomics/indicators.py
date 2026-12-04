"""Indicator catalogue and evaluation.

Families (Pardonomics brand hierarchy):
- gobblealpha: seasonal excess return after Thanksgiving vs same-year random start dates
- turquant: turkey traits (weight, name, origin, retirement home)
- turketrics: ceremony and speech measurements (laughter, length, gobbles, timing)
- politics, calendar, kitchen (turkey economy), macro: conditioning variables
- trend: real long-run drifts in the tradition itself (tested against year)
- spurious: deliberately misleading level correlations, shown next to their differenced value

Every predictive test enters one Benjamini-Hochberg pool, so a "significant" grade means it
survived multiple-testing control across the whole catalogue.

Every reader-facing string is written in Traditional Chinese and English (`T`); results carry
both as `*_zh` / `*_en` fields so the site can render either language from one build.
"""

from __future__ import annotations

import itertools
import math
import random
import statistics
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field, replace
from typing import Any, Literal

from pardonomics.config import ASSETS, FACTOR_HORIZONS, FDR_LEVEL, HORIZONS, PRIMARY_ASSET
from pardonomics.features import YearRecord
from pardonomics.returns import year_pool
from pardonomics.series import Series
from pardonomics.stats import (
    baseline_test,
    benjamini_hochberg,
    grade,
    group_test,
    pearson,
    rank_test,
)

Family = Literal[
    "gobblealpha",
    "turquant",
    "turketrics",
    "politics",
    "calendar",
    "kitchen",
    "macro",
    "trend",
    "spurious",
]
Method = Literal["baseline", "group", "rank", "trend", "spurious"]
Json = dict[str, Any]

MIN_GROUP = 3
"""Smallest group size worth testing."""
MIN_PAIRS = 8
"""Smallest number of (x, y) pairs worth testing."""


@dataclass(frozen=True, slots=True)
class T:
    """One reader-facing string in both site languages."""

    zh: str
    en: str


ASSET_NAME = {a.key: T(a.label_zh, a.label) for a in ASSETS}
"""Asset display names."""
HORIZON_NAME = {h.key: T(h.label_zh, h.label_en) for h in HORIZONS}
"""Horizon display names."""
UNIVERSITY_DESTINATIONS = ("University", "Virginia Tech")
"""Destination substrings that mean a university poultry program."""


@dataclass(frozen=True, slots=True)
class Result:
    id: str
    family: Family
    method: Method
    name_zh: str
    name_en: str
    question_zh: str
    question_en: str
    target: str | None
    n: int
    effect: float
    effect_label: str
    p: float
    summary_zh: str
    summary_en: str
    chart: Json
    latest: Json | None = None
    q: float | None = None
    grade: str | None = None
    extra: Json = field(default_factory=dict)


@dataclass(frozen=True, slots=True)
class RankFactor:
    id: str
    family: Family
    name: T
    question: T
    x_label: T
    feature: Callable[[YearRecord], float | None]


@dataclass(frozen=True, slots=True)
class GroupFactor:
    id: str
    family: Family
    name: T
    question: T
    labels: tuple[T, T]
    split: Callable[[YearRecord], bool | None]


Factor = RankFactor | GroupFactor


def _named(r: YearRecord) -> bool:
    return bool(r.turkey.pardoned_name)


def _university(r: YearRecord) -> bool | None:
    d = r.turkey.destination
    return any(u in d for u in UNIVERSITY_DESTINATIONS) if d else None


def _t(r: YearRecord, attr: str) -> float | None:
    if r.transcript is None:
        return None
    value: int = getattr(r.transcript, attr)
    return float(value)


def _yoy(key: str) -> Callable[[YearRecord], float | None]:
    return lambda r: r.macro_yoy(key)


def _gravy_spread(r: YearRecord) -> float | None:
    d, c = r.dinner_yoy, r.macro_yoy("cpi")
    return d - c if d is not None and c is not None else None


def _term_year_is(k: int) -> Callable[[YearRecord], bool]:
    return lambda r: r.term_year == k


def price_to_dinner(r: YearRecord) -> float | None:
    """S&P 500 points per dollar of AFBF classic dinner."""
    level = r.levels.get(PRIMARY_ASSET)
    return level / r.dinner.classic_dinner_usd if level and r.dinner else None


def _curve_inverted(r: YearRecord) -> bool | None:
    v = r.macro.get("t10y2y")
    return None if v is None else v < 0


WEIGHT = T("體重 (lb)", "Weight (lb)")
LAUGHS = T("笑聲次數", "Laughs")
WORDS = T("演講字數", "Words")
LAUGH_DENSITY = T("每百字笑聲", "Laughs per 100 words")
TURKEY_MENTIONS = T("turkey 次數", "Mentions of turkey")
LEAD_DAYS = T("提前天數", "Days early")
PPI_YOY = T("PPI 年增率", "PPI YoY")
DINNER_USD = T("晚餐成本 (USD)", "Dinner cost (USD)")
SPX_POINTS = T("標普 500 點數", "S&P 500 points")

FACTORS: tuple[Factor, ...] = (
    RankFactor(
        "turquant.weight",
        "turquant",
        T("火雞體重因子", "Turkey Weight Factor"),
        T(
            "被赦免的火雞越重, 之後股市越肥嗎?",
            "Does a heavier pardoned turkey mean a fatter market afterwards?",
        ),
        WEIGHT,
        lambda r: r.turkey.pardoned_weight_lb,
    ),
    GroupFactor(
        "turquant.food_name",
        "turquant",
        T("食物名字因子", "Food-Name Factor"),
        T(
            "火雞取食物名字 (Popcorn、Cheese、Peanut Butter) 的年份表現不同嗎?",
            "Do years with a food-named turkey (Popcorn, Cheese, Peanut Butter) perform "
            "differently?",
        ),
        (T("食物名字", "Food name"), T("其他名字", "Other name")),
        lambda r: r.turkey.name_theme == "food" if _named(r) else None,
    ),
    GroupFactor(
        "turquant.patriotic_name",
        "turquant",
        T("愛國名字因子", "Patriotic-Name Factor"),
        T(
            "Liberty、Freedom、Courage 這類愛國名字是好兆頭嗎?",
            "Are patriotic names like Liberty, Freedom and Courage a good omen?",
        ),
        (T("愛國名字", "Patriotic name"), T("其他名字", "Other name")),
        lambda r: r.turkey.name_theme == "patriotic" if _named(r) else None,
    ),
    GroupFactor(
        "turquant.unnamed",
        "turquant",
        T("無名火雞效應", "Unnamed-Turkey Effect"),
        T(
            "沒有名字的火雞 (1989-1998 為主) 反而帶來更高報酬?",
            "Did unnamed turkeys (mostly 1989-1998) bring higher returns?",
        ),
        (T("無名火雞", "Unnamed"), T("有名火雞", "Named")),
        lambda r: not _named(r) if r.turkey.official_pardon else None,
    ),
    RankFactor(
        "turquant.name_length",
        "turquant",
        T("名字長度因子", "Name-Length Factor"),
        T("名字字母越多, 報酬越高嗎?", "Does a longer name mean higher returns?"),
        T("字母數", "Letters"),
        lambda r: float(sum(c.isalpha() for c in r.turkey.pardoned_name)) if _named(r) else None,
    ),
    GroupFactor(
        "turquant.phrase_pair",
        "turquant",
        T("成語配對因子", "Idiom-Pair Factor"),
        T(
            "兩隻火雞名字湊成固定詞組 (Mac & Cheese、Liberty Bell) 的年份?",
            "Years when the two names form a set phrase (Mac & Cheese, Liberty Bell)?",
        ),
        (T("湊成詞組", "Set phrase"), T("其他配對", "Other pair")),
        lambda r: r.turkey.pair_style == "phrase" if r.turkey.pair_style != "single" else None,
    ),
    GroupFactor(
        "turquant.minnesota",
        "turquant",
        T("明尼蘇達因子", "Minnesota Factor"),
        T(
            "全美最大火雞產地明尼蘇達送來的火雞, 帶來不同行情嗎?",
            "Do turkeys from Minnesota, the top turkey-producing state, bring a different market?",
        ),
        (T("明尼蘇達", "Minnesota"), T("其他州", "Other states")),
        lambda r: r.turkey.state == "MN" if r.turkey.state else None,
    ),
    GroupFactor(
        "turquant.university",
        "turquant",
        T("大學退休因子", "University-Retirement Factor"),
        T(
            "火雞退休去大學家禽系 (2016 起) 而非農場或迪士尼?",
            "Turkeys retiring to a university poultry program (since 2016) rather than a farm "
            "or Disney?",
        ),
        (T("大學", "University"), T("非大學", "Not university")),
        _university,
    ),
    RankFactor(
        "turketrics.laughter",
        "turketrics",
        T("笑聲指數", "Laughter Index"),
        T(
            "總統赦免演講中 [Laughter] 越多, 之後報酬越高嗎?",
            "Does more [Laughter] in the pardon speech mean higher returns afterwards?",
        ),
        LAUGHS,
        lambda r: _t(r, "laughter"),
    ),
    RankFactor(
        "turketrics.words",
        "turketrics",
        T("演講長度因子", "Speech-Length Factor"),
        T("總統講越久, 市場越好嗎?", "Does a longer speech mean a better market?"),
        WORDS,
        lambda r: _t(r, "words"),
    ),
    RankFactor(
        "turketrics.laugh_density",
        "turketrics",
        T("笑點密度", "Laugh Density"),
        T("每 100 字的笑聲次數", "Laughs per 100 words of the speech"),
        LAUGH_DENSITY,
        lambda r: r.laughs_per_100_words,
    ),
    GroupFactor(
        "turketrics.gobble",
        "turketrics",
        T("現場咯咯叫訊號", "Live-Gobble Signal"),
        T(
            "逐字稿記錄到火雞在典禮上咯咯叫的年份?",
            "Years when the transcript records the turkey gobbling at the ceremony?",
        ),
        (T("有咯咯叫", "Gobbled"), T("沒叫", "Silent")),
        lambda r: r.transcript.gobble_annotations > 0 if r.transcript else None,
    ),
    RankFactor(
        "turketrics.turkey_mentions",
        "turketrics",
        T("火雞提及次數", "Turkey Mentions"),
        T("演講裡說了幾次 turkey", "How many times the speech says turkey"),
        TURKEY_MENTIONS,
        lambda r: _t(r, "turkey_mentions"),
    ),
    RankFactor(
        "turketrics.lead_days",
        "turketrics",
        T("提前赦免天數", "Pardon Lead Time"),
        T(
            "赦免典禮離感恩節越早, 報酬越好嗎?",
            "Does an earlier pardon ceremony mean better returns?",
        ),
        LEAD_DAYS,
        lambda r: None if r.days_before_thanksgiving is None else float(r.days_before_thanksgiving),
    ),
    GroupFactor(
        "politics.party",
        "politics",
        T("政黨因子", "Party Factor"),
        T(
            "共和黨與民主黨總統赦免的火雞, 之後行情不同嗎?",
            "Do turkeys pardoned by Republican and Democratic presidents precede different "
            "markets?",
        ),
        (T("共和黨", "Republican"), T("民主黨", "Democratic")),
        lambda r: r.party == "R",
    ),
    *(
        GroupFactor(
            f"politics.term_year_{k}",
            "politics",
            T(f"任期第 {k} 年", f"Term Year {k}"),
            T(f"總統任期第 {k} 年的火雞", f"Turkeys in year {k} of a presidential term"),
            (T(f"第 {k} 年", f"Year {k}"), T("其他年", "Other years")),
            _term_year_is(k),
        )
        for k in (1, 2, 3, 4)
    ),
    GroupFactor(
        "politics.lame_duck",
        "politics",
        T("跛腳鴨火雞", "Lame-Duck Turkey"),
        T("總統卸任前最後一隻火雞", "The last turkey before a president leaves office"),
        (T("最後一隻", "Last one"), T("其他", "Others")),
        lambda r: r.lame_duck,
    ),
    GroupFactor(
        "politics.election_year",
        "politics",
        T("大選年火雞", "Election-Year Turkey"),
        T("總統大選剛結束的感恩節", "The Thanksgiving right after a presidential election"),
        (T("大選年", "Election year"), T("其他", "Others")),
        lambda r: r.election_year,
    ),
    GroupFactor(
        "calendar.late_thanksgiving",
        "calendar",
        T("晚感恩節效應", "Late-Thanksgiving Effect"),
        T(
            "感恩節落在 11/25 之後 (購物季較短) 的年份",
            "Years when Thanksgiving falls after Nov 25 (a shorter shopping season)",
        ),
        (T("11/25-28", "Nov 25-28"), T("11/22-24", "Nov 22-24")),
        lambda r: r.late_thanksgiving,
    ),
    RankFactor(
        "kitchen.dinner_yoy",
        "kitchen",
        T("晚餐通膨因子", "Dinner Inflation"),
        T("AFBF 感恩節晚餐成本年增率", "AFBF Thanksgiving dinner cost, year over year"),
        T("晚餐成本年增率", "Dinner cost YoY"),
        lambda r: r.dinner_yoy,
    ),
    RankFactor(
        "kitchen.gravy_spread",
        "kitchen",
        T("肉汁利差", "Gravy Spread"),
        T(
            "晚餐通膨減掉 CPI 通膨: 火雞桌比整體物價漲多少",
            "Dinner inflation minus CPI inflation: how much faster the turkey table rose than "
            "prices overall",
        ),
        T("晚餐通膨 - CPI 通膨", "Dinner inflation - CPI inflation"),
        _gravy_spread,
    ),
    RankFactor(
        "kitchen.turkey_ppi_yoy",
        "kitchen",
        T("活火雞價格年增", "Live-Turkey PPI YoY"),
        T("屠宰用火雞 PPI 10 月年增率", "Slaughter turkey PPI, October year over year"),
        PPI_YOY,
        _yoy("turkey_ppi"),
    ),
    RankFactor(
        "kitchen.feed_ppi_yoy",
        "kitchen",
        T("飼料成本年增", "Feed PPI YoY"),
        T("雞與火雞飼料 PPI 10 月年增率", "Chicken and turkey feed PPI, October year over year"),
        PPI_YOY,
        _yoy("feed_ppi"),
    ),
    RankFactor(
        "kitchen.price_to_dinner",
        "kitchen",
        T("本夕比 P/D", "Price-to-Dinner Ratio"),
        T(
            "標普 500 點數除以一頓感恩節晚餐成本, 像本益比一樣預測報酬?",
            "S&P 500 points divided by the cost of one Thanksgiving dinner: does it forecast "
            "returns like a P/E?",
        ),
        T("P/D", "P/D"),
        price_to_dinner,
    ),
    RankFactor(
        "macro.vix",
        "macro",
        T("怕被吃掉指數 (VIX)", "Fear-of-Carving Index"),
        T(
            "感恩節前 VIX 越高, 之後報酬越高嗎?",
            "Does a higher VIX before Thanksgiving mean higher returns afterwards?",
        ),
        T("VIX", "VIX"),
        lambda r: r.macro.get("vix"),
    ),
    GroupFactor(
        "macro.curve_inverted",
        "macro",
        T("肉汁曲線倒掛", "Gravy-Curve Inversion"),
        T(
            "10 年減 2 年殖利率倒掛時的感恩節",
            "Thanksgivings when the 10-year minus 2-year Treasury spread is inverted",
        ),
        (T("倒掛", "Inverted"), T("正常", "Normal")),
        _curve_inverted,
    ),
    RankFactor(
        "macro.dgs10",
        "macro",
        T("10 年期殖利率", "10Y Yield"),
        T("感恩節前 10 年期公債殖利率", "The 10-year Treasury yield before Thanksgiving"),
        T("殖利率 (%)", "Yield (%)"),
        lambda r: r.macro.get("dgs10"),
    ),
)
"""Predictive factors, each tested against the primary asset at every factor horizon."""


TREND_FEATURES: tuple[RankFactor, ...] = (
    RankFactor(
        "trend.laughter",
        "trend",
        T("笑聲通膨", "Laughter Inflation"),
        T("赦免演講的笑聲次數隨年份上升嗎?", "Do pardon speeches get more laughs over the years?"),
        LAUGHS,
        lambda r: _t(r, "laughter"),
    ),
    RankFactor(
        "trend.words",
        "trend",
        T("演講膨脹", "Speech Bloat"),
        T("赦免演講越講越長嗎?", "Are pardon speeches getting longer?"),
        WORDS,
        lambda r: _t(r, "words"),
    ),
    RankFactor(
        "trend.laugh_density",
        "trend",
        T("笑點密度趨勢", "Laugh-Density Trend"),
        T("每百字笑聲隨年份變化", "Laughs per 100 words over the years"),
        LAUGH_DENSITY,
        lambda r: r.laughs_per_100_words,
    ),
    RankFactor(
        "trend.weight",
        "trend",
        T("火雞體重趨勢", "Turkey Weight Trend"),
        T("被赦免的火雞越來越重嗎?", "Are pardoned turkeys getting heavier?"),
        WEIGHT,
        lambda r: r.turkey.pardoned_weight_lb,
    ),
    RankFactor(
        "trend.lead_days",
        "trend",
        T("赦免越來越早?", "Pardon Lead-Time Trend"),
        T(
            "典禮離感恩節的天數隨年份變化",
            "Days between the ceremony and Thanksgiving over the years",
        ),
        LEAD_DAYS,
        lambda r: None if r.days_before_thanksgiving is None else float(r.days_before_thanksgiving),
    ),
    RankFactor(
        "trend.food_names",
        "trend",
        T("名字食物化", "Menu-ification of Names"),
        T(
            "火雞名字越來越像菜單嗎?(1 = 食物名字)",
            "Are turkey names turning into a menu? (1 = food name)",
        ),
        T("食物名字", "Food name"),
        lambda r: float(r.turkey.name_theme == "food") if _named(r) else None,
    ),
    RankFactor(
        "trend.university",
        "trend",
        T("退休學院化", "Academic Retirement"),
        T(
            "火雞退休地點從農場、迪士尼轉向大學?(1 = 大學)",
            "Are retirements moving from farms and Disney to universities? (1 = university)",
        ),
        T("大學", "University"),
        lambda r: None if (u := _university(r)) is None else float(u),
    ),
    RankFactor(
        "trend.turkey_mentions",
        "trend",
        T("火雞存在感", "Turkey Mentions Trend"),
        T("演講中提到 turkey 的次數隨年份變化", "Mentions of turkey in the speech over the years"),
        TURKEY_MENTIONS,
        lambda r: _t(r, "turkey_mentions"),
    ),
)
"""Drifts in the tradition itself, each tested against the calendar year."""


@dataclass(frozen=True, slots=True)
class SpuriousPair:
    id: str
    name: T
    question: T
    x_label: T
    y_label: T
    x: Callable[[YearRecord], float | None]
    y: Callable[[YearRecord], float | None]


SPURIOUS: tuple[SpuriousPair, ...] = (
    SpuriousPair(
        "spurious.laughter_spx",
        T("笑聲撐起標普", "Laughter Holds Up the S&P"),
        T(
            "笑聲次數和標普 500 點數一起長大, 是因果嗎?",
            "Laughs and S&P 500 points grow together: is it cause and effect?",
        ),
        LAUGHS,
        SPX_POINTS,
        lambda r: _t(r, "laughter"),
        lambda r: r.levels.get("spx"),
    ),
    SpuriousPair(
        "spurious.weight_dinner",
        T("肥火雞推升晚餐價", "Fat Turkeys Raise Dinner Prices"),
        T("火雞變重, 晚餐就變貴?", "A heavier turkey, a pricier dinner?"),
        WEIGHT,
        DINNER_USD,
        lambda r: r.turkey.pardoned_weight_lb,
        lambda r: r.dinner.classic_dinner_usd if r.dinner else None,
    ),
    SpuriousPair(
        "spurious.words_nasdaq",
        T("演講字數驅動那斯達克", "Speech Length Drives Nasdaq"),
        T(
            "總統多講一個字, 那斯達克多漲幾點?",
            "How many Nasdaq points does each extra word of the speech add?",
        ),
        WORDS,
        T("那斯達克點數", "Nasdaq points"),
        lambda r: _t(r, "words"),
        lambda r: r.levels.get("nasdaq"),
    ),
    SpuriousPair(
        "spurious.dinner_spx",
        T("晚餐成本就是大盤", "Dinner Cost Is the Market"),
        T(
            "感恩節晚餐越貴, 標普越高?",
            "The pricier the Thanksgiving dinner, the higher the S&P?",
        ),
        DINNER_USD,
        SPX_POINTS,
        lambda r: r.dinner.classic_dinner_usd if r.dinner else None,
        lambda r: r.levels.get("spx"),
    ),
)
"""Trending series that correlate in levels but not in year-over-year changes."""


def _point(r: YearRecord, **values: float) -> Json:
    # An unnamed turkey has an empty label; the site renders it in the reader's language.
    return {"year": r.year, "label": r.turkey.pardoned_name, **values}


def _target(
    records: Sequence[YearRecord], asset: str, horizon: str
) -> list[tuple[YearRecord, float]]:
    out = []
    for r in records:
        v = r.returns[asset][horizon]
        if v is not None:
            out.append((r, v))
    return out


def _latest_record(records: Sequence[YearRecord]) -> YearRecord:
    return records[-1]


def evaluate_factor(
    f: Factor, records: Sequence[YearRecord], asset: str, horizon: str, rng: random.Random, n: int
) -> Result | None:
    data = _target(records, asset, horizon)
    target = f"{asset}:{horizon}"
    what = T(
        f"之後 {ASSET_NAME[asset].zh} {HORIZON_NAME[horizon].zh}",
        f"{ASSET_NAME[asset].en} over the next {HORIZON_NAME[horizon].en}",
    )
    returns_en = f"{ASSET_NAME[asset].en} return over the next {HORIZON_NAME[horizon].en}"
    latest = _latest_record(records)
    if isinstance(f, GroupFactor):
        a = [(r, y) for r, y in data if f.split(r) is True]
        b = [(r, y) for r, y in data if f.split(r) is False]
        if len(a) < MIN_GROUP or len(b) < MIN_GROUP:
            return None
        t = group_test([y for _, y in a], [y for _, y in b], rng, n)
        side = f.split(latest)
        la, lb = f.labels
        return Result(
            id=f"{f.id}.{asset}.{horizon}",
            family=f.family,
            method="group",
            name_zh=f.name.zh,
            name_en=f.name.en,
            question_zh=f.question.zh,
            question_en=f.question.en,
            target=target,
            n=t.n_a + t.n_b,
            effect=t.diff,
            effect_label="平均報酬差",
            p=t.p,
            summary_zh=(
                f"{la.zh} ({t.n_a} 年) {what.zh}平均 {t.mean_a:+.1%}、上漲 {t.hit_a:.0%}; "
                f"{lb.zh} ({t.n_b} 年) 平均 {t.mean_b:+.1%}、上漲 {t.hit_b:.0%}, "
                f"差 {t.diff:+.1%}"
            ),
            summary_en=(
                f"{la.en} ({t.n_a} years): {what.en} averaged {t.mean_a:+.1%}, up in "
                f"{t.hit_a:.0%}; {lb.en} ({t.n_b} years) averaged {t.mean_b:+.1%}, up in "
                f"{t.hit_b:.0%}; difference {t.diff:+.1%}"
            ),
            chart={
                "type": "groups",
                "groups": [
                    {
                        "label": label.zh,
                        "label_en": label.en,
                        "mean": mean,
                        "hit": hit,
                        "n": size,
                        "points": [_point(r, value=y) for r, y in rows],
                    }
                    for label, mean, hit, size, rows in (
                        (la, t.mean_a, t.hit_a, t.n_a, a),
                        (lb, t.mean_b, t.hit_b, t.n_b, b),
                    )
                ],
            },
            latest=None
            if side is None
            else {
                "year": latest.year,
                "group": la.zh if side else lb.zh,
                "group_en": la.en if side else lb.en,
                "group_mean": t.mean_a if side else t.mean_b,
                "overall_mean": statistics.fmean(y for _, y in data),
            },
        )
    pairs = [(r, x, y) for r, y in data if (x := f.feature(r)) is not None]
    if len(pairs) < MIN_PAIRS:
        return None
    t2 = rank_test([x for _, x, _ in pairs], [y for _, _, y in pairs], rng, n)
    lx = f.feature(latest)
    xs = sorted(x for _, x, _ in pairs)
    return Result(
        id=f"{f.id}.{asset}.{horizon}",
        family=f.family,
        method="rank",
        name_zh=f.name.zh,
        name_en=f.name.en,
        question_zh=f.question.zh,
        question_en=f.question.en,
        target=target,
        n=t2.n,
        effect=t2.rho,
        effect_label="Spearman rho",
        p=t2.p,
        summary_zh=f"{f.x_label.zh}與{what.zh}報酬的等級相關 rho = {t2.rho:+.2f} (n={t2.n})",
        summary_en=(
            f"Rank correlation of {f.x_label.en} with the {returns_en}: "
            f"rho = {t2.rho:+.2f} (n={t2.n})"
        ),
        chart={
            "type": "scatter",
            "x_label": f.x_label.zh,
            "x_label_en": f.x_label.en,
            "y_label": f"{what.zh}報酬",
            "y_label_en": returns_en[0].upper() + returns_en[1:],
            "points": [_point(r, x=x, y=y) for r, x, y in pairs],
        },
        latest=None
        if lx is None
        else {
            "year": latest.year,
            "value": lx,
            "percentile": sum(v <= lx for v in xs) / len(xs),
            "rho": t2.rho,
        },
    )


def evaluate_baseline(
    records: Sequence[YearRecord],
    asset: str,
    series: Series,
    horizon_key: str,
    rng: random.Random,
    n: int,
) -> Result | None:
    horizon = next(h for h in HORIZONS if h.key == horizon_key)
    data = _target(records, asset, horizon_key)
    if len(data) < MIN_PAIRS:
        return None
    pools = [year_pool(series, r.year, horizon) for r, _ in data]
    keep = [(rv, p) for rv, p in zip(data, pools, strict=True) if p]
    t = baseline_test([y for (_, y), _ in keep], [p for _, p in keep], rng, n)
    a, h = ASSET_NAME[asset], HORIZON_NAME[horizon_key]
    return Result(
        id=f"gobblealpha.{asset}.{horizon_key}",
        family="gobblealpha",
        method="baseline",
        name_zh=f"GobbleAlpha: {a.zh} {h.zh}",
        name_en=f"GobbleAlpha: {a.en}, {h.en}",
        question_zh=f"感恩節後買進 {a.zh}, 持有 {h.zh}, 有沒有贏過同年隨便挑一天買進?",
        question_en=(
            f"Buy {a.en} after Thanksgiving and hold for {h.en}: does it beat buying on a "
            "random day of the same year?"
        ),
        target=f"{asset}:{horizon_key}",
        n=t.n,
        effect=t.excess,
        effect_label="超額報酬",
        p=t.p,
        summary_zh=(
            f"感恩節後 {h.zh} 平均 {t.mean:+.1%} (上漲 {t.hit:.0%} 的年份), "
            f"同年隨機一天買進平均 {t.baseline_mean:+.1%} (上漲 {t.baseline_hit:.0%}), "
            f"GobbleAlpha {t.excess:+.1%}"
        ),
        summary_en=(
            f"After Thanksgiving, {h.en} averaged {t.mean:+.1%} (up in {t.hit:.0%} of years); "
            f"a random start in the same year averaged {t.baseline_mean:+.1%} "
            f"(up in {t.baseline_hit:.0%}); GobbleAlpha {t.excess:+.1%}"
        ),
        chart={
            "type": "bars",
            "baseline": t.baseline_mean,
            "points": [_point(r, value=y) for (r, y), _ in keep],
        },
        extra={
            "mean": t.mean,
            "hit": t.hit,
            "baseline_mean": t.baseline_mean,
            "baseline_hit": t.baseline_hit,
        },
    )


def evaluate_trend(
    f: RankFactor, records: Sequence[YearRecord], rng: random.Random, n: int
) -> Result | None:
    pts = [(r, x) for r in records if (x := f.feature(r)) is not None]
    if len(pts) < MIN_PAIRS:
        return None
    t = rank_test([float(r.year) for r, _ in pts], [x for _, x in pts], rng, n)
    third = max(1, len(pts) // 3)
    early = statistics.fmean(x for _, x in pts[:third])
    late = statistics.fmean(x for _, x in pts[-third:])
    first_span = f"{pts[0][0].year}-{pts[third - 1][0].year}"
    last_span = f"{pts[-third][0].year}-{pts[-1][0].year}"
    return Result(
        id=f.id,
        family="trend",
        method="trend",
        name_zh=f.name.zh,
        name_en=f.name.en,
        question_zh=f.question.zh,
        question_en=f.question.en,
        target=None,
        n=t.n,
        effect=t.rho,
        effect_label="與年份的 Spearman rho",
        p=t.p,
        summary_zh=(
            f"{f.x_label.zh}與年份 rho = {t.rho:+.2f}; "
            f"{first_span} 平均 {early:.3g} → {last_span} 平均 {late:.3g}"
        ),
        summary_en=(
            f"{f.x_label.en} vs year rho = {t.rho:+.2f}; "
            f"{first_span} mean {early:.3g} → {last_span} mean {late:.3g}"
        ),
        chart={
            "type": "scatter",
            "x_label": "年份",
            "x_label_en": "Year",
            "y_label": f.x_label.zh,
            "y_label_en": f.x_label.en,
            "points": [_point(r, x=float(r.year), y=x) for r, x in pts],
        },
        extra={"early_mean": early, "late_mean": late},
    )


def evaluate_spurious(s: SpuriousPair, records: Sequence[YearRecord]) -> Result | None:
    pts = [(r, x, y) for r in records if (x := s.x(r)) is not None and (y := s.y(r)) is not None]
    if len(pts) < MIN_PAIRS:
        return None
    levels_r = pearson([x for _, x, _ in pts], [y for _, _, y in pts])
    diffs = [
        (b[1] - a[1], b[2] - a[2]) for a, b in itertools.pairwise(pts) if b[0].year == a[0].year + 1
    ]
    diff_r = (
        pearson([d[0] for d in diffs], [d[1] for d in diffs])
        if len(diffs) >= MIN_PAIRS
        else math.nan
    )
    return Result(
        id=s.id,
        family="spurious",
        method="spurious",
        name_zh=s.name.zh,
        name_en=s.name.en,
        question_zh=s.question.zh,
        question_en=s.question.en,
        target=None,
        n=len(pts),
        effect=levels_r,
        effect_label="水準相關 r",
        p=math.nan,
        summary_zh=(
            f"水準值相關 r = {levels_r:+.2f}, 看似驚人; 改看逐年變化, 相關只剩 r = {diff_r:+.2f}, "
            "兩者都只是隨時間上升"
        ),
        summary_en=(
            f"Levels correlate at r = {levels_r:+.2f}, which looks striking; year-over-year "
            f"changes correlate at only r = {diff_r:+.2f}, because both simply rise over time"
        ),
        chart={
            "type": "scatter",
            "x_label": s.x_label.zh,
            "x_label_en": s.x_label.en,
            "y_label": s.y_label.zh,
            "y_label_en": s.y_label.en,
            "points": [_point(r, x=x, y=y) for r, x, y in pts],
        },
        extra={"levels_r": levels_r, "diff_r": diff_r, "n_diffs": len(diffs)},
    )


def evaluate_all(
    records: Sequence[YearRecord], assets: dict[str, Series], seed: int, n: int
) -> list[Result]:
    """Run every indicator; grade predictive tests with one BH pool and trends with another."""
    rng = random.Random(seed)
    predictive: list[Result] = []
    for a in ASSETS:
        for h in HORIZONS:
            if (res := evaluate_baseline(records, a.key, assets[a.key], h.key, rng, n)) is not None:
                predictive.append(res)
    for f in FACTORS:
        for h_key in FACTOR_HORIZONS:
            if (res := evaluate_factor(f, records, PRIMARY_ASSET, h_key, rng, n)) is not None:
                predictive.append(res)
    trends = [
        res for f in TREND_FEATURES if (res := evaluate_trend(f, records, rng, n)) is not None
    ]
    spurious = [res for s in SPURIOUS if (res := evaluate_spurious(s, records)) is not None]
    return [*_graded(predictive), *_graded(trends), *spurious]


def _graded(results: list[Result]) -> list[Result]:
    qs = benjamini_hochberg([r.p for r in results])
    return [
        replace(r, q=q, grade=grade(r.p, q, FDR_LEVEL)) for r, q in zip(results, qs, strict=True)
    ]
