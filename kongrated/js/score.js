/* Kong Rated scoring, pilot v2.
   firms.json stores facts. This file is the only place points are assigned.
   A missing fact scores 0 on that line. It is never filled in. */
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

  var TABLES = {
    months: MONTHS,
    rules: [
      ["Drawdown type", "Static 2.5. End-of-day trailing 1.5. Intraday trailing 0.5. Trailing with the timing unstated 0.5. Missing 0."],
      ["Max loss", "10% or more 2.0. 8% to under 10% 1.5. 6% to under 8% 1.0. 4% to under 6% 0.5. Under 4% 0.2. Missing 0. Dollar limits are converted to a percent of the scored account."],
      ["Daily loss", "No daily limit 1.5. A pause that does not fail the account 1.0. A hard limit of 5% or more 1.2. Hard 4% to under 5% 0.8. Hard 3% to under 4% 0.4. Hard under 3% 0.1. Missing 0."],
      ["Consistency", "None on the evaluation or the funded account 1.5. Evaluation only 1.0. On the funded account, or on both 0.3. Missing 0."],
      ["Minimum days", "0 or 1 day 1.0. 2 or 3 days 0.6. 4 or 5 days 0.3. 6 or more 0. Missing 0."],
      ["Time limit", "None 1.0. More than 90 days 0.6. 31 to 90 days 0.4. 30 days or less 0.2. Missing 0. An inactivity expiry is not a time limit."],
      ["News", "Allowed on the funded account 0.3. A short window, or allowed except a named tactic 0.15. Banned 0. Missing 0."],
      ["Weekend or overnight", "Allowed on the funded account 0.2. Only with an add-on, or only some instruments 0.1. Banned 0. Missing 0."]
    ],
    cost: [
      ["Fee versus account", "All-in fee divided by the scored account. Under 0.40% is 4.0. Under 0.70% is 3.2. Under 1.00% is 2.4. Under 1.50% is 1.6. Under 2.50% is 0.8. 2.50% or more is 0.2. A missing fee is 0."],
      ["How the fee is counted", "One-time fee plus any required activation fee. A monthly plan uses " + MONTHS + " times the monthly fee, plus activation. Two months is the same assumption for every subscription. A promo is ignored when a list price is printed. A euro fee on a dollar account is divided as printed numbers, with no exchange rate."],
      ["Refund", "Full refund on pass or with the first payout 3.0. Refund on a later payout 1.5. Refund only as a paid add-on 0.5. No refund 0. Missing 0."],
      ["How you pay", "One-time and no activation fee 2.0. One-time plus an activation fee 1.0. Monthly subscription 0.5. If an activation fee exists but the amount is missing, this line still scores 1.0 and the percentage line scores 0. Missing shape 0."],
      ["Reset", "Free or included 1.0. A paid reset cheaper than buying again 0.6. Must buy a new evaluation 0.2. Missing 0."]
    ],
    payout: [
      ["Starting split", "90% or more 3.5. 80% to 89% 2.8. 70% to 79% 1.8. 60% to 69% 0.8. Under 60% 0.2. A higher split that costs extra is not the starting split. Missing 0."],
      ["Default cycle", "On demand or daily 2.5. Weekly 2.0. After a set of qualifying days 1.5. Every 14 days 1.5. About 21 days 1.0. About 30 days 0.5. Slower 0.2. Missing 0. Paid faster cycles are not the default."],
      ["First wait", "7 days or less 1.5. 8 to 14 days 1.0. 15 to 21 days 0.5. Longer 0.2. Missing 0."],
      ["Minimum payout", "Using the stricter of the dollar minimum and its percent of the account. $50 or 0.5% or less 1.0. $150 or 1% or less 0.6. $500 or 2% or less 0.3. Higher 0.1. Missing 0."],
      ["Caps and buffers", "No cap, buffer, or payout consistency rule 1.5. A buffer, a safety net, or a consistency rule on one path 0.8. A profit cap that deletes the excess, a max payout count, or a low dollar cap 0.2. Missing 0."],
      ["Refusal clause", "A published right to refuse a payout at the firm's sole discretion is minus 1.0. No such clause on the payout pages read is 0. If those pages were not read, 0, and the line stays unverified."]
    ],
    platform: [
      ["Platforms", "4 or more 4.0. Three 3.0. Two 2.2. One named retail platform 1.4. One proprietary terminal 1.0. Missing 0."],
      ["EAs and algos", "Allowed on the scored account 3.0. Restricted, pre-approved, or a paid add-on 1.5. Not available on the scored size 0.4. Missing 0."],
      ["Data feed", "Named exchange or exchange data 3.0. A named broker or venue 2.2. Live or real quotes with no provider name 1.2. Missing 0."]
    ],
    transparency: [
      ["Legal entity", "Named company and jurisdiction 3.0. A company name only 1.5. Missing 0. A brand name alone is not an entity."],
      ["Rules in public", "Target, max loss, daily loss or an explicit none, and the split are on the firm's site 3.5. Only some of those 1.5. Missing 0."],
      ["Price in public", "A list price for the scored size 2.5. A range or a starting price only 1.0. Missing 0."],
      ["Internal agreement", "The pages read do not disagree 1.0. Two of the firm's own pages disagree 0. Not checked 0. When they disagree, the score uses the stricter published figure."]
    ],
    support: [
      ["Channels", "A help center plus an email, chat, or phone 6.0. A help center or FAQ only 3.0. An email only 2.0. Missing 0. Reply quality is not scored."],
      ["Hours", "Published hours, including 24/5 or 24/7, are 4.0. Looked up and not published 0. Not looked up 0."]
    ]
  };

  function round1(n) {
    return Math.round((n + Number.EPSILON) * 10) / 10;
  }

  function part(label, points, max, verified, detail) {
    return { label: label, points: points, max: max, verified: verified, detail: detail };
  }

  function sumParts(parts) {
    var total = parts.reduce(function (s, p) { return s + p.points; }, 0);
    return Math.min(10, round1(total));
  }

  function complete(parts) {
    return parts.every(function (p) { return p.verified; });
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
    return { key: "rules", label: LABELS.rules, score: sumParts(parts), parts: parts, complete: complete(parts) };
  }

  function feeRatio(firm) {
    var cost = firm.inputs.cost;
    if (cost.fee == null) return { ratio: null, allIn: null, reason: "Fee not verified" };
    if (cost.activationKnown === false) return { ratio: null, allIn: null, reason: "Activation fee exists but the amount is not verified" };
    var activation = cost.activationFee || 0;
    var allIn = cost.billing === "month" ? cost.fee * MONTHS + activation : cost.fee + activation;
    return { ratio: allIn / firm.accountSize, allIn: allIn, reason: "" };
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
    if (cost.feeCurrency && cost.feeCurrency !== "USD") pctText += ". " + cost.feeCurrency + " fee on a USD account, no FX conversion.";
    var parts = [
      part("Fee versus account", ratioPoints(ratio.ratio), 4, ratio.ratio != null, pctText),
      part("Refund", cost.refund ? refundPts[cost.refund] : 0, 3, !!cost.refund, cost.refund || "Not verified"),
      part("How you pay", payPts, 2, cost.billing != null, payDetail),
      part("Reset", cost.reset ? resetPts[cost.reset] : 0, 1, !!cost.reset, cost.reset || "Not verified")
    ];
    return { key: "cost", label: LABELS.cost, score: sumParts(parts), parts: parts, complete: complete(parts) };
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
    var freq = { ondemand: 2.5, daily: 2.5, weekly: 2, qualifying: 1.5, biweekly: 1.5, d21: 1, monthly: 0.5, slower: 0.2 };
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
    return { key: "payout", label: LABELS.payout, score: sumParts(parts), parts: parts, complete: complete(parts) };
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
    return { key: "platform", label: LABELS.platform, score: sumParts(parts), parts: parts, complete: complete(parts) };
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
    return { key: "transparency", label: LABELS.transparency, score: sumParts(parts), parts: parts, complete: complete(parts) };
  }

  function scoreSupport(input) {
    var channels = { "help-contact": 6, help: 3, email: 2 };
    var hoursPts = input.hours === "published" ? 4 : 0;
    var parts = [
      part("Channels", input.channels ? channels[input.channels] : 0, 6, !!input.channels, input.channels || "Not verified"),
      part("Hours", hoursPts, 4, !!input.hours, input.hours || "Not verified")
    ];
    return { key: "support", label: LABELS.support, score: sumParts(parts), parts: parts, complete: complete(parts) };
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
    var raw = dimensions.reduce(function (s, d) { return s + d.score * WEIGHTS[d.key]; }, 0);
    var rounded = round1(raw);
    var trust = applyTrust(rounded, firm.trust);
    var verified = dimensions.filter(function (d) { return d.complete; }).length;
    return {
      dimensions: dimensions,
      lines: dimensions.map(function (d) {
        return { key: d.key, label: d.label, score: d.score, weight: WEIGHTS[d.key], weighted: d.score * WEIGHTS[d.key] };
      }),
      raw: raw,
      rounded: rounded,
      total: trust.score,
      trust: trust,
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
    round1: round1,
    scoreFirm: scoreFirm,
    band: band
  };
});
