/* @ds-bundle: {"format":4,"namespace":"Nestfolio","components":[{"name":"Button"},{"name":"StatusPill"},{"name":"Delta"},{"name":"Panel"},{"name":"StatTile"},{"name":"AssetRow"},{"name":"Field"},{"name":"SegmentedControl"},{"name":"NavItem"},{"name":"PortfolioChart"}]} */
(function () {
  var R = window.React, h = R.createElement;
  var MINUS = "−", DASH = "—";
  function cx() { return Array.prototype.filter.call(arguments, Boolean).join(" "); }
  function omit(o, keys) { var r = {}; for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k) && keys.indexOf(k) < 0) r[k] = o[k]; return r; }
  var uidN = 0; function useUid(p) { var r = R.useRef(null); if (!r.current) r.current = p + (++uidN); return r.current; }

  /* ---------- formatting ---------- */
  function money(v, cur, loc, opts) {
    return new Intl.NumberFormat(loc || "en-GB", Object.assign({ style: "currency", currency: cur || "EUR" }, opts || {})).format(v);
  }
  function signedMoney(v, cur, loc) { var s = money(Math.abs(v), cur, loc); return v > 0 ? "+" + s : v < 0 ? MINUS + s : s; }
  function signedPct(v, d) { var s = Math.abs(v).toFixed(d == null ? 2 : d) + "%"; return v > 0 ? "+" + s : v < 0 ? MINUS + s : s; }
  function civil(d, loc, o) { return new Date(d + "T00:00:00Z").toLocaleDateString(loc || "en-GB", Object.assign({ timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }, o || {})); }
  function reducedMotion() { try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) { return false; } }

  /* ---------- Button ---------- */
  // state: idle | loading | success. All labels share one grid cell, so the width never jumps.
  function Button(p) {
    var state = p.state || "idle";
    var rest = omit(p, ["variant", "size", "className", "icon", "children", "state", "loadingLabel", "successLabel"]);
    rest.type = rest.type || "button";
    rest.className = cx("nf-btn", "nf-btn-" + (p.variant || "secondary"), p.size === "sm" && "nf-btn-sm", p.className);
    if (!p.loadingLabel && !p.successLabel) return h("button", rest, p.icon || null, p.children);
    if (state === "loading") rest["aria-busy"] = "true";
    var check = h("svg", { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, h("path", { d: "M5 12.5l4.2 4.2L19 7" }));
    function layer(key, show, kids) { return h("span", { key: key, "aria-hidden": show ? undefined : "true" }, kids); }
    return h("button", rest, h("span", { className: "nf-btn-states" },
      layer("idle", state === "idle", [p.icon ? h(R.Fragment, { key: "i" }, p.icon) : null, h("span", { key: "t" }, p.children)]),
      layer("loading", state === "loading", [h("span", { key: "s", className: "nf-spin", "aria-hidden": "true" }), h("span", { key: "t" }, p.loadingLabel || p.children)]),
      layer("success", state === "success", [h(R.Fragment, { key: "c" }, check), h("span", { key: "t" }, p.successLabel || p.children)])),
      h("span", { className: "nf-sr", "aria-live": "polite" }, state === "loading" ? (p.loadingLabel || "") : state === "success" ? (p.successLabel || "") : ""));
  }

  /* ---------- StatusPill ---------- */
  function StatusPill(p) {
    var tone = p.tone || "neutral";
    return h("span", { className: cx("nf-pill", tone !== "neutral" && "nf-pill-" + tone, p.className) }, p.children);
  }

  /* ---------- Delta ---------- */
  function Delta(p) {
    if (p.value == null || isNaN(p.value)) {
      return h("span", { className: cx("nf-delta", "nf-delta-none", p.className), "aria-label": p.unavailableLabel || "Price change unavailable" }, DASH);
    }
    var v = Number(p.value), dir = v > 0 ? "positive" : v < 0 ? "negative" : "flat";
    var text = p.kind === "amount" ? signedMoney(v, p.currency, p.locale) : signedPct(v, p.digits);
    return h("span", { className: cx("nf-delta", "nf-delta-" + dir, p.chip && "nf-delta-chip", p.className) }, text);
  }

  /* ---------- Panel ---------- */
  function Panel(p) {
    var head = (p.title || p.action) ? h("div", { className: "nf-panel-head" },
      h("div", { style: { minWidth: 0 } }, p.title ? h(p.titleAs || "h2", { className: "nf-panel-title" }, p.title) : null, p.subtitle ? h("p", { className: "nf-panel-sub" }, p.subtitle) : null),
      p.action ? h("div", { className: "nf-row", style: { gap: 4, flex: "none" } }, p.action) : null) : null;
    return h("section", { className: cx("nf-panel", p.raised && "nf-panel-raised", p.className), style: p.style, "aria-label": typeof p.title === "string" ? p.title : undefined }, head, p.children);
  }

  /* ---------- StatTile ---------- */
  function StatTile(p) {
    var unavailable = p.value == null;
    return h("div", { className: cx("nf-stat", p.plain ? null : "nf-stat-boxed", p.className) },
      h("span", { className: "nf-stat-label" }, p.label),
      h("span", { className: cx("nf-stat-value", p.tone && "nf-delta-" + p.tone) }, unavailable ? DASH : p.value),
      unavailable ? h("span", { className: "nf-stat-foot" }, h(StatusPill, { tone: "neutral" }, p.unavailableReason || "Unavailable")) :
        (p.delta != null || p.footnote) ? h("span", { className: "nf-stat-foot" },
          p.delta != null ? h(Delta, { value: p.delta, kind: p.deltaKind, chip: true }) : null, p.footnote || null) : null);
  }

  /* ---------- AssetRow ---------- */
  function AssetMark(p) {
    var f = R.useState(false), failed = f[0];
    var text = (p.symbol || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 3).toUpperCase();
    var has = p.logo && !failed;
    return h("span", { className: cx("nf-asset-mark", has && "has-logo"), "aria-hidden": "true" },
      has ? h("img", { src: p.logo, alt: "", width: 36, height: 36, className: p.inset ? "is-inset" : undefined, loading: "lazy", decoding: "async", onError: function () { f[1](true); } }) : text);
  }
  function AssetRow(p) {
    return h("div", { className: cx("nf-asset", p.className), role: "row", "data-interactive": p.onClick ? "" : undefined, onClick: p.onClick },
      h("span", { role: "cell" }, h(AssetMark, { logo: p.logo, inset: p.inset, symbol: p.symbol })),
      h("div", { role: "cell", style: { minWidth: 0 } },
        h("div", { className: "nf-asset-name", title: typeof p.name === "string" ? p.name : undefined }, p.name),
        h("div", { className: "nf-asset-meta" }, [p.symbol, p.detail].filter(Boolean).join(" · "))),
      h("div", { role: "cell", className: "nf-asset-val" }, p.value == null ? h("span", { "aria-label": "Value unavailable", style: { color: "var(--muted)" } }, DASH) : p.value),
      h("div", { role: "cell", className: "nf-asset-chg" }, h(Delta, { value: p.change })));
  }

  /* ---------- Field ---------- */
  function Field(p) {
    var gen = useUid("nf-f-"), id = p.id || gen, invalid = !!p.error;
    var rest = omit(p, ["label", "hint", "error", "prefix", "suffix", "numeric", "className", "id"]);
    rest.id = id; rest.className = cx("nf-input", p.numeric && "nf-input-num");
    if (p.numeric) rest.inputMode = rest.inputMode || "decimal";
    if (invalid) rest["aria-invalid"] = "true";
    rest["aria-describedby"] = id + "-help";
    return h("div", { className: cx("nf-field", p.className) },
      h("label", { className: "nf-label", htmlFor: id }, p.label),
      h("div", { className: cx("nf-control", invalid && "nf-invalid") },
        p.prefix ? h("span", { className: "nf-affix", "aria-hidden": "true" }, p.prefix) : null,
        h("input", rest),
        p.suffix ? h("span", { className: "nf-affix", "aria-hidden": "true" }, p.suffix) : null),
      // the help line always reserves its height, so an error never makes the form jump
      h("span", { id: id + "-help", className: cx("nf-help", invalid && "nf-err"), role: invalid ? "alert" : undefined }, p.error || p.hint || ""));
  }

  /* ---------- SegmentedControl ---------- */
  function SegmentedControl(p) {
    var opts = (p.options || []).map(function (o) { return typeof o === "object" ? o : { value: o, label: o }; });
    var st = R.useState(p.defaultValue != null ? p.defaultValue : (opts[0] && opts[0].value));
    var value = p.value != null ? p.value : st[0];
    var refs = R.useRef({}), ind = R.useState(null), first = R.useRef(true);
    var useLE = R.useLayoutEffect || R.useEffect;
    useLE(function () {
      var el = refs.current[value]; if (!el) return;
      ind[1]({ x: el.offsetLeft, w: el.offsetWidth, still: first.current });
      first.current = false;
    }, [value, opts.length]);
    return h("div", { className: cx("nf-seg", p.className), role: "group", "aria-label": p.label },
      ind[0] ? h("span", { className: cx("nf-seg-ind", ind[0].still && "nf-no-anim"), "aria-hidden": "true", style: { width: ind[0].w, transform: "translateX(" + ind[0].x + "px)" } }) : null,
      opts.map(function (o) {
        return h("button", { key: o.value, ref: function (el) { refs.current[o.value] = el; }, type: "button", className: "nf-seg-btn", "aria-pressed": o.value === value ? "true" : "false",
          onClick: function () { st[1](o.value); if (p.onChange) p.onChange(o.value); } }, o.label);
      }));
  }

  /* ---------- NavItem ---------- */
  function NavItem(p) {
    var tag = p.href ? "a" : "button";
    var props = { className: cx("nf-nav", p.compact && "nf-nav-compact", p.className), onClick: p.onClick };
    if (p.href) props.href = p.href; else props.type = "button";
    if (p.current) props["aria-current"] = "page";
    if (p.compact) props.title = p.label;
    return h(tag, props,
      h("span", { className: "nf-nav-icon", "aria-hidden": "true" }, p.icon || null),
      h("span", { className: "nf-nav-label" }, p.label),
      p.count != null ? h("span", { className: "nf-nav-count" }, p.count) : null);
  }

  /* ---------- PortfolioChart ---------- */
  // Monotone cubic (Steffen): passes through every observation and never overshoots its neighbours.
  function monotonePath(pts) {
    var n = pts.length; if (n === 1) return "";
    if (n === 2) return "M" + pts[0][0] + "," + pts[0][1] + "L" + pts[1][0] + "," + pts[1][1];
    var hs = [], ds = [], m = [], i;
    for (i = 0; i < n - 1; i++) { hs[i] = pts[i + 1][0] - pts[i][0]; ds[i] = (pts[i + 1][1] - pts[i][1]) / hs[i]; }
    for (i = 1; i < n - 1; i++) {
      var pp = (ds[i - 1] * hs[i] + ds[i] * hs[i - 1]) / (hs[i - 1] + hs[i]);
      m[i] = (Math.sign(ds[i - 1]) + Math.sign(ds[i])) * Math.min(Math.abs(ds[i - 1]), Math.abs(ds[i]), 0.5 * Math.abs(pp));
    }
    m[0] = ds[0]; m[n - 1] = ds[n - 2];
    // endpoint tangents limited so the end segments stay monotone too
    if (Math.sign(m[0]) !== Math.sign(ds[0])) m[0] = 0; else if (Math.abs(m[0]) > 2 * Math.abs(ds[0])) m[0] = 2 * ds[0];
    var d = "M" + pts[0][0] + "," + pts[0][1];
    for (i = 0; i < n - 1; i++) {
      var t = hs[i] / 3;
      d += "C" + (pts[i][0] + t) + "," + (pts[i][1] + m[i] * t) + " " + (pts[i + 1][0] - t) + "," + (pts[i + 1][1] - m[i + 1] * t) + " " + pts[i + 1][0] + "," + pts[i + 1][1];
    }
    return d;
  }
  function niceTicks(min, max, count) {
    var span = max - min || 1, raw = span / count, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = mag;
    [1, 2, 2.5, 5, 10].some(function (f) { step = f * mag; return raw <= step; });
    var t = [], v = Math.ceil(min / step) * step;
    for (; v <= max + 1e-9; v += step) t.push(Math.round(v * 1e6) / 1e6);
    return t;
  }

  function PortfolioChart(p) {
    var data = p.data || [], cur = p.currency || "EUR", loc = p.locale || "en-GB";
    var heightPx = p.height || 340, axisRight = p.axis !== "left";
    var id = useUid("nf-pc-");
    var wrapRef = R.useRef(null), tipRef = R.useRef(null);
    var wS = R.useState(720), width = wS[0];
    var hov = R.useState(null), hoverIdx = hov[0], setHover = hov[1];
    var pin = R.useState(null), pinIdx = pin[0], setPin = pin[1];
    var kb = R.useState(false), viaKeyboard = kb[0], setKb = kb[1];
    var firstMount = R.useRef(true), returning = R.useRef(false);
    var animate = p.animate !== false && !reducedMotion() && firstMount.current;
    R.useEffect(function () { firstMount.current = false; }, []);
    R.useEffect(function () {
      var el = wrapRef.current; if (!el) return;
      var set = function () { setW(Math.max(280, Math.round(el.getBoundingClientRect().width))); };
      function setW(v) { wS[1](v); }
      set();
      if (typeof ResizeObserver === "undefined") return;
      var ro = new ResizeObserver(set); ro.observe(el); return function () { ro.disconnect(); };
    }, []);

    var valid = []; data.forEach(function (d, i) { if (d.value != null && !isNaN(d.value)) valid.push(i); });
    var be = p.breakEven != null ? p.breakEven : (valid.length ? data[valid[0]].value : 0);

    var padL = axisRight ? 8 : 64, padR = axisRight ? 64 : 8, padT = 16, padB = 32;
    var W = width, H = heightPx, pw = W - padL - padR, ph = H - padT - padB;
    var t0 = valid.length ? Date.parse(data[0].date) : 0, t1 = valid.length ? Date.parse(data[data.length - 1].date) : 1;
    var vals = valid.map(function (i) { return data[i].value; }).concat([be]);
    var vmin = Math.min.apply(null, vals), vmax = Math.max.apply(null, vals), pad = (vmax - vmin) * 0.08 || Math.abs(be) * 0.05 || 1;
    var ticks = niceTicks(vmin - pad, vmax + pad, 6);
    var lo = Math.min(ticks[0], vmin - pad), hi = Math.max(ticks[ticks.length - 1], vmax + pad);
    function X(i) { return padL + (t1 === t0 ? pw / 2 : (Date.parse(data[i].date) - t0) / (t1 - t0) * pw); }
    function Y(v) { return padT + (hi - v) / (hi - lo) * ph; }
    var yBe = Y(be);

    // split into runs of consecutive valuations; a missing valuation leaves a gap
    var runs = [], run = [];
    data.forEach(function (d, i) { if (d.value != null && !isNaN(d.value)) run.push(i); else if (run.length) { runs.push(run); run = []; } });
    if (run.length) runs.push(run);

    var lines = [], areas = [], dots = [];
    runs.forEach(function (r) {
      var pts = r.map(function (i) { return [X(i), Y(data[i].value)]; });
      if (pts.length === 1) { dots.push(r[0]); return; }
      var line = monotonePath(pts);
      lines.push(line);
      areas.push(line + "L" + pts[pts.length - 1][0] + "," + yBe + "L" + pts[0][0] + "," + yBe + "Z");
    });
    var topY = Y(vmax), botY = Y(vmin);
    var last = valid.length ? valid[valid.length - 1] : null;

    // month labels, thinned to fit
    var months = [], lastX = -1e9, seen = {};
    data.forEach(function (d, i) {
      var key = d.date.slice(0, 7); if (seen[key]) return; seen[key] = 1;
      var x = X(i); if (x - lastX < 44) return; lastX = x;
      months.push({ x: x, label: civil(d.date, loc, { day: undefined, year: undefined, month: "short" }) });
    });

    var active = pinIdx != null ? pinIdx : hoverIdx;
    function nearest(clientX) {
      var rect = wrapRef.current.getBoundingClientRect(), x = clientX - rect.left, best = null, bd = 1e9;
      valid.forEach(function (i) { var dd = Math.abs(X(i) - x); if (dd < bd) { bd = dd; best = i; } });
      return best;
    }
    function step(from, dir, n) {
      var k = valid.indexOf(from); if (k < 0) k = dir > 0 ? -1 : valid.length;
      k = Math.max(0, Math.min(valid.length - 1, k + dir * (n || 1))); return valid[k];
    }
    function onKey(e) {
      var base = active != null ? active : last, next = null;
      if (e.key === "ArrowRight") next = step(base, 1); else if (e.key === "ArrowLeft") next = step(base, -1);
      else if (e.key === "PageUp") next = step(base, 1, 4); else if (e.key === "PageDown") next = step(base, -1, 4);
      else if (e.key === "Home") next = valid[0]; else if (e.key === "End") next = last;
      else if (e.key === "Escape") { if (pinIdx != null) e.stopPropagation(); setPin(null); setHover(null); wrapRef.current.focus(); return; }
      if (next != null) { e.preventDefault(); setKb(true); setPin(next); }
    }

    var tip = null, marker = null, announce = "";
    if (active != null) {
      var d = data[active], gain = d.value - be, up = gain >= 0, mx = X(active), my = Y(d.value);
      marker = h("g", { "aria-hidden": "true" },
        h("line", { className: "nf-chart-guide", x1: mx, x2: mx, y1: padT, y2: padT + ph }),
        h("circle", { className: cx("nf-chart-ring", up ? "nf-chart-dot-up" : "nf-chart-dot-down"), cx: mx, cy: my, r: 5 }));
      var gainText = signedMoney(gain, cur, loc) + (gain >= 0 ? " net gain" : " net loss");
      announce = civil(d.date, loc) + ", " + money(d.value, cur, loc) + ", " + gainText;
      var tw = 200, left = mx + 14, flip = left + tw > W; if (flip) left = mx - tw - 14; left = Math.max(0, left);
      var top = Math.max(0, Math.min(my - 40, H - 120));
      tip = h("div", { key: pinIdx != null ? "pinned" : "hover", ref: tipRef, role: pinIdx != null ? "dialog" : undefined, "aria-label": pinIdx != null ? "Details for " + civil(d.date, loc) : undefined,
          className: cx("nf-tip", pinIdx != null && "nf-tip-pinned", !viaKeyboard && "nf-tip-enter"), style: { left: left, top: top, width: tw, boxSizing: "border-box", "--tip-origin": (flip ? "right" : "left") + " " + (my - top) + "px" } },
        h("div", { className: "nf-tip-date" }, civil(d.date, loc, { weekday: "short" })),
        h("div", { className: "nf-tip-value" }, money(d.value, cur, loc)),
        h("div", { className: "nf-tip-gain", style: { color: up ? "var(--tooltip-positive)" : "var(--tooltip-negative)" } }, gainText),
        pinIdx != null && p.onViewDate ? h("button", { type: "button", className: "nf-tip-btn", onClick: function (e) { e.stopPropagation(); returning.current = true; setPin(null); wrapRef.current.focus(); p.onViewDate(d.date); } }, "View this date") : null);
    }

    var first = valid.length ? data[valid[0]] : null, lastD = last != null ? data[last] : null;
    var summary = first && lastD ? "Portfolio value from " + civil(first.date, loc) + " to " + civil(lastD.date, loc) + ": " + money(first.value, cur, loc) + " to " + money(lastD.value, cur, loc) + ". Break-even " + money(be, cur, loc) + ". " + signedMoney(lastD.value - be, cur, loc) + (lastD.value >= be ? " net gain." : " net loss.") + " Use arrow keys to inspect each date." : "No valuations in this period.";

    var clipUp = id + "-up", clipDn = id + "-dn", gUp = id + "-gu", gDn = id + "-gd";
    var svg = h("svg", { width: W, height: H, viewBox: "0 0 " + W + " " + H, "aria-hidden": "true" },
      h("defs", null,
        h("clipPath", { id: clipUp }, h("rect", { x: 0, y: -4, width: W, height: Math.max(0, yBe + 4) })),
        h("clipPath", { id: clipDn }, h("rect", { x: 0, y: yBe, width: W, height: Math.max(0, H - yBe + 4) })),
        h("linearGradient", { id: gUp, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: topY, y2: yBe },
          h("stop", { offset: 0, style: { stopColor: "var(--chart-trend-up)", stopOpacity: "var(--chart-trend-fill-opacity)" } }),
          h("stop", { offset: 1, style: { stopColor: "var(--chart-trend-up)", stopOpacity: 0 } })),
        h("linearGradient", { id: gDn, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: yBe, y2: Math.max(botY, yBe + 1) },
          h("stop", { offset: 0, style: { stopColor: "var(--chart-trend-down)", stopOpacity: 0 } }),
          h("stop", { offset: 1, style: { stopColor: "var(--chart-trend-down)", stopOpacity: "var(--chart-trend-fill-opacity)" } }))),
      ticks.map(function (t) {
        var y = Y(t);
        return h("g", { key: t },
          h("line", { className: "nf-chart-grid", x1: padL, x2: padL + pw, y1: y, y2: y }),
          h("text", { className: "nf-chart-axis", x: axisRight ? W - 4 : padL - 8, y: y + 4, textAnchor: "end" }, money(t, cur, loc, { notation: "compact", maximumFractionDigits: 1 })));
      }),
      months.map(function (m) { return h("text", { key: m.x, className: "nf-chart-axis", x: m.x, y: H - 8, textAnchor: "middle" }, m.label); }),
      h("g", { className: animate ? "nf-chart-reveal" : undefined },
        areas.map(function (a, i) { return h("g", { key: "a" + i }, h("path", { d: a, fill: "url(#" + gUp + ")", clipPath: "url(#" + clipUp + ")" }), h("path", { d: a, fill: "url(#" + gDn + ")", clipPath: "url(#" + clipDn + ")" })); }),
        lines.map(function (l, i) { return h("g", { key: "l" + i }, h("path", { d: l, className: "nf-chart-line nf-chart-up", clipPath: "url(#" + clipUp + ")" }), h("path", { d: l, className: "nf-chart-line nf-chart-down", clipPath: "url(#" + clipDn + ")" })); }),
        dots.map(function (i) { var v = data[i].value; return h("circle", { key: "d" + i, cx: X(i), cy: Y(v), r: 2.5, className: v >= be ? "nf-chart-dot-up" : "nf-chart-dot-down" }); }),
        last != null ? h("circle", { cx: X(last), cy: Y(data[last].value), r: 4, className: data[last].value >= be ? "nf-chart-dot-up" : "nf-chart-dot-down" }) : null),
      h("line", { className: "nf-chart-be", x1: padL, x2: padL + pw, y1: yBe, y2: yBe }),
      h("text", { x: padL + pw, y: yBe - 8, textAnchor: "end" },
        h("tspan", { className: "nf-chart-be-label" }, "Break-even  "),
        h("tspan", { className: "nf-chart-be-value" }, money(be, cur, loc))),
      marker,
      h("rect", { x: padL, y: padT, width: pw, height: ph, fill: "transparent", style: { cursor: "crosshair" } }));

    return h("div", { className: cx("nf-chart-wrap", p.className) },
      h("div", { ref: wrapRef, className: "nf-chart", tabIndex: 0, role: "group", "aria-roledescription": "chart", "aria-label": p.label || "Portfolio value", "aria-describedby": id + "-sum",
          onKeyDown: onKey,
          onFocus: function (e) { if (returning.current) { returning.current = false; return; } var fv = false; try { fv = e.target.matches(":focus-visible"); } catch (x) {} if (fv && e.target === wrapRef.current && active == null && last != null) { setKb(true); setPin(last); } },
          onBlur: function (e) { if (!wrapRef.current.contains(e.relatedTarget)) { setPin(null); setHover(null); } },
          onPointerMove: function (e) { if (e.pointerType === "mouse") { setKb(false); setHover(nearest(e.clientX)); } },
          onPointerLeave: function (e) { if (e.pointerType === "mouse") setHover(null); },
          onClick: function (e) { if (tipRef.current && tipRef.current.contains(e.target)) return; setKb(false); var n = nearest(e.clientX); setPin(pinIdx === n ? null : n); } },
        svg, tip),
      h("p", { id: id + "-sum", className: "nf-sr" }, summary),
      h("div", { className: "nf-sr", "aria-live": "polite" }, viaKeyboard ? announce : ""),
      p.legend === false ? null : h("div", { className: "nf-legend", "aria-hidden": "true" },
        h("span", null, h("i", { className: "nf-lg-up" }), "Net gain"),
        h("span", null, h("i", { className: "nf-lg-down" }), "Net loss"),
        h("span", null, h("i", { className: "nf-lg-be" }), "Break-even")));
  }

  var ns = window.Nestfolio = window.Nestfolio || {};
  ns.Button = Button; ns.StatusPill = StatusPill; ns.Delta = Delta; ns.Panel = Panel; ns.StatTile = StatTile;
  ns.AssetRow = AssetRow; ns.Field = Field; ns.SegmentedControl = SegmentedControl; ns.NavItem = NavItem; ns.PortfolioChart = PortfolioChart;
  ns.format = { money: money, signedMoney: signedMoney, signedPct: signedPct, civilDate: civil };
})();
