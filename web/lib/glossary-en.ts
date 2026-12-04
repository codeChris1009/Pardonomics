// English glossary text; keys and shape are fixed by the Glossary type and mirror glossary-zh.ts
import type { Glossary } from "./glossary";

export const EN = {
  terms: {
    excess: {
      label: "Excess return",
      one: "The average return of buying after Thanksgiving, minus the average return of buying on a random day of the same year",
      read: "Positive = the Thanksgiving start beat other days of the same year; negative = it lost; near 0 = no different from picking a day at random, so no turkey magic",
      how: "Each year, every same-length return starting on any trading day of that year goes into a pool; one is drawn per year, averaged, and the draw is repeated thousands of times. The mean of those averages is the baseline: it keeps each year's market climate and only shuffles the buy date",
    },
    group_diff: {
      label: "Mean difference",
      one: "The average return after the first group of years, minus the average after the second group",
      read: "For the party factor, -0.4% means Republican years trailed Democratic years by 0.4 percentage points; the sign only gives the direction, the evidence grade says whether it is more than chance",
      how: "Group labels are shuffled thousands of times and the gap recomputed each time; where the real gap falls in that random distribution gives the p-value (a permutation test), with no normality assumption",
    },
    rho: {
      label: "Spearman rho",
      one: "How closely the rankings of two things rise and fall together, from -1 to +1",
      read: "+1 = bigger is better, in perfect order; -1 = bigger is worse; 0 = no monotonic relationship; |rho| < 0.2 usually means no relationship",
      how: "Both series are replaced by their ranks before correlating, so one or two extreme years cannot dominate; the p-value comes from shuffling the pairs thousands of times",
    },
    trend_rho: {
      label: "Trend rho (vs year)",
      one: "Whether the tradition itself drifts steadily up or down over the years",
      read: "Positive = larger in recent years (speeches getting longer, say); negative = getting smaller; this group does not forecast markets, it only describes how the tradition changes",
      how: "Rank correlation of the measure against the year, with evidence grades corrected for multiple testing within the trend pool",
    },
    level_r: {
      label: "Level r",
      one: "The correlation of the raw values of two series, used for the spurious-correlation exhibits",
      read: "Two things that both grow over time always look highly correlated in levels; check the differenced r next to it, near-zero correlation of yearly changes is the real story",
      how: "Pearson correlation; differenced r swaps each series for this year minus last year and correlates again, which removes the shared time trend",
    },
    diff_r: {
      label: "Differenced r",
      one: "The correlation after both series are turned into year-over-year changes",
      read: "Near 0 means the level correlation was an illusion created by both growing over time",
      how: "First differences of x and y (this year minus last year), then Pearson correlation",
    },
    n: {
      label: "Sample size n",
      one: "The number of years actually used in the calculation",
      read: "The data starts in 1987, but not every year has every field (no early transcripts, only a decade or so of Bitcoin); the smaller n is, the shakier the conclusion",
      how: "Only years with both the factor value and the return count; group factors need at least 3 years per group and correlation factors at least 8 pairs before they are tested",
    },
    p: {
      label: "p-value",
      one: "If there were no effect at all, the chance of a result at least this extreme by luck alone",
      read: "Smaller means less like chance; 0.05 is the usual cutoff, but test over 100 indicators and a few will pass by luck, which is why the q-value matters",
      how: "Permutation test or resampling (10,000 runs each by default, with a fixed random seed so results reproduce), two-sided",
    },
    q: {
      label: "q-value (FDR)",
      one: "The p-value corrected for testing many indicators at once",
      read: "Only q < 0.05 counts as significant: among everything flagged significant, the expected share of false alarms is at most 5%",
      how: "The Benjamini-Hochberg procedure, with every predictive indicator corrected in one pool; trend indicators form a pool of their own",
    },
    grade: {
      label: "Evidence grade",
      one: "The p-value and q-value translated into four plain-language grades",
      read: "Significant (q < 0.05) > Likely chance (p < 0.05 but not after correction) > Weak (p 0.05 to 0.10) > Pure chance (p ≥ 0.10)",
      how: "Grades depend only on p and q, not on effect size; significant does not mean useful, the history is only about 40 years long",
    },
    horizon: {
      label: "Horizon",
      one: "How long the position is held after buying at the last close before Thanksgiving",
      read: "Thanksgiving week = Tuesday close to Black Friday close; the rest are 1, 3, 6 and 12 months (30, 91, 182 and 365 days); factor indicators use only 3 and 6 months",
      how: "The start is the close of the last trading day before Thanksgiving, the end is the nearest close after the holding period; returns exclude dividends",
    },
    percentile: {
      label: "Percentile",
      one: "Where this year's value ranks among all years",
      read: "36th percentile = larger than 36% of years; it locates the value, it does not forecast",
      how: "The position of this year's value in the empirical cumulative distribution of all years",
    },
    tilt: {
      label: "Tilt (bullish / bearish)",
      one: "How much the historical average return of this year's group differs from the all-years average",
      read: "Positive counts as bullish, negative as bearish; most factors grade as pure chance, so this reading is for fun only",
      how: "The group's historical 6-month S&P 500 average return minus the all-years average",
    },
  },
  gradeTerm: {
    significant: "Survives multiple-testing correction across the catalogue, so luck is unlikely; still only about 40 years of history",
    fragile: "Looks like an effect on its own, but with this many indicators tested, a result like this by luck is common",
    weak: "A faint hint, not enough to conclude anything",
    noise: "No different from a random split; treat it as coincidence",
  },
  families: {
    gobblealpha: {
      one: "Does buying after Thanksgiving beat buying on a random day of the same year?",
      read: "Seasonality tests over 9 markets x 5 horizons; values are excess returns",
    },
    turquant: {
      one: "Traits of the turkey itself: weight, name, origin, retirement home",
      read: "How these traits relate to returns over the next 3 and 6 months; playful hypotheses held to strict tests",
    },
    turketrics: {
      one: "Measurements of the ceremony and the speech: laughter, length, gobbles, lead time",
      read: "Counted from markers like [Laughter] in the official transcripts",
    },
    politics: {
      one: "Who does the pardoning: party, year of the term, election year",
      read: "Group comparisons; values are the difference in average returns between the two groups",
    },
    calendar: {
      one: "Which date Thanksgiving falls on",
      read: "Thanksgiving is the fourth Thursday of November, between the 22nd and 28th; the later it is, the shorter the shopping season",
    },
    kitchen: {
      one: "The economics of the turkey table: dinner cost, turkey and feed prices",
      read: "Sources are the AFBF dinner survey and US Bureau of Labor Statistics PPI and CPI",
    },
    macro: {
      one: "The macro backdrop before Thanksgiving: the fear gauge and the yield curve",
      read: "A control group: if turkey factors do no better than these common macro variables, they look even more like chance",
    },
    trend: {
      one: "Long-run changes in the tradition itself: longer speeches? heavier turkeys?",
      read: "Tested against the year, with no market forecast; a few of these are real trends",
    },
    spurious: {
      one: "Deliberately misleading correlations: two things that both grow over time look related",
      read: "Teaching exhibits with no evidence grade; the differenced r exposes them",
    },
  },
  assetNote: {
    spx: "the S&P 500 is the large-cap US benchmark and the default market for every factor indicator",
    nasdaq: "the Nasdaq Composite leans toward tech",
    dji: "the Dow Jones Industrial Average, 30 price-weighted blue chips",
    rut: "the Russell 2000 tracks US small caps, often cited for the January effect",
    hrl: "Hormel Foods, whose Jennie-O is one of the largest US turkey brands",
    tsn: "Tyson Foods, one of the largest US meat companies, also a turkey producer",
    gold: "gold futures, a non-equity comparison",
    oil: "WTI crude futures; Thanksgiving is the peak of US road travel",
    btc: "Bitcoin, priced only since the 2010s, so it has the fewest years",
  },
  alphaOne: (note: string) => `Buy at the last close before Thanksgiving; ${note}`,
  factors: {
    "turquant.weight": {
      one: "The weight of the pardoned turkey, in pounds",
      read: "Positive rho = heavier turkeys preceded bigger gains; official and press weights sometimes differ, the verified value wins",
      how: "Spearman rank correlation of weight with the later return; weights come from NTF press releases and White House announcements",
    },
    "turquant.food_name": {
      one: "Whether the turkey is named after food (Popcorn, Mac, Cheese…)",
      read: "Value = average return in food-name years minus other-name years",
      how: "Names were labelled by hand for 1987-2026 and by the naming.py rules after that; unnamed years are left out",
    },
    "turquant.patriotic_name": {
      one: "Whether the turkey has a patriotic name (Liberty, Freedom, Courage…)",
      read: "Value = average return in patriotic-name years minus other-name years",
      how: "Classified like the food-name factor; unnamed years are left out",
    },
    "turquant.unnamed": {
      one: "Officially pardoned turkeys whose names were never announced (mostly 1989-1998)",
      read: "Value = average return in unnamed years minus named years; the unnamed years cluster in the 1990s and overlap that bull market",
      how: "Only years with an official pardon, split by whether the name field is empty",
    },
    "turquant.name_length": {
      one: "The number of letters in the pardoned turkey's name",
      read: "Positive rho = longer names preceded bigger gains",
      how: "Counts letters only, not spaces or symbols, then rank-correlates with the return",
    },
    "turquant.phrase_pair": {
      one: "The two turkeys' names form a set phrase (Mac & Cheese, Liberty & Bell)",
      read: "Value = average return in set-phrase years minus other pairings",
      how: "Pair types: phrase, rhyme, alliteration, shared theme; years with a single turkey are left out",
    },
    "turquant.minnesota": {
      one: "Whether the turkey came from Minnesota, the top turkey-producing state",
      read: "Value = average return in Minnesota years minus other states",
      how: "Split by the turkey's home state; years with an unknown origin are left out",
    },
    "turquant.university": {
      one: "The turkey retired to a university poultry program (the custom since 2016) instead of a farm or Disney",
      read: "Value = average return in university years minus the rest; university years are all in the last decade and overlap recent markets",
      how: "A destination containing University or Virginia Tech counts as a university",
    },
    "turketrics.laughter": {
      one: "How many times the official transcript marks [Laughter]",
      read: "Positive rho = the funnier the president, the bigger the later gains",
      how: "Bracketed annotations containing laughter, from GovInfo or the American Presidency Project; the two give identical counts for 2024",
    },
    "turketrics.words": {
      one: "The word count of the president's pardon speech",
      read: "Positive rho = longer speeches preceded bigger gains",
      how: "Words in the transcript body, excluding titles and annotations",
    },
    "turketrics.laugh_density": {
      one: "Laughs per 100 words",
      read: "Fairer than raw laughs: with speeches of different lengths, it measures how dense the jokes are",
      how: "Laughs / words x 100, then rank-correlated with the return",
    },
    "turketrics.gobble": {
      one: "Whether the transcript records the turkey gobbling during the ceremony",
      read: "Value = average return in gobbling years minus silent years",
      how: "Bracketed annotations containing gobble, such as [A turkey gobbled.]",
    },
    "turketrics.turkey_mentions": {
      one: "How many times the speech says turkey",
      read: "Positive rho = more turkey talk preceded bigger gains",
      how: "Occurrences of turkey or turkeys in the transcript body, case-insensitive",
    },
    "turketrics.lead_days": {
      one: "How many days before Thanksgiving the pardon ceremony took place",
      read: "Positive rho = earlier pardons preceded bigger gains",
      how: "Thanksgiving date minus ceremony date; the ceremony date comes from the GovInfo record first",
    },
    "politics.party": {
      one: "The party of the president who pardoned the turkey",
      read: "Value = average return in Republican years minus Democratic years",
      how: "Presidents and parties come from Wikidata; each year goes to whoever was in office on Thanksgiving",
    },
    "politics.term_year_1": {
      one: "Thanksgiving in the first year of a presidential term",
      read: "Value = average return in year 1 minus all other years; compare with Wall Street's presidential cycle",
      how: "Term year = (Thanksgiving year - inauguration year) mod 4 + 1, so a second term cycles the same way",
    },
    "politics.term_year_2": {
      one: "Thanksgiving in the second year of a term (the midterm year)",
      read: "Value = average return in year 2 minus all other years",
      how: "Term year is derived from the inauguration date",
    },
    "politics.term_year_3": {
      one: "Thanksgiving in the third year of a term",
      read: "Value = average return in year 3 minus all other years; presidential-cycle theory calls this the strongest year",
      how: "Term year is derived from the inauguration date",
    },
    "politics.term_year_4": {
      one: "Thanksgiving in the fourth year of a term (the election year)",
      read: "Value = average return in year 4 minus all other years",
      how: "Term year is derived from the inauguration date",
    },
    "politics.lame_duck": {
      one: "The last turkey a president pardons before leaving office",
      read: "Value = average return after a last turkey minus all other years",
      how: "Years when the term ends the next January and someone else takes over; the first term of a re-elected president does not count",
    },
    "politics.election_year": {
      one: "The Thanksgiving right after a presidential election",
      read: "Value = average return in election years minus all other years",
      how: "Thanksgiving in a presidential election year (every 4 years)",
    },
    "calendar.late_thanksgiving": {
      one: "Thanksgiving falls after November 25, so the holiday shopping season is shorter",
      read: "Value = average return after a late Thanksgiving (Nov 25-28) minus an early one (Nov 22-24)",
      how: "The Thanksgiving date follows from the calendar rule",
    },
    "kitchen.dinner_yoy": {
      one: "Year-over-year change in the AFBF cost of a Thanksgiving dinner for 10",
      read: "Positive rho = pricier dinners preceded bigger gains",
      how: "AFBF's annual classic-dinner total, this year divided by last year minus 1",
    },
    "kitchen.gravy_spread": {
      one: "Dinner inflation minus overall CPI inflation",
      read: "Positive = the turkey table rose faster than prices in general; positive rho = a wider gap preceded bigger gains",
      how: "AFBF dinner YoY - October CPI YoY",
    },
    "kitchen.turkey_ppi_yoy": {
      one: "October year-over-year change in the producer price index (PPI) for slaughter turkeys",
      read: "Positive rho = rising wholesale turkey prices preceded bigger gains",
      how: "US Bureau of Labor Statistics PPI, via FRED",
    },
    "kitchen.feed_ppi_yoy": {
      one: "October year-over-year change in the chicken and turkey feed PPI",
      read: "Positive rho = rising feed costs preceded bigger gains",
      how: "US Bureau of Labor Statistics PPI, via FRED",
    },
    "kitchen.price_to_dinner": {
      one: "Price-to-Dinner P/D: S&P 500 points divided by the price of one Thanksgiving dinner",
      read: "Like a P/E ratio: high = stocks are expensive relative to dinner; negative rho means expensive markets gained less afterwards",
      how: "S&P 500 close before Thanksgiving / AFBF dinner total, then rank-correlated with the later return",
    },
    "macro.vix": {
      one: "The VIX fear gauge before Thanksgiving (here, the Fear-of-Carving Index)",
      read: "Positive rho = more fear preceded bigger gains, in the spirit of being greedy when others are fearful",
      how: "The last VIX close before Thanksgiving, via FRED",
    },
    "macro.curve_inverted": {
      one: "Whether the 10-year minus 2-year Treasury spread is inverted (< 0)",
      read: "Value = average return in inverted years minus normal years; an inversion is often read as a recession warning",
      how: "The 10-year minus 2-year spread before Thanksgiving, via FRED",
    },
    "macro.dgs10": {
      one: "The 10-year US Treasury yield before Thanksgiving",
      read: "Positive rho = higher yields preceded bigger gains",
      how: "FRED DGS10, the last reading before Thanksgiving",
    },
    "trend.laughter": {
      one: "Laughs in the pardon speech over the years",
      read: "Positive = presidents are getting better at (or keener on) getting laughs",
      how: "Rank correlation of laughs with the year",
    },
    "trend.words": {
      one: "Word count of the pardon speech over the years",
      read: "Positive = speeches are getting longer",
      how: "Rank correlation of word count with the year",
    },
    "trend.laugh_density": {
      one: "Laughs per 100 words over the years",
      read: "Positive = the jokes are getting denser",
      how: "Rank correlation of laughs per 100 words with the year",
    },
    "trend.weight": {
      one: "The pardoned turkey's weight over the years",
      read: "Positive = turkeys are getting heavier",
      how: "Rank correlation of weight with the year",
    },
    "trend.lead_days": {
      one: "How many days before Thanksgiving the ceremony is held, over the years",
      read: "Positive = pardons are happening earlier",
      how: "Rank correlation of lead days with the year",
    },
    "trend.food_names": {
      one: "The share of turkeys with food names over the years",
      read: "Positive = names are turning into a menu",
      how: "Food name = 1, anything else = 0, rank-correlated with the year",
    },
    "trend.university": {
      one: "The share of turkeys retiring to universities over the years",
      read: "Positive = retirement is going academic",
      how: "University = 1, anything else = 0, rank-correlated with the year",
    },
    "trend.turkey_mentions": {
      one: "Mentions of turkey in the speech over the years",
      read: "Positive = the turkey is getting more airtime at its own ceremony",
      how: "Rank correlation of turkey mentions with the year",
    },
    "spurious.laughter_spx": {
      one: "Laughs and S&P 500 points grow up together",
      read: "The level correlation is high, but yearly changes are unrelated: presidential jokes do not lift the market",
      how: "Pearson r of laughs and S&P points, against the r of their year-over-year changes",
    },
    "spurious.weight_dinner": {
      one: "Turkey weight and dinner cost rise together",
      read: "Inflation makes dinner pricier and breeding makes turkeys heavier, each on its own over time",
      how: "Pearson r of weight and the AFBF dinner total, against the differenced r",
    },
    "spurious.words_nasdaq": {
      one: "Speech length and Nasdaq points grow together",
      read: "One more word from the president does not add a point to the Nasdaq",
      how: "Pearson r of word count and Nasdaq points, against the differenced r",
    },
    "spurious.dinner_spx": {
      one: "Thanksgiving dinner cost and S&P 500 points rise together",
      read: "Both are nominal prices that grow with inflation and time",
      how: "Pearson r of the dinner total and S&P points, against the differenced r",
    },
  },
} satisfies Glossary;
