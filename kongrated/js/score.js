/* Kong Rated scoring, pilot v2.
   firms.json stores facts. This file is the only place points are assigned.
   An unverified line is left out of that dimension's average.
   A dimension with no verified lines is left out, and the other weights are rescaled to 100%. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.KongScore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var WEIGHTS = {
    rules: 0.25,
    cost: 0.25,
    payout: 0.2,
    platform: 0.2,
    transparency: 0.05,
    support: 0.05
  };
  var LABELS = {
    rules: "Rules",
    cost: "Cost and value",
    payout: "Payout terms",
    platform: "Platform and execution",
    transparency: "Transparency",
    support: "Support"
  };
  var MONTHS = 2;
  var FX = {
    base: "EUR",
    quote: "USD",
    rate: 1.0733,
    rateDate: "2026-12-15",
    checkDate: "2026-12-16",
    source: "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html",
    note: "ECB reference rate, 1 EUR = 1.0733 USD, published 15 December 2026. The ECB USD chart has no rate for 16 December 2026, so this is the latest rate on the check date."
  };

  var TABLES = {
    months: MONTHS,
    rules: [
      ["Drawdown type", "Static 2.5. End-of-day trailing 1.5. Intraday trailing 0.5. Trailing with the timing unstated 0.5. Not verified: left out of the average."],
      ["Max loss", "10% or more 2.0. 8% to under 10% 1.5. 6% to under 8% 1.0. 4% to under 6% 0.5. Under 4% 0.2. Not verified: left out. Dollar limits are a percent of the scored account."],
      ["Daily loss", "No daily limit 1.5. A pause that does not fail the account 1.0. A hard limit of 5% or more 1.2. Hard 4% to under 5% 0.8. Hard 3% to under 4% 0.4. Hard under 3% 0.1. Not verified: left out."],
      ["Consistency", "None on the evaluation or the funded account 1.5. Evaluation only 1.0. On the funded account, or on both 0.3. Not verified: left out."],
      ["Minimum days", "0 or 1 day 1.0. 2 or 3 days 0.6. 4 or 5 days 0.3. 6 or more 0. Not verified: left out."],
      ["Time limit", "None 1.0. More than 90 days 0.6. 31 to 90 days 0.4. 30 days or less 0.2. Not verified: left out. An inactivity expiry is not a time limit."],
      ["News", "Allowed on the funded account 0.3. A short window, or allowed except a named tactic 0.15. Banned 0. Not verified: left out."],
      ["Weekend or overnight", "Allowed on the funded account 0.2. Only with an add-on, or only some instruments 0.1. Banned 0. Not verified: left out."]
    ],
    cost: [
      ["Fee versus account", "All-in fee in USD, divided by the scored account. Under 0.40% is 4.0. Under 0.70% is 3.2. Under 1.00% is 2.4. Under 1.50% is 1.6. Under 2.50% is 0.8. 2.50% or more is 0.2. Not verified: left out."],
      ["How the fee is counted", "One-time fee plus any required activation fee. A monthly plan uses " + MONTHS + " times the monthly fee, plus activation. Two months is the same assumption for every subscription. A promo is ignored when a list price is printed. A non-USD fee is converted at the ECB rate stored with this score: 1 EUR = " + FX.rate + " USD, rate date " + FX.rateDate + "."],
      ["Refund", "Full refund on pass or with the first payout 3.0. Refund on a later payout 1.5. Refund only as a paid add-on 0.5. No refund 0. Not verified: left out."],
      ["How you pay", "One-time and no activation fee 2.0. One-time plus an activation fee 1.0. Monthly subscription 0.5. If an activation fee exists but the amount is missing, this line still scores 1.0 and the percentage line is left out. Not verified: left out."],
      ["Reset", "Free or included 1.0. A paid reset cheaper than buying again 0.6. Must buy a new evaluation 0.2. Not verified: left out."]
    ],
    payout: [
      ["Starting split", "90% or more 3.5. 80% to 89% 2.8. 70% to 79% 1.8. 60% to 69% 0.8. Under 60% 0.2. A higher split that costs extra is not the starting split. Not verified: left out."],
      ["Default cycle", "On demand or daily 2.5. Weekly 2.0. After a set of qualifying days 1.5. Every 14 or 15 days 1.5. About 21 days 1.0. About 30 days 0.5. Slower 0.2. Not verified: left out. Paid faster cycles are not the default."],
      ["First wait", "7 days or less 1.5. 8 to 14 days 1.0. 15 to 21 days 0.5. Longer 0.2. Not verified: left out."],
      ["Minimum payout", "Using the stricter of the dollar minimum and its percent of the account. $50 or 0.5% or less 1.0. $150 or 1% or less 0.6. $500 or 2% or less 0.3. Higher 0.1. Not verified: left out."],
      ["Caps and buffers", "No cap, buffer, or payout consistency rule 1.5. A buffer, a safety net, or a consistency rule on one path 0.8. A profit cap that deletes the excess, a max payout count, or a low dollar cap 0.2. Not verified: left out."],
      ["Refusal clause", "A published right to refuse a payout at the firm's sole discretion is minus 1.0. No such clause on the payout pages read is 0. If those pages were not read, 0, and the line stays unverified."]
    ],
    platform: [
      ["Platforms", "4 or more 4.0. Three 3.0. Two 2.2. One named retail platform 1.4. One proprietary terminal 1.0. Not verified: left out."],
      ["EAs and algos", "Allowed on the scored account 3.0. Restricted, pre-approved, or a paid add-on 1.5. Not available on the scored size 0.4. Not verified: left out."],
      ["Data feed", "Named exchange or exchange data 3.0. A named broker or venue 2.2. Live or real quotes with no provider name 1.2. Not verified: left out."]
    ],
    transparency: [
      ["Legal entity", "Named company and jurisdiction 3.0. A company name only 1.5. Not verified: left out. A brand name alone is not an entity."],
      ["Rules in public", "Target, max loss, daily loss or an explicit none, and the split are on the firm's site 3.5. Only some of those 1.5. Not verified: left out."],
      ["Price in public", "A list price for the scored size 2.5. A range or a starting price only 1.0. Not verified: left out."],
      ["Internal agreement", "The pages read do not disagree 1.0. Two of the firm's own pages disagree 0. Not checked: left out. When they disagree, the score uses the stricter published figure."]
    ],
    support: [
      ["Channels", "A help center plus an email, chat, or phone 6.0. A help center or FAQ only 3.0. An email only 2.0. Not verified: left out. Reply quality is not scored."],
      ["Hours", "Published hours, including 24/5 or 24/7, are 4.0. Looked up and not published 0. Not looked up: left out."]
    ]
  };

  function round1(n) {
    return Math.round((n + Number.EPSILON) * 10) / 10;
  }

  function part(label, points, max, verified, detail) {
    return { label: label, points: points, max: max, verified: verified, detail: detail };
  }

  function finish(key, label, parts) {
    var scoring = parts.filter(function (p) { return p.max > 0 && p.verified; });
    var excluded = scoring.length === 0;
    var score = null;
    if (!excluded) {
      var pts = scoring.reduce(function (s, p) { return s + p.points; }, 0);
      var mx = scoring.reduce(function (s, p) { return s + p.max; }, 0);
      score = (pts / mx) * 10;
      parts.forEach(function (p) {
        if (p.max === 0 && p.verified) score += p.points;
      });
      score = Math.max(0, Math.min(10, round1(score)));
    }
    return {
      key: key,
      label: label,
      score: score,
      parts: parts,
      complete: parts.every(function (p) { return p.verified; }),
      excluded: excluded
    };
  }

  function maxLossPoints(pct) {
    if (pct == null) return 0;
    if (pct >= 10) return 2;
    if (pct >= 8) return 1.5;
    if (pct >= 6) return 1;
    if (pct >= 4) return 0.5;
    return 0.2;
  }

  function dailyPoints(mode, pct) {
    if (mode == null) return 0;
    if (mode === "none") return 1.5;
    if (mode === "pause") return 1;
    if (pct == null) return 0;
    if (pct >= 5) return 1.2;
    if (pct >= 4) return 0.8;
    if (pct >= 3) return 0.4;
    return 0.1;
  }

  function scoreRules(input) {
    var dd = { static: 2.5, eod: 1.5, intraday: 0.5, trailing: 0.5 };
    var ddLabel = {
      static: "Static",
      eod: "End-of-day trailing",
      intraday: "Intraday trailing",
      trailing: "Trailing, timing not stated"
    };
    var cons = { none: 1.5, eval: 1, both: 0.3 };
    var news = { allowed: 0.3, limited: 0.15, banned: 0 };
    var weekend = { allowed: 0.2, limited: 0.1, banned: 0 };
    var timePts = 0;
    var timeDetail = "Not verified";
    if (input.timeLimit === "none") {
      timePts = 1;
      timeDetail = "No time limit";
    } else if (input.timeLimit === "limited" && input.timeLimitDays != null) {
      if (input.timeLimitDays > 90) timePts = 0.6;
      else if (input.timeLimitDays > 30) timePts = 0.4;
      else timePts = 0.2;
      timeDetail = input.timeLimitDays + " days";
    }
    var minPts = 0;
    var minDetail = "Not verified";
    if (input.minDays != null) {
      if (input.minDays <= 1) minPts = 1;
      else if (input.minDays <= 3) minPts = 0.6;
      else if (input.minDays <= 5) minPts = 0.3;
      minDetail = input.minDays + " days";
    }
    var parts = [
      part("Drawdown type", input.drawdownType ? dd[input.drawdownType] : 0, 2.5, !!input.drawdownType, input.drawdownType ? ddLabel[input.drawdownType] : "Not verified"),
      part("Max loss", maxLossPoints(input.maxLossPct), 2, input.maxLossPct != null, input.maxLossPct == null ? "Not verified" : input.maxLossPct + "% of the scored account"),
      part("Daily loss", dailyPoints(input.dailyMode, input.dailyPct), 1.5, input.dailyMode != null && (input.dailyMode === "none" || input.dailyMode === "pause" || input.dailyPct != null), input.dailyMode == null ? "Not verified" : input.dailyMode + (input.dailyPct != null ? " " + input.dailyPct + "%" : "")),
      part("Consistency", input.consistency ? cons[input.consistency] : 0, 1.5, !!input.consistency, input.consistency || "Not verified"),
      part("Minimum days", minPts, 1, input.minDays != null, minDetail),
      part("Time limit", timePts, 1, input.timeLimit != null, timeDetail),
      part("News", input.news ? news[input.news] : 0, 0.3, !!input.news, input.news || "Not verified"),
      part("Weekend holding", input.weekend ? weekend[input.weekend] : 0, 0.2, !!input.weekend, input.weekend || "Not verified")
    ];
    return finish("rules", LABELS.rules, parts);
  }

  function toUsd(amount, currency) {
    if (amount == null) return null;
    if (!currency || currency === "USD") return amount;
    if (currency === FX.base) return amount * FX.rate;
    return null;
  }

  function feeRatio(firm) {
    var cost = firm.inputs.cost;
    if (cost.fee == null) return { ratio: null, allIn: null, reason: "Fee not verified" };
    if (cost.activationKnown === false) return { ratio: null, allIn: null, reason: "Activation fee exists but the amount is not verified" };
    var feeUsd = toUsd(cost.fee, cost.feeCurrency);
    var actUsd = toUsd(cost.activationFee || 0, cost.feeCurrency);
    if (feeUsd == null || actUsd == null) return { ratio: null, allIn: null, reason: "No FX rate for " + cost.feeCurrency };
    var allIn = cost.billing === "month" ? feeUsd * MONTHS + actUsd : feeUsd + actUsd;
    var note = "";
    if (cost.feeCurrency && cost.feeCurrency !== "USD") {
      note = cost.feeCurrency + " " + cost.fee + " x " + FX.rate + " = $" + feeUsd.toFixed(2) + " (" + FX.rateDate + ").";
    }
    return { ratio: allIn / firm.accountSize, allIn: allIn, reason: note };
  }

  function ratioPoints(ratio) {
    if (ratio == null) return 0;
    var pct = ratio * 100;
    if (pct < 0.4) return 4;
    if (pct < 0.7) return 3.2;
    if (pct < 1) return 2.4;
    if (pct < 1.5) return 1.6;
    if (pct < 2.5) return 0.8;
    return 0.2;
  }

  function scoreCost(firm) {
    var cost = firm.inputs.cost;
    var ratio = feeRatio(firm);
    var refundPts = { first: 3, later: 1.5, addon: 0.5, none: 0 };
    var resetPts = { free: 1, cheaper: 0.6, rebuy: 0.2 };
    var payPts = 0;
    var payDetail = "Not verified";
    if (cost.billing === "month") {
      payPts = 0.5;
      payDetail = "Monthly. Counted as " + MONTHS + " months plus activation.";
    } else if (cost.billing === "once" && cost.activationKnown === false) {
      payPts = 1;
      payDetail = "One-time, plus an activation fee whose amount is not verified.";
    } else if (cost.billing === "once") {
      payPts = cost.activationFee ? 1 : 2;
      payDetail = cost.activationFee ? "One-time plus activation" : "One-time, no activation fee";
    }
    var pctText = ratio.ratio == null ? ratio.reason : (ratio.ratio * 100).toFixed(2) + "% of the account";
    if (ratio.reason && ratio.ratio != null) pctText += " " + ratio.reason;
    var parts = [
      part("Fee versus account", ratioPoints(ratio.ratio), 4, ratio.ratio != null, pctText),
      part("Refund", cost.refund ? refundPts[cost.refund] : 0, 3, !!cost.refund, cost.refund || "Not verified"),
      part("How you pay", payPts, 2, cost.billing != null, payDetail),
      part("Reset", cost.reset ? resetPts[cost.reset] : 0, 1, !!cost.reset, cost.reset || "Not verified")
    ];
    return finish("cost", LABELS.cost, parts);
  }

  function minPayoutPoints(dollars, pct) {
    if (dollars == null && pct == null) return { points: 0, verified: false, detail: "Not verified" };
    var bands = [];
    if (dollars != null) {
      if (dollars <= 50) bands.push(1);
      else if (dollars <= 150) bands.push(0.6);
      else if (dollars <= 500) bands.push(0.3);
      else bands.push(0.1);
    }
    if (pct != null) {
      if (pct <= 0.5) bands.push(1);
      else if (pct <= 1) bands.push(0.6);
      else if (pct <= 2) bands.push(0.3);
      else bands.push(0.1);
    }
    var points = Math.min.apply(null, bands);
    var detail = (dollars != null ? "$" + dollars : "") + (pct != null ? " / " + pct + "%" : "");
    return { points: points, verified: true, detail: detail };
  }

  function firstWaitPoints(days) {
    if (days == null) return 0;
    if (days <= 7) return 1.5;
    if (days <= 14) return 1;
    if (days <= 21) return 0.5;
    return 0.2;
  }

  function splitPoints(split) {
    if (split == null) return 0;
    if (split >= 90) return 3.5;
    if (split >= 80) return 2.8;
    if (split >= 70) return 1.8;
    if (split >= 60) return 0.8;
    return 0.2;
  }

  function scorePayout(input) {
    var freq = { ondemand: 2.5, daily: 2.5, weekly: 2, qualifying: 1.5, biweekly: 1.5, d15: 1.5, d21: 1, monthly: 0.5, slower: 0.2 };
    var caps = { none: 1.5, moderate: 0.8, heavy: 0.2 };
    var min = minPayoutPoints(input.minPayout, input.minPayoutPct);
    var discretionPts = 0;
    var discretionDetail = "Not verified";
    var discretionVerified = false;
    if (input.discretion === "yes") {
      discretionPts = -1;
      discretionDetail = "Sole discretion to refuse is published";
      discretionVerified = true;
    } else if (input.discretion === "no") {
      discretionDetail = "No refusal clause on the payout pages read";
      discretionVerified = true;
    }
    var parts = [
      part("Starting split", splitPoints(input.split), 3.5, input.split != null, input.split == null ? "Not verified" : input.split + "%"),
      part("Default cycle", input.frequency ? freq[input.frequency] : 0, 2.5, !!input.frequency, input.frequency || "Not verified"),
      part("First wait", firstWaitPoints(input.firstWaitDays), 1.5, input.firstWaitDays != null, input.firstWaitDays == null ? "Not verified" : input.firstWaitDays + " days"),
      part("Minimum payout", min.points, 1, min.verified, min.detail),
      part("Caps and buffers", input.caps ? caps[input.caps] : 0, 1.5, !!input.caps, input.caps || "Not verified"),
      part("Refusal clause", discretionPts, 0, discretionVerified, discretionDetail)
    ];
    return finish("payout", LABELS.payout, parts);
  }

  function scorePlatform(input) {
    var countPts = 0;
    var countDetail = "Not verified";
    if (input.kind === "proprietary") {
      countPts = 1;
      countDetail = "One proprietary terminal";
    } else if (input.count != null) {
      if (input.count >= 4) countPts = 4;
      else if (input.count === 3) countPts = 3;
      else if (input.count === 2) countPts = 2.2;
      else countPts = 1.4;
      countDetail = input.count + " execution platform" + (input.count === 1 ? "" : "s");
    }
    var ea = { allowed: 3, restricted: 1.5, banned: 0.4 };
    var feed = { exchange: 3, named: 2.2, unnamed: 1.2 };
    var parts = [
      part("Platforms", countPts, 4, input.kind === "proprietary" || input.count != null, countDetail),
      part("EAs and algos", input.ea ? ea[input.ea] : 0, 3, !!input.ea, input.ea || "Not verified"),
      part("Data feed", input.feed ? feed[input.feed] : 0, 3, !!input.feed, input.feed || "Not verified")
    ];
    return finish("platform", LABELS.platform, parts);
  }

  function scoreTransparency(input) {
    var entity = { full: 3, name: 1.5 };
    var rules = { full: 3.5, partial: 1.5 };
    var price = { exact: 2.5, band: 1 };
    var agree = input.contradictions === "none" ? 1 : 0;
    var parts = [
      part("Legal entity", input.entity ? entity[input.entity] : 0, 3, !!input.entity, input.entity || "Not verified"),
      part("Rules in public", input.rulesPublic ? rules[input.rulesPublic] : 0, 3.5, !!input.rulesPublic, input.rulesPublic || "Not verified"),
      part("Price in public", input.pricePublic ? price[input.pricePublic] : 0, 2.5, !!input.pricePublic, input.pricePublic || "Not verified"),
      part("Internal agreement", agree, 1, !!input.contradictions, input.contradictions || "Not verified")
    ];
    return finish("transparency", LABELS.transparency, parts);
  }

  function scoreSupport(input) {
    var channels = { "help-contact": 6, help: 3, email: 2 };
    var hoursPts = input.hours === "published" ? 4 : 0;
    var parts = [
      part("Channels", input.channels ? channels[input.channels] : 0, 6, !!input.channels, input.channels || "Not verified"),
      part("Hours", hoursPts, 4, !!input.hours, input.hours || "Not verified")
    ];
    return finish("support", LABELS.support, parts);
  }

  function applyTrust(rounded, trust) {
    var tier = (trust && trust.tier) || "none";
    if (tier === "minor") return { tier: tier, score: round1(rounded - 0.5), cap: null };
    if (tier === "pattern") return { tier: tier, score: Math.min(rounded, 5), cap: 5 };
    if (tier === "serious") return { tier: tier, score: Math.min(rounded, 3.5), cap: 3.5 };
    if (tier === "closed") return { tier: tier, score: Math.min(rounded, 2), cap: 2 };
    return { tier: "none", score: rounded, cap: null };
  }

  function scoreFirm(firm) {
    var dimensions = [
      scoreRules(firm.inputs.rules),
      scoreCost(firm),
      scorePayout(firm.inputs.payout),
      scorePlatform(firm.inputs.platform),
      scoreTransparency(firm.inputs.transparency),
      scoreSupport(firm.inputs.support)
    ];
    var active = dimensions.filter(function (d) { return !d.excluded; });
    var weightSum = active.reduce(function (s, d) { return s + WEIGHTS[d.key]; }, 0);
    var lines = dimensions.map(function (d) {
      var used = d.excluded || !weightSum ? 0 : WEIGHTS[d.key] / weightSum;
      return {
        key: d.key,
        label: d.label,
        score: d.score,
        excluded: d.excluded,
        weight: used,
        baseWeight: WEIGHTS[d.key],
        weighted: d.excluded ? 0 : d.score * used
      };
    });
    var raw = lines.reduce(function (s, line) { return s + line.weighted; }, 0);
    var rounded = round1(raw);
    var trust = applyTrust(rounded, firm.trust);
    var verified = dimensions.filter(function (d) { return d.complete; }).length;
    return {
      dimensions: dimensions,
      lines: lines,
      raw: raw,
      rounded: rounded,
      total: trust.score,
      trust: trust,
      provisional: verified < 4,
      completeness: { verified: verified, total: dimensions.length }
    };
  }

  function band(score) {
    if (score >= 7.5) return "good";
    if (score >= 6) return "mid";
    return "low";
  }

  return {
    WEIGHTS: WEIGHTS,
    LABELS: LABELS,
    TABLES: TABLES,
    MONTHS: MONTHS,
    FX: FX,
    round1: round1,
    scoreFirm: scoreFirm,
    band: band
  };
});
