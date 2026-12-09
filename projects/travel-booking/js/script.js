/* TripEase logic: flight, train and bus ticket booking
   Flow: search -> results -> (seats for flight and bus) -> passengers -> payment -> e-ticket -> my bookings */
(function () {
  "use strict";

  // ---------- sample data ----------
  var CITIES = {
    Surat: [21.17, 72.83],
    Mumbai: [19.08, 72.88],
    Delhi: [28.61, 77.21],
    Ahmedabad: [23.02, 72.57],
    Pune: [18.52, 73.86],
    Vadodara: [22.31, 73.18],
    Rajkot: [22.3, 70.8],
    Udaipur: [24.58, 73.69],
    Indore: [22.72, 75.86],
    Bengaluru: [12.97, 77.59],
    Hyderabad: [17.38, 78.48],
    Kolkata: [22.57, 88.36],
    Chennai: [13.08, 80.27],
    Jaipur: [26.91, 75.79],
  };
  var AIR = {
    Surat: "SRT",
    Mumbai: "BOM",
    Delhi: "DEL",
    Ahmedabad: "AMD",
    Pune: "PNQ",
    Bengaluru: "BLR",
    Hyderabad: "HYD",
    Kolkata: "CCU",
    Chennai: "MAA",
    Jaipur: "JAI",
  };
  var STN = {
    Surat: "ST",
    Mumbai: "MMCT",
    Delhi: "NDLS",
    Ahmedabad: "ADI",
    Pune: "PUNE",
    Vadodara: "BRC",
    Jaipur: "JP",
    Bengaluru: "SBC",
    Indore: "INDB",
  };
  var MODES = {
    flight: {
      label: "Flights",
      icon: "\u2708\uFE0F",
      noun: "flight",
      plural: "flights",
      cities: [
        "Surat",
        "Mumbai",
        "Delhi",
        "Ahmedabad",
        "Pune",
        "Bengaluru",
        "Hyderabad",
        "Kolkata",
        "Chennai",
        "Jaipur",
      ],
      steps: [
        "Search",
        "Select flight",
        "Select seats",
        "Passengers",
        "Payment",
        "E-ticket",
      ],
      refund: 70,
      popular: [
        ["Surat", "Delhi"],
        ["Mumbai", "Bengaluru"],
        ["Delhi", "Kolkata"],
        ["Ahmedabad", "Chennai"],
      ],
    },
    train: {
      label: "Trains",
      icon: "\uD83D\uDE86",
      noun: "train",
      plural: "trains",
      cities: [
        "Surat",
        "Mumbai",
        "Delhi",
        "Ahmedabad",
        "Pune",
        "Vadodara",
        "Jaipur",
        "Bengaluru",
        "Indore",
      ],
      steps: ["Search", "Select train", "Passengers", "Payment", "E-ticket"],
      refund: 85,
      popular: [
        ["Surat", "Mumbai"],
        ["Mumbai", "Delhi"],
        ["Ahmedabad", "Jaipur"],
        ["Pune", "Bengaluru"],
      ],
    },
    bus: {
      label: "Buses",
      icon: "\uD83D\uDE8C",
      noun: "bus",
      plural: "buses",
      cities: [
        "Surat",
        "Mumbai",
        "Ahmedabad",
        "Pune",
        "Vadodara",
        "Rajkot",
        "Udaipur",
        "Indore",
      ],
      steps: [
        "Search",
        "Select bus",
        "Select seats",
        "Passengers",
        "Payment",
        "E-ticket",
      ],
      refund: 80,
      popular: [
        ["Surat", "Mumbai"],
        ["Ahmedabad", "Udaipur"],
        ["Pune", "Mumbai"],
        ["Vadodara", "Indore"],
      ],
    },
  };
  var FCLASS = {
    Economy: { mult: 1, layout: [3, 3], r0: 5, rows: 12 },
    Business: { mult: 2.8, layout: [2, 2], r0: 1, rows: 4 },
  };
  var TCLASS = {
    SL: { name: "Sleeper", rate: 0.55, min: 220, coach: "S", n: 72 },
    "3A": { name: "AC 3 Tier", rate: 1.45, min: 560, coach: "B", n: 64 },
    "2A": { name: "AC 2 Tier", rate: 2.1, min: 820, coach: "A", n: 46 },
    "1A": { name: "AC First", rate: 3.6, min: 1450, coach: "H", n: 22 },
  };
  var BTYPE = {
    "AC Sleeper": { rate: 2.4, speed: 48 },
    "AC Seater": { rate: 1.7, speed: 55 },
    "Non-AC Seater": { rate: 1.2, speed: 52 },
  };
  var BUS_LAYOUT = { layout: [2, 2], r0: 1, rows: 10 };
  var AIRLINES = [
    ["SkyJet", "SJ"],
    ["AirNova", "AN"],
    ["IndoWings", "IW"],
    ["BlueSky Air", "BS"],
    ["Cloud9 Airways", "C9"],
    ["Zenith Air", "ZA"],
  ];
  var TRAINS = [
    "Sunrise Express",
    "Capital Link Express",
    "Coastal Mail",
    "Desert Queen Express",
    "Metro Superfast",
    "Night Star Express",
  ];
  var OPS = [
    "Sky Travels",
    "Metro Express",
    "Royal Cruiser",
    "Green Line",
    "Night Rider",
    "Blue Wave",
  ];
  var BERTH = [
    "Lower",
    "Middle",
    "Upper",
    "Lower",
    "Middle",
    "Upper",
    "Side Lower",
    "Side Upper",
  ];

  // ---------- helpers ----------
  var app = document.getElementById("app");
  function esc(s) {
    var d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML;
  }
  function money(n) {
    return "\u20B9" + Math.round(n).toLocaleString("en-IN");
  }
  function hash(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function rng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dist(a, b, factor) {
    var A = CITIES[a],
      B = CITIES[b],
      R = 6371,
      r = Math.PI / 180,
      dLa = (B[0] - A[0]) * r,
      dLo = (B[1] - A[1]) * r;
    var x =
      Math.sin(dLa / 2) * Math.sin(dLa / 2) +
      Math.cos(A[0] * r) *
        Math.cos(B[0] * r) *
        Math.sin(dLo / 2) *
        Math.sin(dLo / 2);
    return Math.round(
      2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) * factor,
    );
  }
  function clock(min) {
    var m = ((min % 1440) + 1440) % 1440,
      h = Math.floor(m / 60),
      mm = m % 60,
      ap = h >= 12 ? "PM" : "AM";
    return (h % 12 || 12) + ":" + (mm < 10 ? "0" : "") + mm + " " + ap;
  }
  function dur(min) {
    return (
      Math.floor(min / 60) +
      "h " +
      (min % 60 < 10 ? "0" : "") +
      (min % 60) +
      "m"
    );
  }
  function niceDate(iso) {
    return new Date(iso + "T00:00:00").toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  function dateIso(n) {
    var d = new Date();
    d.setDate(d.getDate() + n);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }
  function load() {
    try {
      return JSON.parse(localStorage.getItem("tripease2") || "[]");
    } catch (e) {
      return [];
    }
  }
  function save() {
    try {
      localStorage.setItem("tripease2", JSON.stringify(BK));
    } catch (e) {}
  }
  function code(mode, city) {
    return mode === "flight" ? AIR[city] : mode === "train" ? STN[city] : city;
  }
  function opts(a, sel) {
    return a
      .map(function (x) {
        return (
          "<option" +
          (x === sel ? " selected" : "") +
          ">" +
          esc(x) +
          "</option>"
        );
      })
      .join("");
  }

  // ---------- state ----------
  var BK = load();
  var S = {
    view: "home",
    mode: "flight",
    q: {
      from: "Surat",
      to: "Mumbai",
      date: dateIso(3),
      pax: 1,
      cls: "Economy",
    },
    list: [],
    filter: "All",
    sort: "dep",
    item: null,
    cls: "",
    seats: [],
    pax: [],
    contact: { phone: "", email: "" },
    bp: "",
    dp: "",
    pay: "UPI",
    ticket: null,
    err: "",
    cancelId: "",
  };
  function cfg() {
    return MODES[S.mode];
  }

  // ---------- generators ----------
  function genList(mode, q) {
    var r = rng(hash(mode + q.from + q.to + q.date)),
      out = [],
      i;
    if (mode === "flight") {
      var d = dist(q.from, q.to, 1),
        T = [330, 480, 660, 900, 1110, 1290];
      for (i = 0; i < 6; i++) {
        var al = AIRLINES[(i + Math.floor(r() * 2)) % 6],
          stops = r() < 0.78 ? 0 : 1,
          du = Math.round((d / 720) * 60) + 40 + (stops ? 95 : 0),
          dep = T[i] + Math.floor(r() * 25);
        var eco =
          Math.round(
            Math.max(2300, (d * 4.4 + 1100) * (stops ? 0.9 : 1)) / 50,
          ) * 50;
        out.push({
          id: "F" + hash(q.from + q.to + q.date + i),
          name: al[0],
          no: al[1] + " " + (100 + Math.floor(r() * 800)),
          dep: dep,
          dur: du,
          arr: dep + du,
          stops: stops,
          price: {
            Economy: eco,
            Business: Math.round((eco * FCLASS.Business.mult) / 50) * 50,
          },
        });
      }
    } else if (mode === "train") {
      var dt = dist(q.from, q.to, 1.2),
        T2 = [330, 495, 780, 1050, 1230, 1385];
      for (i = 0; i < 6; i++) {
        var dep2 = T2[i] + Math.floor(r() * 20),
          du2 = Math.round((dt / (48 + r() * 12)) * 60),
          cl = {};
        Object.keys(TCLASS).forEach(function (k) {
          var c = TCLASS[k],
            p = r(),
            st = p < 0.6 ? "AVL" : p < 0.82 ? "RAC" : "WL",
            n =
              st === "AVL"
                ? 4 + Math.floor(r() * 70)
                : 1 + Math.floor(r() * 22);
          cl[k] = {
            price: Math.max(c.min, Math.round((dt * c.rate) / 5) * 5),
            st: st,
            n: n,
          };
        });
        out.push({
          id: "T" + hash(q.from + q.to + q.date + i),
          name: TRAINS[(i + Math.floor(r() * 2)) % 6],
          no: String(10000 + Math.floor(r() * 89999)),
          dep: dep2,
          dur: du2,
          arr: dep2 + du2,
          cls: cl,
        });
      }
    } else {
      var db = dist(q.from, q.to, 1.25),
        types = Object.keys(BTYPE),
        T3 = [360, 540, 780, 1020, 1230, 1350];
      for (i = 0; i < 6; i++) {
        var ty = types[Math.floor(r() * 3)],
          t = BTYPE[ty],
          dep3 = T3[i] + Math.floor(r() * 30),
          du3 = Math.round((db / t.speed) * 60);
        out.push({
          id: "B" + hash(q.from + q.to + q.date + i),
          name: OPS[(i + Math.floor(r() * 3)) % OPS.length],
          type: ty,
          dep: dep3,
          dur: du3,
          arr: dep3 + du3,
          price: Math.max(250, Math.round((db * t.rate) / 10) * 10),
          rating: (38 + Math.floor(r() * 11)) / 10,
        });
      }
    }
    return out;
  }
  function layoutFor(mode, cls) {
    return mode === "bus" ? BUS_LAYOUT : FCLASS[cls];
  }
  function seatIds(L) {
    var ids = [],
      per = L.layout[0] + L.layout[1],
      letters = "ABCDEF",
      rr,
      c;
    for (rr = 0; rr < L.rows; rr++)
      for (c = 0; c < per; c++) ids.push(L.r0 + rr + letters[c]);
    return ids;
  }
  function bookedSet(item, cls) {
    var L = layoutFor(S.mode, cls),
      r = rng(hash(item.id + cls)),
      set = {};
    seatIds(L).forEach(function (id) {
      if (r() < 0.25 + r() * 0.2) set[id] = 1;
    });
    return set;
  }
  function leftCount(item, cls) {
    return (
      seatIds(layoutFor(S.mode, cls)).length -
      Object.keys(bookedSet(item, cls)).length
    );
  }
  function basePrice(item, cls) {
    return S.mode === "flight"
      ? item.price[cls]
      : S.mode === "train"
        ? item.cls[cls].price
        : item.price;
  }

  // ---------- fare ----------
  function fare() {
    var n = S.mode === "train" ? S.q.pax : S.seats.length || S.q.pax,
      p = basePrice(S.item, S.cls),
      base = p * n,
      lines = [["Base fare (" + n + " \u00D7 " + money(p) + ")", base]],
      total;
    if (S.mode === "flight") {
      var tx = Math.round(base * 0.12);
      lines.push(["Taxes and airport fees", tx]);
      lines.push(["Convenience fee", 199 * n]);
      total = base + tx + 199 * n;
    } else if (S.mode === "train") {
      var rs = 40 * n,
        g = Math.round((base + rs) * 0.05);
      lines.push(["Reservation charge", rs]);
      lines.push(["GST (5%)", g]);
      total = base + rs + g;
    } else {
      var g2 = Math.round(base * 0.05);
      lines.push(["GST (5%)", g2]);
      lines.push(["Service fee", 25 * n]);
      total = base + g2 + 25 * n;
    }
    return { lines: lines, total: total, n: n };
  }
  function fareRows(f) {
    return (
      f.lines
        .map(function (l) {
          return (
            '<div class="row"><span>' +
            l[0] +
            "</span><span>" +
            money(l[1]) +
            "</span></div>"
          );
        })
        .join("") +
      '<div class="row t"><span>Total</span><span>' +
      money(f.total) +
      "</span></div>"
    );
  }
  function pnrCode(mode) {
    var c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789",
      s = mode === "flight" ? "FL" : mode === "train" ? "TR" : "BS";
    for (var i = 0; i < 8; i++) s += c[Math.floor(Math.random() * c.length)];
    return s;
  }
  function barcode(c) {
    var r = rng(hash(c)),
      h = "";
    for (var i = 0; i < 46; i++)
      h += '<i style="width:' + (1 + Math.floor(r() * 3)) + 'px"></i>';
    return '<div class="bars" aria-hidden="true">' + h + "</div>";
  }
  function stepIndex() {
    var v = S.view,
      st = cfg().steps,
      map = {
        home: 1,
        results: 2,
        seats: 3,
        pax: S.mode === "train" ? 3 : 4,
        pay: S.mode === "train" ? 4 : 5,
        ticket: st.length,
      };
    return map[v] || 1;
  }
  function stepper() {
    var n = stepIndex();
    return (
      '<ol class="steps" aria-label="Booking steps">' +
      cfg()
        .steps.map(function (s, i) {
          return (
            '<li class="' +
            (i + 1 < n ? "done" : i + 1 === n ? "on" : "") +
            '">' +
            s +
            "</li>"
          );
        })
        .join("") +
      "</ol>"
    );
  }
  function head(extra) {
    var q = S.q;
    return (
      '<div class="rhead"><div><h2>' +
      esc(q.from) +
      " \u2192 " +
      esc(q.to) +
      "</h2><small>" +
      niceDate(q.date) +
      " \u00B7 " +
      q.pax +
      (q.pax > 1 ? " passengers" : " passenger") +
      (S.mode === "flight" ? " \u00B7 " + q.cls : "") +
      (extra || "") +
      "</small></div></div>"
    );
  }

  // ---------- views ----------
  function vHome() {
    var q = S.q,
      c = cfg();
    return (
      '<section class="hero"><h1>Book flight, train and bus tickets</h1><p>Search, choose your seat or class, pay and get your e-ticket in minutes.</p>' +
      '<div class="modes" role="tablist" aria-label="Travel type">' +
      Object.keys(MODES)
        .map(function (k) {
          return (
            '<button type="button" role="tab" class="mode' +
            (S.mode === k ? " on" : "") +
            '" data-act="mode" data-v="' +
            k +
            '" aria-selected="' +
            (S.mode === k) +
            '"><span aria-hidden="true">' +
            MODES[k].icon +
            "</span> " +
            MODES[k].label +
            "</button>"
          );
        })
        .join("") +
      "</div>" +
      '<form class="sform" id="sf" novalidate><label>From<select id="from">' +
      opts(c.cities, c.cities.indexOf(q.from) > -1 ? q.from : c.cities[0]) +
      '</select></label><button type="button" class="swap" data-act="swap" aria-label="Swap cities">\u21C4</button>' +
      '<label>To<select id="to">' +
      opts(c.cities, c.cities.indexOf(q.to) > -1 ? q.to : c.cities[1]) +
      '</select></label><label>Date<input type="date" id="date" min="' +
      dateIso(0) +
      '" max="' +
      dateIso(90) +
      '" value="' +
      q.date +
      '"></label>' +
      '<label>Passengers<select id="pax">' +
      [1, 2, 3, 4, 5, 6]
        .map(function (n) {
          return (
            "<option" + (n === q.pax ? " selected" : "") + ">" + n + "</option>"
          );
        })
        .join("") +
      "</select></label>" +
      (S.mode === "flight"
        ? '<label>Class<select id="cls">' +
          opts(Object.keys(FCLASS), q.cls) +
          "</select></label>"
        : "") +
      '<button class="btn" type="submit">Search ' +
      c.plural +
      "</button></form>" +
      '<div class="err" id="err" role="alert">' +
      esc(S.err) +
      "</div></section>" +
      '<div class="feats"><div class="card"><span>\uD83D\uDD0E</span><b>Easy search</b><p>Pick cities and date, compare options and fares.</p></div><div class="card"><span>' +
      (S.mode === "train" ? "\uD83D\uDECF\uFE0F" : "\uD83D\uDCBA") +
      "</span><b>" +
      (S.mode === "train" ? "Pick your class" : "Choose your seat") +
      "</b><p>" +
      (S.mode === "train"
        ? "Sleeper to AC First, with live availability, RAC and waiting list."
        : "See a live seat map and select the seats you like.") +
      '</p></div><div class="card"><span>\uD83C\uDFAB</span><b>Instant e-ticket</b><p>Get your ticket with a booking ID, ready to print.</p></div></div>' +
      '<h3 style="margin:22px 0 4px">Popular ' +
      c.noun +
      ' routes</h3><div class="popular">' +
      c.popular
        .map(function (p) {
          return (
            '<button class="chip" type="button" data-act="route" data-f="' +
            p[0] +
            '" data-t="' +
            p[1] +
            '">' +
            p[0] +
            " \u2192 " +
            p[1] +
            "</button>"
          );
        })
        .join("") +
      "</div>"
    );
  }
  function filterChips() {
    var f =
      S.mode === "flight"
        ? ["All", "Non-stop", "1 stop"]
        : S.mode === "train"
          ? ["All", "Available only"]
          : ["All"].concat(Object.keys(BTYPE));
    return f
      .map(function (t) {
        return (
          '<button class="chip' +
          (S.filter === t ? " on" : "") +
          '" type="button" data-act="filter" data-v="' +
          t +
          '">' +
          t +
          "</button>"
        );
      })
      .join("");
  }
  function applyFilter(list) {
    return list.filter(function (b) {
      if (S.filter === "All") return true;
      if (S.mode === "flight")
        return S.filter === "Non-stop" ? b.stops === 0 : b.stops > 0;
      if (S.mode === "train")
        return Object.keys(b.cls).some(function (k) {
          return b.cls[k].st === "AVL";
        });
      return b.type === S.filter;
    });
  }
  function minPrice(b) {
    return S.mode === "flight"
      ? b.price[S.q.cls]
      : S.mode === "train"
        ? Math.min.apply(
            null,
            Object.keys(b.cls).map(function (k) {
              return b.cls[k].price;
            }),
          )
        : b.price;
  }
  function vResults() {
    var list = applyFilter(S.list)
      .slice()
      .sort(
        {
          dep: function (a, b) {
            return a.dep - b.dep;
          },
          price: function (a, b) {
            return minPrice(a) - minPrice(b);
          },
          dur: function (a, b) {
            return a.dur - b.dur;
          },
          rate: function (a, b) {
            return (b.rating || 0) - (a.rating || 0);
          },
        }[S.sort],
      );
    var q = S.q,
      m = S.mode;
    var sortOpts =
      '<option value="dep"' +
      (S.sort === "dep" ? " selected" : "") +
      '>Earliest departure</option><option value="price"' +
      (S.sort === "price" ? " selected" : "") +
      '>Lowest price</option><option value="dur"' +
      (S.sort === "dur" ? " selected" : "") +
      ">Shortest trip</option>" +
      (m === "bus"
        ? '<option value="rate"' +
          (S.sort === "rate" ? " selected" : "") +
          ">Top rated</option>"
        : "");
    return (
      stepper() +
      '<div class="rhead"><div><h2>' +
      esc(q.from) +
      " \u2192 " +
      esc(q.to) +
      "</h2><small>" +
      niceDate(q.date) +
      " \u00B7 " +
      q.pax +
      " passenger(s)" +
      (m === "flight" ? " \u00B7 " + q.cls : "") +
      " \u00B7 " +
      list.length +
      " " +
      cfg().plural +
      ' found</small></div><button class="btn o" type="button" data-act="home">Modify search</button></div>' +
      '<div class="tools">' +
      filterChips() +
      '<select id="sort" aria-label="Sort results">' +
      sortOpts +
      "</select></div>" +
      (list.length
        ? list
            .map(function (b) {
              return m === "flight"
                ? flightCard(b)
                : m === "train"
                  ? trainCard(b)
                  : busCard(b);
            })
            .join("")
        : '<div class="card empty">No results match this filter.</div>')
    );
  }
  function timesBlock(b, a, z, note) {
    return (
      '<div class="times"><div><b>' +
      clock(b.dep) +
      "</b><small>" +
      a +
      '</small></div><div class="line"><em>' +
      dur(b.dur) +
      (note || "") +
      "</em></div><div><b>" +
      clock(b.arr) +
      "</b><small>" +
      z +
      (b.dep + b.dur >= 1440 ? " (+1 day)" : "") +
      "</small></div></div>"
    );
  }
  function flightCard(b) {
    var left = leftCount(b, S.q.cls),
      q = S.q;
    return (
      '<article class="card bus"><div><h3>' +
      esc(b.name) +
      '</h3><span class="badge">' +
      b.no +
      " \u00B7 " +
      (b.stops ? "1 stop" : "Non-stop") +
      "</span></div>" +
      timesBlock(
        b,
        esc(q.from) + " (" + AIR[q.from] + ")",
        esc(q.to) + " (" + AIR[q.to] + ")",
        b.stops ? " \u00B7 1 stop" : " \u00B7 Non-stop",
      ) +
      '<div class="pr"><div><b>' +
      money(b.price[q.cls]) +
      "</b><small" +
      (left < 12 ? ' class="low"' : "") +
      ">" +
      left +
      " " +
      q.cls +
      ' seats left</small></div><button class="btn" type="button" data-act="pick" data-id="' +
      b.id +
      '"' +
      (left < q.pax ? " disabled" : "") +
      ">Select seats</button></div></article>"
    );
  }
  function busCard(b) {
    var left = leftCount(b, "bus"),
      q = S.q;
    return (
      '<article class="card bus"><div><h3>' +
      esc(b.name) +
      '<span class="rate">\u2605 ' +
      b.rating.toFixed(1) +
      '</span></h3><span class="badge">' +
      b.type +
      "</span></div>" +
      timesBlock(b, esc(q.from), esc(q.to)) +
      '<div class="pr"><div><b>' +
      money(b.price) +
      "</b><small" +
      (left < 10 ? ' class="low"' : "") +
      ">" +
      left +
      ' seats left</small></div><button class="btn" type="button" data-act="pick" data-id="' +
      b.id +
      '"' +
      (left < q.pax ? " disabled" : "") +
      ">Select seats</button></div></article>"
    );
  }
  function trainCard(b) {
    var q = S.q;
    return (
      '<article class="card train"><div class="thead"><div><h3>' +
      esc(b.name) +
      '</h3><span class="badge">' +
      b.no +
      " \u00B7 Runs daily</span></div>" +
      timesBlock(
        b,
        esc(q.from) + " (" + STN[q.from] + ")",
        esc(q.to) + " (" + STN[q.to] + ")",
      ) +
      '</div><div class="classes">' +
      Object.keys(TCLASS)
        .map(function (k) {
          var c = b.cls[k],
            lab = c.st === "AVL" ? "AVAILABLE " + c.n : c.st + " " + c.n,
            cls = c.st === "AVL" ? "avl" : c.st === "RAC" ? "rac" : "wl";
          return (
            '<button type="button" class="ctile ' +
            cls +
            '" data-act="pickclass" data-id="' +
            b.id +
            '" data-c="' +
            k +
            '"><b>' +
            k +
            "</b><span>" +
            TCLASS[k].name +
            "</span><strong>" +
            money(c.price) +
            "</strong><em>" +
            lab +
            "</em></button>"
          );
        })
        .join("") +
      "</div></article>"
    );
  }
  function seatGrid() {
    var L = layoutFor(S.mode, S.cls),
      bk = bookedSet(S.item, S.cls),
      per = L.layout[0] + L.layout[1],
      letters = "ABCDEF",
      rows = "",
      rr,
      c;
    var cols =
      "repeat(" + L.layout[0] + ",1fr) 22px repeat(" + L.layout[1] + ",1fr)";
    for (rr = 0; rr < L.rows; rr++) {
      var cells = "";
      for (c = 0; c < per; c++) {
        var id = L.r0 + rr + letters[c],
          booked = bk[id],
          sel = S.seats.indexOf(id) > -1;
        cells +=
          '<button type="button" class="seat' +
          (sel ? " sel" : "") +
          '" data-act="seat" data-n="' +
          id +
          '"' +
          (booked ? " disabled" : "") +
          ' aria-label="Seat ' +
          id +
          (booked ? " booked" : sel ? " selected" : " available") +
          '" aria-pressed="' +
          sel +
          '">' +
          id +
          "</button>";
        if (c === L.layout[0] - 1) cells += "<span></span>";
      }
      rows +=
        '<div class="srow" style="grid-template-columns:' +
        cols +
        '">' +
        cells +
        "</div>";
    }
    return (
      '<div class="deck"><div class="wheel" aria-hidden="true">' +
      (S.mode === "flight" ? "\u2708\uFE0F" : "\uD83D\uDEDE") +
      "</div>" +
      rows +
      '</div><div class="legend"><span><i></i>Available</span><span><i class="s"></i>Selected</span><span><i class="b"></i>Booked</span></div>'
    );
  }
  function itemTitle() {
    var b = S.item;
    return S.mode === "flight"
      ? b.name + " \u00B7 " + b.no + " \u00B7 " + S.cls
      : S.mode === "train"
        ? b.name +
          " " +
          b.no +
          " \u00B7 " +
          S.cls +
          " (" +
          TCLASS[S.cls].name +
          ")"
        : b.name + " \u00B7 " + b.type;
  }
  function vSeats() {
    var f = fare(),
      need = S.q.pax,
      b = S.item;
    return (
      stepper() +
      head() +
      '<div class="cols"><div class="card">' +
      seatGrid() +
      "</div>" +
      '<aside class="card sum"><h3>' +
      esc(itemTitle()) +
      '</h3><div class="row"><span>Departure</span><b style="color:var(--text)">' +
      clock(b.dep) +
      '</b></div><div class="row"><span>Arrival</span><b style="color:var(--text)">' +
      clock(b.arr) +
      "</b></div>" +
      '<p style="margin:12px 0 0;color:var(--muted)">Selected seats (' +
      S.seats.length +
      " of " +
      need +
      ')</p><div class="seatlist">' +
      (S.seats.length
        ? S.seats
            .map(function (s) {
              return "<span>" + s + "</span>";
            })
            .join("")
        : '<span style="background:#f1f5f9;color:#64748b">None yet</span>') +
      "</div>" +
      fareRows(f) +
      '<button class="btn" type="button" data-act="toPax"' +
      (S.seats.length === need ? "" : " disabled") +
      ">" +
      (S.seats.length === need
        ? "Continue"
        : "Select " + (need - S.seats.length) + " more seat(s)") +
      '</button><button class="btn o" type="button" style="margin-top:8px" data-act="back">Back to results</button></aside></div>'
    );
  }
  function vPax() {
    var f = fare(),
      n = S.q.pax,
      forms = "",
      i;
    for (i = 0; i < n; i++) {
      var p = S.pax[i] || {
          name: "",
          age: "",
          gender: "Male",
          pref: "No preference",
        },
        tag = S.mode === "train" ? "" : " \u00B7 Seat " + S.seats[i];
      forms +=
        '<div class="card pcard"><h3>Passenger ' +
        (i + 1) +
        tag +
        '</h3><div class="' +
        (S.mode === "train" ? "f4" : "f3") +
        '"><label>Full name<input data-i="' +
        i +
        '" data-k="name" value="' +
        esc(p.name) +
        '" maxlength="40" autocomplete="off"></label><label>Age<input data-i="' +
        i +
        '" data-k="age" inputmode="numeric" value="' +
        esc(p.age) +
        '" maxlength="2"></label><label>Gender<select data-i="' +
        i +
        '" data-k="gender">' +
        opts(["Male", "Female", "Other"], p.gender) +
        "</select></label>" +
        (S.mode === "train"
          ? '<label>Berth preference<select data-i="' +
            i +
            '" data-k="pref">' +
            opts(
              [
                "No preference",
                "Lower",
                "Middle",
                "Upper",
                "Side Lower",
                "Side Upper",
              ],
              p.pref,
            ) +
            "</select></label>"
          : "") +
        "</div></div>";
    }
    var bp = "";
    if (S.mode === "bus") {
      var b1 = [
          S.q.from + " Central Bus Stand",
          S.q.from + " Highway Point",
          S.q.from + " City Circle",
        ],
        d1 = [
          S.q.to + " Central Bus Stand",
          S.q.to + " Highway Point",
          S.q.to + " City Circle",
        ];
      bp =
        '<div class="card pcard"><h3>Boarding and dropping</h3><div class="f2"><label>Boarding point<select id="bp">' +
        opts(b1, S.bp || b1[0]) +
        '</select></label><label>Dropping point<select id="dp">' +
        opts(d1, S.dp || d1[0]) +
        "</select></label></div></div>";
    }
    return (
      stepper() +
      head() +
      '<div class="cols"><form class="pform" id="pf" novalidate>' +
      forms +
      '<div class="card pcard"><h3>Contact details</h3><div class="f2"><label>Mobile number<input id="phone" inputmode="numeric" maxlength="10" value="' +
      esc(S.contact.phone) +
      '" placeholder="10 digits"></label><label>Email<input id="email" type="email" value="' +
      esc(S.contact.email) +
      '" placeholder="you@example.com"></label></div></div>' +
      bp +
      (S.mode === "train" && S.item.cls[S.cls].st !== "AVL"
        ? '<div class="note">' +
          (S.item.cls[S.cls].st === "RAC"
            ? "RAC: you get a seat to sit, and a berth if someone cancels."
            : "Waiting list: your ticket confirms only if seats become free. Otherwise it is cancelled and refunded.") +
          "</div>"
        : "") +
      '<div class="err" id="err" role="alert">' +
      esc(S.err) +
      "</div></form>" +
      '<aside class="card sum"><h3>' +
      esc(itemTitle()) +
      "</h3>" +
      fareRows(f) +
      '<button class="btn" type="button" data-act="toPay">Continue to payment</button><button class="btn o" type="button" style="margin-top:8px" data-act="' +
      (S.mode === "train" ? "back" : "toSeats") +
      '">' +
      (S.mode === "train" ? "Back to trains" : "Change seats") +
      "</button></aside></div>"
    );
  }
  function vPay() {
    var f = fare();
    return (
      stepper() +
      head() +
      '<div class="cols"><div class="card"><h3 style="margin-top:0">Choose payment method</h3><div class="pay">' +
      ["UPI", "Credit or debit card", "Net banking"]
        .map(function (m) {
          return (
            '<label><input type="radio" name="pm" value="' +
            m +
            '"' +
            (S.pay === m ? " checked" : "") +
            "> " +
            m +
            "</label>"
          );
        })
        .join("") +
      '</div><p style="color:var(--muted);font-size:.9rem;margin-bottom:0">This is a demo. No real payment is taken.</p></div>' +
      '<aside class="card sum"><h3>' +
      esc(itemTitle()) +
      "</h3>" +
      fareRows(f) +
      '<button class="btn" type="button" data-act="confirm">Pay ' +
      money(f.total) +
      '</button><button class="btn o" type="button" style="margin-top:8px" data-act="toPax">Back</button></aside></div>'
    );
  }
  function ticketHtml(t) {
    var stc =
      t.status === "Cancelled" ? "x" : t.status === "Confirmed" ? "c" : "w";
    return (
      '<article class="card ticket" id="ticketCard"><div class="th"><div><b>' +
      MODES[t.mode].icon +
      " TripEase e-ticket</b><br><small>" +
      MODES[t.mode].label.replace(/s$/, "") +
      ' ticket</small></div><div style="text-align:right"><small>Booking ID (PNR)</small><br><b>' +
      esc(t.pnr) +
      "</b></div></div>" +
      '<div class="tb"><div class="route"><div><b>' +
      esc(t.from) +
      "</b><small>" +
      esc(t.fromCode) +
      " \u00B7 " +
      esc(t.depTime) +
      '</small></div><div class="mid ' +
      t.mode +
      '"></div><div style="text-align:right"><b>' +
      esc(t.to) +
      "</b><small>" +
      esc(t.toCode) +
      " \u00B7 " +
      esc(t.arrTime) +
      "</small></div></div>" +
      '<div class="meta">' +
      t.meta
        .map(function (m) {
          return (
            "<div><small>" +
            esc(m[0]) +
            "</small><b>" +
            esc(m[1]) +
            "</b></div>"
          );
        })
        .join("") +
      "</div>" +
      '<table class="tpax"><thead><tr><th>Passenger</th><th>Age</th><th>Gender</th><th>' +
      (t.mode === "train" ? "Coach / Berth" : "Seat") +
      "</th></tr></thead><tbody>" +
      t.rows
        .map(function (r) {
          return (
            "<tr><td>" +
            esc(r[0]) +
            "</td><td>" +
            esc(r[1]) +
            "</td><td>" +
            esc(r[2]) +
            "</td><td>" +
            esc(r[3]) +
            "</td></tr>"
          );
        })
        .join("") +
      "</tbody></table>" +
      (t.note ? '<p class="tnote">' + esc(t.note) + "</p>" : "") +
      "</div>" +
      '<div class="tf"><div><small style="color:var(--muted)">Amount paid (' +
      esc(t.pay) +
      ')</small><br><b style="font-size:1.4rem">' +
      money(t.total) +
      ' <span class="st ' +
      stc +
      '">' +
      esc(t.status) +
      "</span></b></div>" +
      barcode(t.pnr) +
      "</div></article>"
    );
  }
  function vTicket() {
    return (
      stepper() +
      '<div class="ok"><span>\u2705</span><div>Booking ' +
      (S.ticket.status === "Confirmed" ? "confirmed" : "received") +
      "! Your e-ticket is ready.</div></div>" +
      ticketHtml(S.ticket) +
      '<div class="actions"><button class="btn" type="button" data-act="print">Print ticket</button><button class="btn o" type="button" data-act="bookings">My bookings</button><button class="btn o" type="button" data-act="home">Book another ticket</button></div>'
    );
  }
  function vView() {
    return (
      '<div class="rhead"><h2>Your ticket</h2></div>' +
      ticketHtml(S.ticket) +
      '<div class="actions"><button class="btn" type="button" data-act="print">Print ticket</button><button class="btn o" type="button" data-act="bookings">Back to my bookings</button></div>'
    );
  }
  function vBookings() {
    return (
      '<div class="rhead"><h2>My bookings</h2><small>' +
      BK.length +
      " booking(s) saved in this browser</small></div>" +
      (BK.length
        ? BK.map(function (t) {
            var cancelled = t.status === "Cancelled",
              ask = S.cancelId === t.pnr;
            return (
              '<article class="card bk"><div><h3>' +
              MODES[t.mode].icon +
              " " +
              esc(t.from) +
              " \u2192 " +
              esc(t.to) +
              '<span class="st ' +
              (cancelled ? "x" : t.status === "Confirmed" ? "c" : "w") +
              '">' +
              esc(t.status) +
              "</span></h3><small>" +
              niceDate(t.date) +
              " \u00B7 " +
              esc(t.title) +
              " \u00B7 PNR " +
              esc(t.pnr) +
              "</small>" +
              (cancelled
                ? "<br><small>Refund of " +
                  money(t.refund) +
                  " (" +
                  t.pct +
                  "%) initiated in this demo.</small>"
                : "") +
              '</div><div class="actions" style="margin:0"><button class="btn o" type="button" data-act="view" data-id="' +
              t.pnr +
              '">View ticket</button>' +
              (cancelled
                ? ""
                : '<button class="btn o" type="button" data-act="cancel" data-id="' +
                  t.pnr +
                  '"' +
                  (ask
                    ? ' style="border-color:var(--bad);color:var(--bad)"'
                    : "") +
                  ">" +
                  (ask ? "Tap again to confirm" : "Cancel ticket") +
                  "</button>") +
              "</div></article>"
            );
          }).join("")
        : '<div class="card empty"><p style="font-size:2rem;margin:0">\uD83C\uDFAB</p><p>No bookings yet. Book your first ticket!</p><button class="btn" type="button" data-act="home">Book tickets</button></div>')
    );
  }

  // ---------- render ----------
  function render() {
    var v = S.view;
    app.innerHTML =
      v === "home"
        ? vHome()
        : v === "results"
          ? vResults()
          : v === "seats"
            ? vSeats()
            : v === "pax"
              ? vPax()
              : v === "pay"
                ? vPay()
                : v === "ticket"
                  ? vTicket()
                  : v === "view"
                    ? vView()
                    : vBookings();
    document.getElementById("bc").textContent = BK.filter(function (b) {
      return b.status !== "Cancelled";
    }).length;
    document
      .getElementById("tabSearch")
      .classList.toggle("on", v !== "bookings" && v !== "view");
    document
      .getElementById("tabBookings")
      .classList.toggle("on", v === "bookings" || v === "view");
    scrollTo({ top: 0 });
  }
  function go(v) {
    S.view = v;
    S.err = "";
    render();
  }

  // ---------- actions ----------
  function readPax() {
    var n = S.q.pax,
      out = [],
      i;
    for (i = 0; i < n; i++) {
      var g = function (k) {
        var el = app.querySelector('[data-i="' + i + '"][data-k="' + k + '"]');
        return el ? el.value.trim() : "";
      };
      out.push({
        name: g("name"),
        age: g("age"),
        gender: g("gender") || "Male",
        pref: g("pref") || "No preference",
      });
    }
    S.pax = out;
    var p = document.getElementById("phone"),
      e = document.getElementById("email"),
      b = document.getElementById("bp"),
      d = document.getElementById("dp");
    if (p) S.contact = { phone: p.value.trim(), email: e.value.trim() };
    if (b) {
      S.bp = b.value;
      S.dp = d.value;
    }
  }
  function validatePax() {
    for (var i = 0; i < S.pax.length; i++) {
      var p = S.pax[i];
      if (p.name.length < 2)
        return "Enter the name of passenger " + (i + 1) + ".";
      var a = Number(p.age);
      if (!a || a < 1 || a > 99)
        return "Enter a valid age (1 to 99) for passenger " + (i + 1) + ".";
    }
    if (!/^[6-9][0-9]{9}$/.test(S.contact.phone))
      return "Enter a valid 10-digit mobile number.";
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(S.contact.email))
      return "Enter a valid email address.";
    return "";
  }
  function search(from, to, date, pax, cls) {
    S.q = {
      from: from,
      to: to,
      date: date || S.q.date,
      pax: pax,
      cls: cls || S.q.cls,
    };
    if (from === to) {
      S.err = "Please choose two different cities.";
      render();
      return;
    }
    if (!date || date < dateIso(0)) {
      S.err = "Please choose today or a future date.";
      render();
      return;
    }
    S.list = genList(S.mode, S.q);
    S.filter = "All";
    S.sort = "dep";
    S.seats = [];
    S.pax = [];
    S.cls = S.mode === "bus" ? "bus" : S.mode === "flight" ? S.q.cls : "";
    go("results");
  }
  function allocateTrain(cl, c) {
    var info = TCLASS[S.cls],
      r = rng(hash(S.item.id + S.cls + S.q.pax + S.pax[0].name)),
      coach = info.coach + (1 + Math.floor(r() * 4)),
      start = 1 + Math.floor(r() * (info.n - 10)),
      used = {},
      rows = [],
      i;
    for (i = 0; i < S.pax.length; i++) {
      var p = S.pax[i],
        label;
      if (c.st === "AVL") {
        var n = start,
          tries = 0;
        while (
          (used[n] ||
            (p.pref !== "No preference" && BERTH[(n - 1) % 8] !== p.pref)) &&
          tries < info.n
        ) {
          n = (n % info.n) + 1;
          tries++;
        }
        if (used[n]) {
          n = start;
          while (used[n]) n++;
        }
        used[n] = 1;
        label = coach + " / " + n + " " + BERTH[(n - 1) % 8];
      } else label = c.st + " " + (c.n + i);
      rows.push([p.name, p.age, p.gender, label]);
    }
    return rows;
  }
  function makeTicket() {
    var b = S.item,
      f = fare(),
      m = S.mode,
      q = S.q,
      t = {
        pnr: pnrCode(m),
        mode: m,
        from: q.from,
        to: q.to,
        fromCode: code(m, q.from),
        toCode: code(m, q.to),
        date: q.date,
        depTime: clock(b.dep),
        arrTime: clock(b.arr),
        total: f.total,
        pay: S.pay,
        status: "Confirmed",
        pct: MODES[m].refund,
        created: Date.now(),
        note: "",
      };
    if (m === "flight") {
      t.title = b.name + " " + b.no;
      t.meta = [
        ["Date", niceDate(q.date)],
        ["Flight", b.name + " " + b.no],
        ["Class", S.cls],
        ["Stops", b.stops ? "1 stop" : "Non-stop"],
        ["Duration", dur(b.dur)],
        [
          "Baggage",
          S.cls === "Business"
            ? "25 kg check-in + 7 kg cabin"
            : "15 kg check-in + 7 kg cabin",
        ],
      ];
      t.rows = S.pax.map(function (p, i) {
        return [p.name, p.age, p.gender, S.seats[i]];
      });
      t.note =
        "Please reach the airport 2 hours before departure and carry a valid photo ID.";
    } else if (m === "train") {
      var c = b.cls[S.cls];
      t.title = b.name + " " + b.no;
      t.rows = allocateTrain(S.cls, c);
      t.status =
        c.st === "AVL" ? "Confirmed" : c.st === "RAC" ? "RAC" : "Waitlisted";
      t.meta = [
        ["Date", niceDate(q.date)],
        ["Train", b.name + " (" + b.no + ")"],
        ["Class", S.cls + " \u00B7 " + TCLASS[S.cls].name],
        ["Boarding", q.from + " (" + STN[q.from] + ")"],
        ["Destination", q.to + " (" + STN[q.to] + ")"],
        ["Duration", dur(b.dur)],
      ];
      t.note =
        c.st === "AVL"
          ? "Carry a valid photo ID. Coach and berth are shown for each passenger."
          : c.st === "RAC"
            ? "RAC: seat to sit is guaranteed. A berth is given if a confirmed passenger cancels."
            : "Waiting list: this ticket confirms only if seats become free.";
    } else {
      t.title = b.name + " " + b.type;
      t.meta = [
        ["Date", niceDate(q.date)],
        ["Bus", b.name],
        ["Type", b.type],
        ["Seats", S.seats.join(", ")],
        ["Boarding", S.bp || q.from + " Central Bus Stand"],
        ["Dropping", S.dp || q.to + " Central Bus Stand"],
      ];
      t.rows = S.pax.map(function (p, i) {
        return [p.name, p.age, p.gender, S.seats[i]];
      });
    }
    return t;
  }
  app.addEventListener("submit", function (e) {
    e.preventDefault();
    if (e.target.id === "sf") {
      var c = document.getElementById("cls");
      search(
        document.getElementById("from").value,
        document.getElementById("to").value,
        document.getElementById("date").value,
        Number(document.getElementById("pax").value),
        c ? c.value : S.q.cls,
      );
    }
  });
  app.addEventListener("change", function (e) {
    if (e.target.id === "sort") {
      S.sort = e.target.value;
      render();
    }
    if (e.target.name === "pm") S.pay = e.target.value;
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-act]");
    if (!b) return;
    var a = b.dataset.act,
      d = b.dataset,
      it;
    if (a === "home") go("home");
    else if (a === "bookings") go("bookings");
    else if (a === "mode") {
      S.mode = d.v;
      var cs = MODES[S.mode].cities;
      S.q.from = cs.indexOf(S.q.from) > -1 ? S.q.from : cs[0];
      S.q.to = cs.indexOf(S.q.to) > -1 && S.q.to !== S.q.from ? S.q.to : cs[1];
      S.err = "";
      render();
    } else if (a === "swap") {
      var f = document.getElementById("from"),
        t = document.getElementById("to"),
        x = f.value;
      f.value = t.value;
      t.value = x;
    } else if (a === "route")
      search(
        d.f,
        d.t,
        S.q.date >= dateIso(0) ? S.q.date : dateIso(3),
        S.q.pax,
        S.q.cls,
      );
    else if (a === "filter") {
      S.filter = d.v;
      render();
    } else if (a === "pick") {
      S.item = S.list.filter(function (x) {
        return x.id === d.id;
      })[0];
      S.seats = [];
      go("seats");
    } else if (a === "pickclass") {
      S.item = S.list.filter(function (x) {
        return x.id === d.id;
      })[0];
      S.cls = d.c;
      go("pax");
    } else if (a === "seat") {
      var i = S.seats.indexOf(d.n);
      if (i > -1) S.seats.splice(i, 1);
      else if (S.seats.length < S.q.pax) S.seats.push(d.n);
      else {
        S.seats.shift();
        S.seats.push(d.n);
      }
      S.seats.sort(function (p, q) {
        return (
          parseInt(p) - parseInt(q) || (p.slice(-1) > q.slice(-1) ? 1 : -1)
        );
      });
      render();
    } else if (a === "back") go("results");
    else if (a === "toSeats") {
      readPax();
      go("seats");
    } else if (a === "toPax") go("pax");
    else if (a === "toPay") {
      readPax();
      var msg = validatePax();
      if (msg) {
        S.err = msg;
        document.getElementById("err").textContent = msg;
        return;
      }
      go("pay");
    } else if (a === "confirm") {
      var tk = makeTicket();
      BK.unshift(tk);
      save();
      S.ticket = tk;
      go("ticket");
    } else if (a === "print") window.print();
    else if (a === "view") {
      S.ticket = BK.filter(function (x) {
        return x.pnr === d.id;
      })[0];
      go("view");
    } else if (a === "cancel") {
      if (S.cancelId !== d.id) {
        S.cancelId = d.id;
        render();
        return;
      }
      it = BK.filter(function (x) {
        return x.pnr === d.id;
      })[0];
      it.status = "Cancelled";
      it.refund = Math.round((it.total * it.pct) / 100);
      S.cancelId = "";
      save();
      render();
    }
  });
  render();
})();
