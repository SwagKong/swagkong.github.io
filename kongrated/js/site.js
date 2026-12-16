(function () {
  var page = document.body.getAttribute("data-page");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function appendFlow(parent, text) {
    var re = /(\d{4}-\d{2}-\d{2}|[$€]?\d[\d,]*(?:\.\d+)?%?)/g;
    var last = 0;
    var found = re.exec(text);
    if (!found) {
      parent.appendChild(document.createTextNode(text));
      return;
    }
    while (found) {
      if (found.index > last) parent.appendChild(document.createTextNode(text.slice(last, found.index)));
      parent.appendChild(el("span", "keep", found[0]));
      last = found.index + found[0].length;
      found = re.exec(text);
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }

  function load() {
    return fetch("data/firms.json").then(function (res) {
      if (!res.ok) throw new Error("bad");
      return res.json();
    }).then(function (firms) {
      return firms.map(function (firm) {
        return { firm: firm, result: KongScore.scoreFirm(firm) };
      });
    });
  }

  function byScore(rows) {
    return rows.slice().sort(function (a, b) {
      if (b.result.total !== a.result.total) return b.result.total - a.result.total;
      if (b.result.raw !== a.result.raw) return b.result.raw - a.result.raw;
      return a.firm.name.localeCompare(b.firm.name);
    });
  }

  function money(firm) {
    var cost = firm.inputs.cost;
    if (cost.fee == null) return "Fee not verified";
    var symbol = cost.feeCurrency === "EUR" ? "€" : "$";
    var n = cost.fee % 1 === 0 ? String(cost.fee) : cost.fee.toFixed(2);
    return symbol + n + (cost.billing === "month" ? "/mo" : " once");
  }

  function accountText(firm) {
    return "$" + firm.accountSize.toLocaleString("en-US");
  }

  function splitText(firm) {
    return firm.inputs.payout.split == null ? "Not verified" : firm.inputs.payout.split + "%";
  }

  function payoutText(firm) {
    var map = {
      ondemand: "On demand",
      daily: "Daily",
      weekly: "Weekly",
      qualifying: "After qualifying days",
      biweekly: "Every 14 days",
      d15: "Every 15 days",
      d21: "About 21 days",
      monthly: "About 30 days",
      slower: "Slower than 30 days"
    };
    return map[firm.inputs.payout.frequency] || "Not verified";
  }

  function portrait(firm) {
    var box = el("div", "portrait");
    if (firm.logo) {
      var img = document.createElement("img");
      img.src = firm.logo;
      img.alt = firm.name + " logo";
      box.appendChild(img);
    } else {
      box.appendChild(el("span", "initials", firm.initials));
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", firm.name + " initials");
    }
    return box;
  }

  function scoreNode(score) {
    return el("span", "lv score " + KongScore.band(score), "LV " + score.toFixed(1));
  }

  function renderHome(rows) {
    var market = document.getElementById("market");
    var sort = document.getElementById("sort");
    var tableBody = document.querySelector("#board tbody");
    var cards = document.getElementById("cards");
    var count = document.getElementById("count");
    var hint = document.getElementById("sort-hint");
    var ranks = {};
    byScore(rows).forEach(function (row, i) { ranks[row.firm.id] = i + 1; });

    function draw() {
      var filtered = rows.filter(function (row) {
        return market.value === "all" || row.firm.market === market.value;
      });
      var ordered = filtered.slice().sort(function (a, b) {
        if (sort.value === "price") {
          var ap = a.firm.inputs.cost.fee == null ? Infinity : a.firm.inputs.cost.fee;
          var bp = b.firm.inputs.cost.fee == null ? Infinity : b.firm.inputs.cost.fee;
          if (ap !== bp) return ap - bp;
        }
        if (b.result.total !== a.result.total) return b.result.total - a.result.total;
        if (b.result.raw !== a.result.raw) return b.result.raw - a.result.raw;
        return a.firm.name.localeCompare(b.firm.name);
      });
      tableBody.replaceChildren();
      cards.replaceChildren();
      ordered.forEach(function (row) {
        var firm = row.firm;
        var tr = document.createElement("tr");
        tr.appendChild(el("td", "rank", String(ranks[firm.id])));
        var who = el("td");
        var line = el("div", "card-top");
        line.appendChild(portrait(firm));
        var titles = el("div");
        var link = el("a", "name", firm.name);
        link.href = "review.html?firm=" + encodeURIComponent(firm.id);
        titles.appendChild(link);
        var sub = el("span", "sub");
        sub.appendChild(document.createTextNode(firm.product + " · "));
        sub.appendChild(el("span", "keep", accountText(firm)));
        titles.appendChild(sub);
        line.appendChild(titles);
        who.appendChild(line);
        tr.appendChild(who);
        tr.appendChild(el("td", null, firm.marketLabel));
        var scoreCell = el("td");
        scoreCell.appendChild(scoreNode(row.result.total));
        if (row.result.provisional) scoreCell.appendChild(el("span", "badge provisional", "Provisional"));
        scoreCell.appendChild(el("span", "sub keep", "Data " + row.result.completeness.verified + "/6"));
        tr.appendChild(scoreCell);
        tr.appendChild(el("td", "keep", money(firm)));
        tr.appendChild(el("td", "keep", splitText(firm)));
        tr.appendChild(el("td", null, payoutText(firm)));
        tableBody.appendChild(tr);

        var card = el("a", "card window");
        card.href = link.href;
        var top = el("div", "card-top");
        top.appendChild(portrait(firm));
        var block = el("div");
        block.appendChild(el("strong", null, ranks[firm.id] + ". " + firm.name));
        block.appendChild(el("span", "sub", firm.marketLabel));
        top.appendChild(block);
        var marks = el("div");
        marks.appendChild(scoreNode(row.result.total));
        if (row.result.provisional) marks.appendChild(el("span", "badge provisional", "Provisional"));
        top.appendChild(marks);
        card.appendChild(top);
        var product = el("p", "note");
        product.appendChild(document.createTextNode(firm.product + " · "));
        product.appendChild(el("span", "keep", accountText(firm)));
        card.appendChild(product);
        card.appendChild(el("p", "note keep", "Data " + row.result.completeness.verified + "/6 verified dimensions"));
        var facts = el("div", "facts");
        [[ "Fee", money(firm) ], [ "Split", splitText(firm) ], [ "Payout", payoutText(firm) ], [ "Max loss", firm.inputs.rules.maxLossPct == null ? "Not verified" : firm.inputs.rules.maxLossPct + "%" ]].forEach(function (pair) {
          var box = el("div", "fact");
          box.appendChild(el("b", null, pair[0]));
          box.appendChild(el("span", /\d|%/.test(pair[1]) ? "keep" : null, pair[1]));
          facts.appendChild(box);
        });
        card.appendChild(facts);
        cards.appendChild(card);
      });
      count.textContent = ordered.length + " names on the roster";
      hint.hidden = sort.value !== "price";
    }
    market.addEventListener("change", draw);
    sort.addEventListener("change", draw);
    draw();
  }

  function mathTable(result) {
    var table = el("table", "math");
    var head = document.createElement("tr");
    ["Check", "Score", "Weight", "Points"].forEach(function (label) { head.appendChild(el("th", null, label)); });
    var thead = document.createElement("thead");
    thead.appendChild(head);
    table.appendChild(thead);
    var body = document.createElement("tbody");
    result.lines.forEach(function (line) {
      var tr = document.createElement("tr");
      tr.appendChild(el("td", null, line.label));
      tr.appendChild(el("td", null, line.excluded ? "Left out" : line.score.toFixed(1)));
      tr.appendChild(el("td", null, line.excluded ? "shared" : (line.weight * 100).toFixed(1) + "%"));
      tr.appendChild(el("td", null, line.excluded ? "0" : line.weighted.toFixed(3)));
      body.appendChild(tr);
    });
    var sum = document.createElement("tr");
    sum.appendChild(el("td", null, "Dimension total"));
    sum.appendChild(el("td"));
    sum.appendChild(el("td", null, "100%"));
    sum.appendChild(el("td", null, result.raw.toFixed(3) + " → " + result.rounded.toFixed(1)));
    body.appendChild(sum);
    table.appendChild(body);
    return table;
  }

  function renderReview(rows) {
    var root = document.getElementById("review");
    var id = new URLSearchParams(window.location.search).get("firm");
    var row = rows.filter(function (item) { return item.firm.id === id; })[0];
    if (!row) {
      root.appendChild(el("h1", null, "That name is not on the roster"));
      var list = el("ul", "sources");
      byScore(rows).forEach(function (item) {
        var li = el("li");
        var a = el("a", null, item.firm.name + "  LV " + item.result.total.toFixed(1));
        a.href = "review.html?firm=" + encodeURIComponent(item.firm.id);
        li.appendChild(a);
        list.appendChild(li);
      });
      root.appendChild(list);
      return;
    }
    var firm = row.firm;
    var result = row.result;
    document.title = firm.name + " — Kong Rated";
    var head = el("div", "card-top");
    head.appendChild(el("p", "note keep", "Checked " + firm.checkedOn));
    head.appendChild(portrait(firm));
    var titles = el("div");
    titles.appendChild(el("h1", null, firm.name));
    titles.appendChild(el("p", null, firm.product));
    head.appendChild(titles);
    var marks = el("div");
    marks.appendChild(scoreNode(result.total));
    if (result.provisional) marks.appendChild(el("div", "badge provisional", "Provisional"));
    marks.appendChild(el("div", "badge", "Data " + result.completeness.verified + "/6"));
    head.appendChild(marks);
    root.appendChild(head);
    root.appendChild(el("p", "lede", firm.summary));
    root.appendChild(el("p", null, firm.sizeBasis));

    var grid = el("div", "fact-grid");
    [
      ["Account", accountText(firm)],
      ["Fee scored", money(firm)],
      ["Market", firm.marketLabel],
      ["Starting split", splitText(firm)],
      ["Payout cycle", payoutText(firm)],
      ["Max loss", firm.inputs.rules.maxLossPct == null ? "Not verified" : firm.inputs.rules.maxLossPct + "%"]
    ].forEach(function (pair) {
      var box = el("div", "fact");
      box.appendChild(el("b", null, pair[0]));
      box.appendChild(el("span", /\d|%/.test(pair[1]) ? "keep" : null, pair[1]));
      grid.appendChild(box);
    });
    root.appendChild(grid);
    root.appendChild(el("p", null, firm.discountCode ? "Discount code on the firm's own site: " + firm.discountCode + ". " + firm.discountNote : "Discount code: none recorded for this product. " + (firm.discountNote || "")));

    root.appendChild(el("h2", null, "Stat block"));
    result.dimensions.forEach(function (dim) {
      if (dim.excluded) {
        root.appendChild(el("p", "note", dim.label + " is left out. None of its lines were verified, so its weight is shared by the scored dimensions."));
        return;
      }
      var rowEl = el("div", "bar-row");
      rowEl.appendChild(el("span", null, dim.label));
      var track = el("div", "track");
      var fill = el("div", "fill");
      fill.style.width = (dim.score * 10) + "%";
      if (dim.score < 6) fill.style.background = "#e07a72";
      else if (dim.score < 7.5) fill.style.background = "#f0c14a";
      track.appendChild(fill);
      rowEl.appendChild(track);
      rowEl.appendChild(el("span", "keep", dim.score.toFixed(1)));
      root.appendChild(rowEl);
      var list = el("ul", "parts");
      dim.parts.forEach(function (bit) {
        var li = el("li", bit.verified ? "" : "missing");
        appendFlow(li, bit.label + ": " + bit.detail + " → " + bit.points);
        list.appendChild(li);
      });
      root.appendChild(list);
    });

    root.appendChild(el("h2", null, "Worked level"));
    var mathScroll = el("div", "table-wrap");
    mathScroll.appendChild(mathTable(result));
    root.appendChild(mathScroll);
    root.appendChild(el("p", "total-line", "LV " + result.total.toFixed(1)));
    var capLine = el("p");
    if (result.trust.tier === "none") {
      capLine.appendChild(document.createTextNode("Trust cap: none. "));
      capLine.appendChild(el("span", "keep", result.raw.toFixed(3)));
      capLine.appendChild(document.createTextNode(" rounds to "));
      capLine.appendChild(el("span", "keep", result.rounded.toFixed(1)));
      capLine.appendChild(document.createTextNode("."));
    } else {
      capLine.appendChild(document.createTextNode("Trust cap applied."));
    }
    root.appendChild(capLine);
    root.appendChild(el("p", null, firm.trust.note));
    root.appendChild(el("h2", null, "What was read"));
    root.appendChild(el("p", null, firm.context));
    root.appendChild(el("h2", null, "Sources"));
    var sources = el("ul", "sources");
    firm.sources.forEach(function (source) {
      var li = el("li");
      var a = el("a", null, source.title);
      a.href = source.url;
      a.rel = "noopener noreferrer";
      li.appendChild(a);
      sources.appendChild(li);
    });
    root.appendChild(sources);
    var cta = el("a", "btn", "Open the " + firm.name + " homepage");
    cta.href = firm.officialUrl;
    cta.rel = "noopener noreferrer";
    root.appendChild(cta);
  }

  function renderTables() {
    var slot = document.getElementById("tables");
    if (!slot) return;
    Object.keys(KongScore.TABLES).forEach(function (key) {
      if (key === "months") return;
      slot.appendChild(el("h3", null, KongScore.LABELS[key]));
      var box = el("div", "criteria");
      KongScore.TABLES[key].forEach(function (row) {
        var line = el("div", "rule");
        line.appendChild(el("b", null, row[0]));
        var clauses = el("div", "clauses");
        row[1].split(". ").forEach(function (sentence, index, all) {
          var text = sentence;
          if (index < all.length - 1 && text.slice(-1) !== ".") text += ".";
          var band = el("div", "band");
          var points = text.match(/^(.*\s)(\d+(?:\.\d+)?)(\.?)$/);
          var condition = el("span", "condition");
          appendFlow(condition, points ? points[1] : text);
          band.appendChild(condition);
          if (points) band.appendChild(el("span", "pts", points[2] + (points[3] || "")));
          clauses.appendChild(band);
        });
        line.appendChild(clauses);
        box.appendChild(line);
      });
      slot.appendChild(box);
    });
  }

  function renderMethod(rows) {
    renderTables();
    var slot = document.getElementById("example");
    var row = rows.filter(function (item) { return item.firm.id === "ftmo"; })[0] || byScore(rows)[0];
    slot.appendChild(el("h3", null, row.firm.name + " · LV " + row.result.total.toFixed(1)));
    slot.appendChild(el("p", null, "This table is the same function that ranks the roster. It is " + row.firm.product + " at " + accountText(row.firm) + "."));
    var exampleScroll = el("div", "table-wrap");
    exampleScroll.appendChild(mathTable(row.result));
    slot.appendChild(exampleScroll);
    var worked = el("p");
    worked.appendChild(el("span", "keep", row.result.raw.toFixed(3)));
    worked.appendChild(document.createTextNode(" rounds to "));
    worked.appendChild(el("span", "keep", row.result.rounded.toFixed(1)));
    worked.appendChild(document.createTextNode(". "));
    worked.appendChild(el("span", "keep", "Data " + row.result.completeness.verified + "/6"));
    worked.appendChild(document.createTextNode(". No trust cap."));
    slot.appendChild(worked);
  }

  if (page === "about") return;
  var status = document.getElementById("status");
  load().then(function (rows) {
    if (status) status.hidden = true;
    if (page === "home") renderHome(rows);
    if (page === "review") renderReview(rows);
    if (page === "methodology") renderMethod(rows);
  }).catch(function () {
    if (status) status.textContent = "The charter data did not load. Open this folder through a web server so data/firms.json can be read.";
  });
})();
