(function () {
  var page = document.body.getAttribute("data-page");

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function bandClass(score) {
    return KongScore.band(score);
  }

  function load() {
    return fetch("data/firms.json").then(function (res) {
      if (!res.ok) throw new Error("Firm data did not load");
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

  function rankMap(rows) {
    var map = {};
    byScore(rows).forEach(function (row, index) { map[row.firm.id] = index + 1; });
    return map;
  }

  function reviewHref(id) {
    return "review.html?firm=" + encodeURIComponent(id);
  }

  function scoreNode(score) {
    return el("span", "score " + bandClass(score), score.toFixed(1));
  }

  function renderHome(rows) {
    var market = document.getElementById("market");
    var sort = document.getElementById("sort");
    var tableBody = document.querySelector("#board tbody");
    var cards = document.getElementById("cards");
    var count = document.getElementById("count");
    var hint = document.getElementById("sort-hint");
    var ranks = rankMap(rows);

    function draw() {
      var filtered = rows.filter(function (row) {
        return market.value === "all" || row.firm.market === market.value;
      });
      var ordered = filtered.slice().sort(function (a, b) {
        if (sort.value === "price") {
          var ap = a.firm.price.sort == null ? Infinity : a.firm.price.sort;
          var bp = b.firm.price.sort == null ? Infinity : b.firm.price.sort;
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
        var cells = [
          el("td", "rank", String(ranks[firm.id])),
          null,
          el("td", null, firm.marketLabel),
          el("td", null),
          el("td", null, firm.price.accountText),
          el("td", null, firm.price.text),
          el("td", null, firm.facts.split),
          el("td", null, firm.facts.payout)
        ];
        var nameCell = el("td");
        var link = el("a", "name", firm.name);
        link.href = reviewHref(firm.id);
        nameCell.appendChild(link);
        if (firm.aka) nameCell.appendChild(el("span", "sub", firm.aka));
        nameCell.appendChild(el("span", "sub", firm.product));
        cells[1] = nameCell;
        cells[3].appendChild(scoreNode(row.result.total));
        cells.forEach(function (cell) { tr.appendChild(cell); });
        tableBody.appendChild(tr);

        var card = el("a", "card");
        card.href = reviewHref(firm.id);
        var top = el("div", "card-top");
        var titles = el("div");
        titles.appendChild(el("strong", null, ranks[firm.id] + ". " + firm.name));
        titles.appendChild(el("span", "sub", firm.marketLabel));
        top.appendChild(titles);
        top.appendChild(scoreNode(row.result.total));
        card.appendChild(top);
        card.appendChild(el("p", "note", firm.product));
        var facts = el("div", "facts");
        [["Account", firm.price.accountText], ["Fee", firm.price.text], ["Split", firm.facts.split], ["Payout", firm.facts.payout]].forEach(function (pair) {
          var box = el("div", "fact");
          box.appendChild(el("b", null, pair[0]));
          box.appendChild(document.createTextNode(pair[1]));
          facts.appendChild(box);
        });
        card.appendChild(facts);
        cards.appendChild(card);
      });
      count.textContent = ordered.length + " firms on the board";
      hint.hidden = sort.value !== "price";
    }

    market.addEventListener("change", draw);
    sort.addEventListener("change", draw);
    draw();
  }

  function mathTable(result) {
    var table = el("table", "math");
    var head = document.createElement("thead");
    var hr = document.createElement("tr");
    ["Check", "Score", "Weight", "Points"].forEach(function (label) {
      hr.appendChild(el("th", null, label));
    });
    head.appendChild(hr);
    table.appendChild(head);
    var body = document.createElement("tbody");
    result.lines.forEach(function (line) {
      var tr = document.createElement("tr");
      tr.appendChild(el("td", null, line.label));
      tr.appendChild(el("td", null, line.score.toFixed(1)));
      tr.appendChild(el("td", null, Math.round(line.weight * 100) + "%"));
      tr.appendChild(el("td", null, line.weighted.toFixed(3)));
      body.appendChild(tr);
    });
    var sum = document.createElement("tr");
    sum.appendChild(el("td", null, "Dimension total"));
    sum.appendChild(el("td", null, ""));
    sum.appendChild(el("td", null, "100%"));
    sum.appendChild(el("td", null, result.raw.toFixed(3) + " → " + result.rounded.toFixed(1)));
    body.appendChild(sum);
    table.appendChild(body);
    return table;
  }

  function renderReview(rows) {
    var root = document.getElementById("review");
    var params = new URLSearchParams(window.location.search);
    var id = params.get("firm");
    var row = rows.filter(function (item) { return item.firm.id === id; })[0];
    if (!row) {
      root.appendChild(el("h1", null, "Firm not on this board"));
      root.appendChild(el("p", null, "Pick a firm from the rankings."));
      var list = el("ul", "sources");
      byScore(rows).forEach(function (item) {
        var li = el("li");
        var a = el("a", null, item.firm.name + " (" + item.result.total.toFixed(1) + ")");
        a.href = reviewHref(item.firm.id);
        li.appendChild(a);
        list.appendChild(li);
      });
      root.appendChild(list);
      return;
    }
    var firm = row.firm;
    var result = row.result;
    document.title = firm.name + " — Kong Rated";
    root.appendChild(el("p", "note", "Checked " + firm.checkedOn + " · " + firm.marketLabel));
    var head = el("div", "card-top");
    head.appendChild(el("h1", null, firm.name));
    head.appendChild(scoreNode(result.total));
    root.appendChild(head);
    if (firm.aka) root.appendChild(el("p", null, firm.aka));
    root.appendChild(el("p", "lede", firm.product));
    root.appendChild(el("p", null, firm.summary));

    var grid = el("div", "fact-grid");
    [
      ["Account", firm.price.accountText],
      ["Fee scored", firm.price.text],
      ["Drawdown", firm.facts.drawdown],
      ["Daily loss", firm.facts.daily],
      ["Target", firm.facts.target],
      ["Profit split", firm.facts.split],
      ["Payout", firm.facts.payout],
      ["Platforms", firm.facts.platforms]
    ].forEach(function (pair) {
      var box = el("div", "fact");
      box.appendChild(el("b", null, pair[0]));
      box.appendChild(document.createTextNode(pair[1]));
      grid.appendChild(box);
    });
    root.appendChild(grid);

    if (firm.discountCode) {
      root.appendChild(el("p", null, "Discount code seen on the firm's own site: " + firm.discountCode + ". " + firm.discountNote));
    } else {
      root.appendChild(el("p", null, "Discount code: none recorded. A code is listed only when it was on the firm's own site."));
    }

    root.appendChild(el("h2", null, "Dimension notes"));
    var bars = el("div", "bars");
    result.lines.forEach(function (line) {
      var rowEl = el("div", "bar-row");
      rowEl.appendChild(el("span", null, line.label));
      var track = el("div", "track");
      var fill = el("div", "fill");
      fill.style.width = Math.max(0, Math.min(10, line.score)) * 10 + "%";
      track.appendChild(fill);
      track.setAttribute("role", "img");
      track.setAttribute("aria-label", line.label + " " + line.score.toFixed(1) + " out of 10");
      rowEl.appendChild(track);
      rowEl.appendChild(el("span", null, line.score.toFixed(1)));
      bars.appendChild(rowEl);
      bars.appendChild(el("p", "note", firm.notes[line.key]));
    });
    root.appendChild(bars);

    root.appendChild(el("h2", null, "Worked score"));
    root.appendChild(mathTable(result));
    var trustText = "Trust cap: none. The published score is the dimension total rounded to one decimal.";
    if (result.trust.tier === "minor") {
      trustText = "Trust cap: minor. " + result.rounded.toFixed(1) + " minus 0.5 = " + result.total.toFixed(1) + ".";
    } else if (result.trust.tier !== "none") {
      trustText = "Trust cap: " + result.trust.tier + ". The rounded total is held at " + result.total.toFixed(1) + ".";
    }
    root.appendChild(el("p", "total-line", result.total.toFixed(1)));
    root.appendChild(el("p", null, trustText));
    root.appendChild(el("p", null, firm.trust.note));

    root.appendChild(el("h2", null, "Not verified"));
    if (!firm.unverified.length) {
      root.appendChild(el("p", null, "No extra gap was flagged on the pages used for this score."));
    } else {
      var ul = el("ul", "sources");
      firm.unverified.forEach(function (item) { ul.appendChild(el("li", null, item)); });
      root.appendChild(ul);
    }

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

    var cta = el("a", "btn", "Open " + firm.name + " homepage");
    cta.href = firm.officialUrl;
    cta.rel = "noopener noreferrer";
    root.appendChild(cta);
    root.appendChild(el("p", "note", "This button goes to the firm's own homepage. It has no affiliate tracking in this pilot."));
  }

  function renderMethod(rows) {
    var slot = document.getElementById("example");
    var row = rows.filter(function (item) { return item.firm.id === "ftmo"; })[0] || byScore(rows)[0];
    slot.appendChild(el("h3", null, row.firm.name + " · " + row.result.total.toFixed(1)));
    slot.appendChild(el("p", null, "Live math from the same function that ranks the board. Change a dimension score in the data file and this table moves with it."));
    slot.appendChild(mathTable(row.result));
    slot.appendChild(el("p", "total-line", row.result.total.toFixed(1)));
    slot.appendChild(el("p", null, "No trust cap is applied. " + row.result.raw.toFixed(3) + " rounds to " + row.result.rounded.toFixed(1) + "."));
  }

  if (page === "about") return;
  var status = document.getElementById("status");
  load().then(function (rows) {
    if (status) status.hidden = true;
    if (page === "home") renderHome(rows);
    if (page === "review") renderReview(rows);
    if (page === "methodology") renderMethod(rows);
  }).catch(function () {
    if (status) status.textContent = "The firm data did not load. Serve this folder over HTTP so data/firms.json can be read.";
  });
})();
