/* Kong Rated scoring.
   Dimension scores live in data/firms.json. This file only applies the
   published weights, the one-decimal rounding, and a trust cap. */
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

  function round1(n) {
    return Math.round((n + Number.EPSILON) * 10) / 10;
  }

  function dimensionTotal(scores) {
    var lines = Object.keys(WEIGHTS).map(function (key) {
      var score = Number(scores[key]);
      var weight = WEIGHTS[key];
      return { key: key, label: LABELS[key], score: score, weight: weight, weighted: score * weight };
    });
    var raw = lines.reduce(function (sum, line) { return sum + line.weighted; }, 0);
    return { lines: lines, raw: raw, rounded: round1(raw) };
  }

  function applyTrust(rounded, trust) {
    var tier = (trust && trust.tier) || "none";
    if (tier === "minor") return { tier: tier, score: round1(rounded - 0.5), cap: null, delta: -0.5 };
    if (tier === "pattern") return { tier: tier, score: Math.min(rounded, 5), cap: 5, delta: null };
    if (tier === "serious") return { tier: tier, score: Math.min(rounded, 3.5), cap: 3.5, delta: null };
    if (tier === "closed") return { tier: tier, score: Math.min(rounded, 2), cap: 2, delta: null };
    return { tier: "none", score: rounded, cap: null, delta: null };
  }

  function scoreFirm(firm) {
    var dim = dimensionTotal(firm.scores);
    var trust = applyTrust(dim.rounded, firm.trust);
    return { lines: dim.lines, raw: dim.raw, rounded: dim.rounded, total: trust.score, trust: trust };
  }

  function band(score) {
    if (score >= 7.5) return "good";
    if (score >= 6) return "mid";
    return "low";
  }

  return { WEIGHTS: WEIGHTS, LABELS: LABELS, round1: round1, scoreFirm: scoreFirm, band: band };
});
