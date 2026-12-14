
(function(){
  "use strict";
  // Broken favicon -> initials tile, never a broken-image icon.
  document.addEventListener("error", function(ev){
    var t = ev.target;
    if(t && t.tagName === "IMG" && t.classList.contains("fav")){
      var span = document.createElement("span");
      span.className = "tile"; span.textContent = t.getAttribute("data-i") || "?";
      t.replaceWith(span);
    }
  }, true);
  // ---- custom dropdowns: replace native select UI, keep the select as
  // the value holder so filtering logic and change events stay identical.
  (function(){
    var openDD = null;
    function closeDD(dd, focusBtn){
      if(!dd) return;
      dd.classList.remove("open");
      dd.querySelector(".ov-dd-menu").hidden = true;
      dd.querySelector(".ov-dd-btn").setAttribute("aria-expanded", "false");
      if(openDD === dd) openDD = null;
      if(focusBtn) dd.querySelector(".ov-dd-btn").focus();
    }
    document.addEventListener("pointerdown", function(ev){
      if(openDD && !openDD.contains(ev.target)) closeDD(openDD, false);
    });
    document.querySelectorAll(".filters select").forEach(function(sel){
      var wrap = document.createElement("span");
      wrap.className = "ov-dd";
      sel.parentNode.insertBefore(wrap, sel);
      wrap.appendChild(sel);
      sel.setAttribute("aria-hidden", "true");
      sel.tabIndex = -1;
      var btn = document.createElement("button");
      btn.type = "button"; btn.className = "ov-dd-btn";
      btn.setAttribute("aria-haspopup", "listbox");
      btn.setAttribute("aria-expanded", "false");
      var labelId = sel.getAttribute("aria-labelledby");
      if(labelId) btn.setAttribute("aria-labelledby", labelId);
      btn.innerHTML = '<span class="ov-dd-val"></span><span class="ov-dd-chev" aria-hidden="true"></span>';
      var menu = document.createElement("ul");
      menu.className = "ov-dd-menu"; menu.setAttribute("role", "listbox");
      menu.hidden = true;
      if(labelId) menu.setAttribute("aria-labelledby", labelId);
      var opts = Array.prototype.slice.call(sel.options);
      var items = opts.map(function(o, i){
        var li = document.createElement("li");
        li.className = "ov-dd-opt"; li.setAttribute("role", "option");
        li.id = sel.id + "-opt-" + i; li.tabIndex = -1;
        li.innerHTML = '<span class="ov-dd-check" aria-hidden="true">✓</span>';
        li.appendChild(document.createTextNode(o.textContent));
        li.addEventListener("click", function(){ choose(i, true); });
        li.addEventListener("pointerenter", function(){ setActive(i, false); });
        menu.appendChild(li);
        return li;
      });
      wrap.appendChild(btn); wrap.appendChild(menu);
      var active = Math.max(0, sel.selectedIndex);
      function sync(){
        btn.querySelector(".ov-dd-val").textContent =
          sel.options[sel.selectedIndex].textContent;
        items.forEach(function(li, i){
          li.setAttribute("aria-selected", i === sel.selectedIndex ? "true" : "false");
        });
      }
      function setActive(i, scroll){
        active = Math.max(0, Math.min(items.length - 1, i));
        items.forEach(function(li, j){ li.classList.toggle("active", j === active); });
        menu.setAttribute("aria-activedescendant", items[active].id);
        if(scroll) items[active].scrollIntoView({block: "nearest"});
      }
      function open(){
        if(openDD && openDD !== wrap) closeDD(openDD, false);
        wrap.classList.add("open"); menu.hidden = false;
        menu.style.left = "0px";
        var r = menu.getBoundingClientRect();
        if(r.right > window.innerWidth - 16)
          menu.style.left = (window.innerWidth - 16 - r.right) + "px";
        btn.setAttribute("aria-expanded", "true"); openDD = wrap;
        setActive(Math.max(0, sel.selectedIndex), true);
        menu.focus && menu.setAttribute("tabindex", "-1");
      }
      function choose(i, focusBtn){
        if(sel.selectedIndex !== i){
          sel.selectedIndex = i; sync();
          sel.dispatchEvent(new Event("change", {bubbles: true}));
        }
        closeDD(wrap, focusBtn);
      }
      btn.addEventListener("click", function(){
        wrap.classList.contains("open") ? closeDD(wrap, false) : open();
      });
      btn.addEventListener("keydown", function(ev){
        if(["ArrowDown", "ArrowUp", "Enter", " "].indexOf(ev.key) !== -1){
          ev.preventDefault();
          if(!wrap.classList.contains("open")) open();
          else if(ev.key === "Enter" || ev.key === " ") choose(active, true);
          else setActive(active + (ev.key === "ArrowDown" ? 1 : -1), true);
        } else if(ev.key === "Escape"){ closeDD(wrap, true); }
        else if(ev.key === "Home" && wrap.classList.contains("open")){ ev.preventDefault(); setActive(0, true); }
        else if(ev.key === "End" && wrap.classList.contains("open")){ ev.preventDefault(); setActive(items.length - 1, true); }
        else if(ev.key === "Tab"){ closeDD(wrap, false); }
        else if(ev.key.length === 1 && wrap.classList.contains("open")){
          var k = ev.key.toLowerCase();
          for(var n = 1; n <= opts.length; n++){
            var j = (active + n) % opts.length;
            if(opts[j].textContent.toLowerCase().indexOf(k) === 0){ setActive(j, true); break; }
          }
        }
      });
      menu.addEventListener("keydown", function(ev){ btn.dispatchEvent(new KeyboardEvent("keydown", ev)); });
      sync();
    });
  })();
  var DATA_URL = "/assets/data.json?v=20261214b";
  var dataPromise = null;
  function loadData(){
    if(!dataPromise){
      dataPromise = fetch(DATA_URL).then(function(r){
        if(!r.ok) throw new Error("data " + r.status);
        return r.json();
      }).catch(function(err){ dataPromise = null; throw err; });
    }
    return dataPromise;
  }
  function esc(s){
    return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;");
  }
  function tokens(q){
    return q.toLowerCase().split(/\s+/).filter(Boolean);
  }
  function matchEntry(e, toks){
    var hay = (e.name + " " + e.description + " " + e.category).toLowerCase();
    return toks.every(function(t){ return hay.indexOf(t) !== -1; });
  }
  function cardHTML(e, fav){
    var badges = '<span class="badge health' + (e.health_label === "Fair" ? " fair" : "") +
      '">Health ' + e.health_score + ' \u00b7 ' + esc(e.health_label) + "</span>" +
      '<span class="badge">No key</span><span class="badge">HTTPS</span>' +
      (e.cors ? '<span class="badge">CORS open</span>' : "") +
      (e.daily ? '<a class="badge daily" href="/checked-daily/">Checked daily</a>' : "");
    var icon = fav
      ? '<img class="fav" src="' + fav + '" alt="" loading="lazy" data-i="' + esc(initials(e.name)) + '">'
      : '<span class="tile">' + esc(initials(e.name)) + "</span>";
    var date = e.last_checked ? e.last_checked.slice(8,10) + " " +
      ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
      [parseInt(e.last_checked.slice(5,7),10)-1] + " " + e.last_checked.slice(0,4) : "";
    return '<article class="card" data-name="' + esc(e.name.toLowerCase()) + '">' +
      '<div class="top"><span>' + esc(e.category) + "</span><span>" + e.latency_ms + " ms</span></div>" +
      "<h3>" + icon + '<a href="/api/' + e._slug + '/">' + esc(e.name) + "</a></h3>" +
      '<p class="desc">' + esc(e.description) + "</p>" +
      '<div class="healthbar" aria-hidden="true"><span style="width:' + e.health_score + '%"></span></div>' +
      '<div class="badges">' + badges + "</div>" +
      '<div class="foot"><span>Checked ' + date + "</span>" +
      '<a tabindex="-1" aria-hidden="true" href="/api/' + e._slug + '/">Details \u2192</a></div></article>';
  }
  function initials(name){
    var w = name.match(/[A-Za-z0-9]+/g) || ["?"];
    return w.length === 1 ? w[0][0].toUpperCase()
      : (w[0][0] + w[1][0]).toUpperCase();
  }
  // ---- home search (lazy data load)
  var homeSearch = document.getElementById("q");
  if(homeSearch){
    var grid = document.getElementById("results-grid");
    var countEl = document.getElementById("results-count");
    var titleEl = document.getElementById("results-title");
    var emptyEl = document.getElementById("empty-state");
    var pagerEl = document.getElementById("pager");
    var statusEl = document.getElementById("search-status");
    var scrolledForSearch = false;
    function setStatus(msg){ if(statusEl) statusEl.textContent = msg; }
    var baseGrid = grid.innerHTML;
    var baseCount = countEl.textContent;
    var baseTitle = titleEl.textContent;
    function favFor(e){
      return e.favicon ? "/assets/favicons/" + e.favicon : null;
    }
    function applySort(list, sort){
      var l = list.slice();
      if(sort === "name"){ l.sort(function(a,b){ return a.name.toLowerCase().localeCompare(b.name.toLowerCase()); }); }
      else if(sort === "fastest"){ l.sort(function(a,b){ return a.latency_ms - b.latency_ms; }); }
      return l;
    }
    function render(list){
      if(!list.length){
        grid.innerHTML = ""; countEl.textContent = "0 APIs";
        emptyEl.style.display = ""; if(pagerEl) pagerEl.style.display = "none";
        return;
      }
      emptyEl.style.display = "none"; if(pagerEl) pagerEl.style.display = "none";
      countEl.textContent = list.length.toLocaleString("en-US") + " APIs" +
        (list.length > 48 ? " (showing first 48, refine your search)" : "");
      grid.innerHTML = list.slice(0, 48).map(function(e){ return cardHTML(e, favFor(e)); }).join("");
    }
    var deb = null;
    var filterSeq = 0;
    function onFilter(){
      var seq = ++filterSeq;
      var q = homeSearch.value.trim();
      var corsOnly = document.getElementById("cors-only") &&
        document.getElementById("cors-only").checked;
      var sort = document.getElementById("sort") ? document.getElementById("sort").value : "curated";
      var cat = document.getElementById("cat") ? document.getElementById("cat").value : "all";
      if(!q && !corsOnly && cat === "all" && sort === "curated"){
        grid.innerHTML = baseGrid; countEl.textContent = baseCount;
        titleEl.textContent = baseTitle;
        emptyEl.style.display = "none"; if(pagerEl) pagerEl.style.display = "";
        document.body.classList.remove("searching"); setStatus("");
        scrolledForSearch = false;
        return;
      }
      document.body.classList.toggle("searching", !!q);
      if(q) setStatus("Searching for “" + q + "”…");
      loadData().then(function(all){
        if(seq !== filterSeq) return;
        var toks = tokens(q);
        var list = all.filter(function(e){
          if(toks.length && !matchEntry(e, toks)) return false;
          if(corsOnly && !e.cors) return false;
          if(cat !== "all" && e.category !== cat) return false;
          return true;
        });
        titleEl.textContent = q ? "Search results" : "All APIs";
        render(applySort(list, sort));
        if(q){
          setStatus(list.length
            ? list.length.toLocaleString("en-US") + (list.length === 1 ? " API" : " APIs") +
              " found for “" + q + "”, right below."
            : "No APIs found for “" + q + "”. Try a shorter search.");
          if(!scrolledForSearch){
            scrolledForSearch = true;
            titleEl.scrollIntoView({behavior:"smooth", block:"start"});
          }
        } else { setStatus(""); scrolledForSearch = false; }
      }).catch(function(){
        if(seq === filterSeq)
          setStatus("Search data failed to load. Check your connection and type again.");
      });
    }
    homeSearch.addEventListener("input", function(){
      var q = homeSearch.value.trim();
      document.body.classList.toggle("searching", !!q);
      if(q) setStatus("Searching for “" + q + "”…");
      else { setStatus(""); scrolledForSearch = false; }
      clearTimeout(deb); deb = setTimeout(onFilter, 200);
    });
    document.querySelectorAll("[data-q]").forEach(function(btn){
      btn.addEventListener("click", function(){
        homeSearch.value = btn.getAttribute("data-q");
        homeSearch.dispatchEvent(new Event("input"));
        homeSearch.focus();
      });
    });
    ["cors-only","sort","cat"].forEach(function(id){
      var el = document.getElementById(id);
      if(el) el.addEventListener("change", onFilter);
    });
    var clearBtn = document.getElementById("clear-filters");
    if(clearBtn) clearBtn.addEventListener("click", function(){ location.href = "/"; });
    var ca = document.getElementById("cors-all"), cb = document.getElementById("cors-only-btn"), co = document.getElementById("cors-only");
    if(ca && cb && co){
      ca.addEventListener("click", function(){ co.checked = false; ca.classList.add("active"); cb.classList.remove("active"); onFilter(); });
      cb.addEventListener("click", function(){ co.checked = true; cb.classList.add("active"); ca.classList.remove("active"); onFilter(); });
    }
    var cs = document.getElementById("clear-search");
    if(cs) cs.addEventListener("click", function(){ location.href = "/"; });
  }
  // ---- in-page search (category / collection pages)
  var pageSearch = document.getElementById("q-page");
  if(pageSearch){
    pageSearch.addEventListener("input", function(){
      var toks = tokens(pageSearch.value);
      var cards = document.querySelectorAll("#results-grid .card");
      var shown = 0;
      cards.forEach(function(c){
        var hay = (c.getAttribute("data-name") || "") + " " + c.textContent.toLowerCase();
        var ok = toks.every(function(t){ return hay.indexOf(t) !== -1; });
        c.style.display = ok ? "" : "none";
        if(ok) shown++;
      });
      var c = document.getElementById("results-count");
      if(c) c.textContent = shown + " APIs";
    });
  }
  // ---- copy buttons
  document.querySelectorAll("[data-copy]").forEach(function(btn){
    btn.addEventListener("click", function(){
      var target = document.getElementById(btn.getAttribute("data-copy"));
      if(!target) return;
      var text = target.textContent;
      var origLabel = btn.textContent;
      function done(){ btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = origLabel; }, 1500); }
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(done, function(){ fallback(); });
      } else { fallback(); }
      function fallback(){
        var ta = document.createElement("textarea");
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch(_){}
        document.body.removeChild(ta); done();
      }
    });
  });
  // ---- Try it
  var tryBtn = document.getElementById("try-btn");
  if(tryBtn){
    tryBtn.addEventListener("click", function(){
      var url = tryBtn.getAttribute("data-url");
      var out = document.getElementById("try-out");
      var host = "";
      try { host = new URL(url).hostname; } catch(_){}
      tryBtn.disabled = true;
      tryBtn.textContent = "Trying\u2026";
      out.style.display = "";
      out.innerHTML = "<p>Sending request to " + esc(host) + "\u2026</p>";
      var ctrl = new AbortController();
      var timer = setTimeout(function(){ ctrl.abort(); }, 15000);
      var t0 = performance.now();
      var method = tryBtn.getAttribute("data-method") || "GET";
      var reqBody = tryBtn.getAttribute("data-body") || null;
      var reqOpts = {signal: ctrl.signal, method: method};
      if(reqBody){ reqOpts.headers = {"Content-Type": "application/json"}; reqOpts.body = reqBody; }
      fetch(url, reqOpts).then(function(resp){
        clearTimeout(timer);
        var ms = Math.round(performance.now() - t0);
        var ct = resp.headers.get("content-type") || "";
        return resp.text().then(function(text){
          var isJson = ct.indexOf("json") !== -1;
          var shown = text.slice(0, 30000);
          var pretty = shown;
          if(isJson){
            try { pretty = JSON.stringify(JSON.parse(shown), null, 2).slice(0, 30000); }
            catch(_){ pretty = shown; }
          }
          var trunc = text.length > 30000 ? " \u00b7 showing first 30,000 characters" : "";
          out.innerHTML = "<p><b>HTTP " + resp.status + " " + esc(resp.statusText) + "</b> \u00b7 " +
            ms + " ms \u00b7 " + (isJson ? "JSON" : "text") + trunc + "</p>" +
            "<pre class=\"out\">" + esc(pretty || "(empty response)") + "</pre>";
          tryBtn.disabled = false;
          tryBtn.textContent = "Try it again";
        });
      }).catch(function(err){
        clearTimeout(timer);
        var timedOut = err && err.name === "AbortError";
        out.innerHTML = "<p><b>Request failed</b></p><p>" +
          (timedOut
            ? "The API didn\u2019t answer within 15 seconds. It may be slow or down right now. Try again in a moment."
            : "The request didn\u2019t complete. The API may be blocking browser requests (CORS), be offline, or your connection dropped. CORS here was read from the docs page, so the endpoint itself can still refuse.") +
          "</p><p>The cURL snippet below runs the same request from a terminal, where CORS doesn\u2019t apply.</p>";
        tryBtn.disabled = false;
        tryBtn.textContent = "Try it again";
      });
    });
  }
  // ---- Hero stats count up once, when the hero first enters the viewport.
  // The final numbers are already in the HTML, so reduced-motion visitors
  // (and anyone without IntersectionObserver) just see them as they are.
  // Mirrors the artifact's countUpStats.
  var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function countUpStats(){
    var stats = document.querySelector(".hero .stats");
    if(!stats) return;
    var els = stats.querySelectorAll("b[data-count]");
    if(!els.length || reducedMotion || !("IntersectionObserver" in window) ||
        !window.requestAnimationFrame) return;
    els.forEach(function(el){ el.textContent = "0"; });
    var started = false;
    function run(){
      if(started) return;
      started = true;
      var duration = 1000, t0 = null;
      function frame(t){
        if(t0 === null) t0 = t;
        var p = Math.min((t - t0) / duration, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        els.forEach(function(el){
          var target = parseInt(el.getAttribute("data-count"), 10);
          el.textContent = Math.round(target * eased).toLocaleString("en-US");
        });
        if(p < 1) requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){ io.disconnect(); run(); }
      });
    }, {threshold: 0.2});
    io.observe(stats);
  }
  // ---- Hero Try it: one verified entry, runnable from the hero.
  // Same 15 second timeout and honest error states as the API page
  // (mirrors the artifact's wireTryIt with the hero's own button, result
  // box, reset label and error tail).
  var heroTryBtn = document.getElementById("hero-try-btn");
  if(heroTryBtn){
    heroTryBtn.addEventListener("click", function(){
      var url = heroTryBtn.getAttribute("data-url");
      var out = document.getElementById("hero-try-result");
      if(!url || !out || heroTryBtn.disabled) return;
      heroTryBtn.disabled = true;
      heroTryBtn.textContent = "Trying\u2026";
      out.hidden = false;
      out.setAttribute("aria-busy", "true");
      var host = url;
      try { host = new URL(url).host; } catch(_){}
      out.innerHTML = '<div class="try-status"><span class="try-spinner" aria-hidden="true"></span>' +
        "<span><b>Sending request</b> to " + esc(host) + "\u2026</span></div>";
      var started = Date.now(), timedOut = false, timer = null, controller = null;
      if(window.AbortController){
        controller = new AbortController();
        timer = setTimeout(function(){ timedOut = true; controller.abort(); }, 15000);
      }
      var opts = {};
      if(controller) opts.signal = controller.signal;
      function elapsed(){ return (Date.now() - started).toLocaleString("en-US") + " ms"; }
      function reset(){
        if(timer) clearTimeout(timer);
        if(!document.contains(heroTryBtn)) return;
        heroTryBtn.disabled = false;
        heroTryBtn.textContent = "Run it again";
        out.removeAttribute("aria-busy");
      }
      fetch(url, opts)
        .then(function(response){
          return response.text().then(function(text){
            return {response: response, text: text};
          });
        })
        .then(function(res){
          if(!document.contains(out)) return;
          var body = res.text, kind = "text";
          try { body = JSON.stringify(JSON.parse(res.text), null, 2); kind = "JSON"; }
          catch(_){ /* not JSON: show the raw text as it arrived */ }
          if(!body) body = "(empty response)";
          var truncated = body.length > 30000;
          if(truncated) body = body.slice(0, 30000);
          var ok = res.response.ok;
          out.innerHTML =
            '<div class="try-status"><span class="' + (ok ? "ok" : "bad") + '">HTTP ' +
            res.response.status + (res.response.statusText ? " " + esc(res.response.statusText) : "") + "</span>" +
            '<span class="mono">' + elapsed() + " \u00b7 " + kind +
            (truncated ? " \u00b7 showing first 30,000 characters" : "") + "</span></div>" +
            '<pre class="try-body">' + esc(body) + "</pre>";
        })
        .catch(function(){
          if(!document.contains(out)) return;
          var why = timedOut
            ? "<p><strong>The API didn\u2019t answer within 15 seconds.</strong> " +
              "It may be slow or down right now. Try again in a moment.</p>"
            : "<p><strong>The request didn\u2019t complete.</strong> The API may be blocking " +
              "browser requests (CORS), be offline, or your connection dropped. " +
              "CORS here was read from the docs page, so the endpoint itself can still refuse.</p>";
          out.innerHTML =
            '<div class="try-status"><span class="bad">Request failed</span>' +
            '<span class="mono">' + elapsed() + "</span></div>" +
            '<div class="try-error">' + why +
            "<p>Its page has fetch and cURL snippets for running the same request " +
            "from your own code or a terminal, where CORS doesn\u2019t apply.</p></div>";
        })
        .then(reset, reset);
    });
  }
  // ---- Submit form -> Cloudflare Worker (stored in KV, no mail app)
  var submitForm = document.getElementById("submit-form");
  if(submitForm){
    submitForm.addEventListener("submit", function(ev){
      ev.preventDefault();
      var g = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; };
      var btn = document.getElementById("f-submit");
      var note = document.getElementById("f-note");
      btn.disabled = true;
      btn.textContent = "Sending...";
      fetch("https://openvine-submit.saintbuilds.workers.dev/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: g("f-name"), docs: g("f-docs"), desc: g("f-desc"),
          category: g("f-cat"), auth: g("f-auth"), email: g("f-email"),
          website: g("f-website")
        })
      }).then(function(r){
        if(!r.ok) throw new Error("bad status");
        submitForm.reset();
        btn.textContent = "Sent, thanks!";
        note.textContent = "Got it. We check every submission by hand before it appears.";
      }).catch(function(){
        btn.disabled = false;
        btn.textContent = "Submit API";
        note.textContent = "That did not go through. Try again, or email hello.openvine@gmail.com.";
      });
    });
  }
  // ---- Report dead API -> mailto
  var reportBtn = document.getElementById("report-btn");
  if(reportBtn){
    reportBtn.addEventListener("click", function(){
      var d = reportBtn.dataset;
      var subject = "[OPENVINE] Dead API report: " + d.name;
      var body = "Hi,\n\nThis API listing on OPENVINE looks dead. It no longer answers.\n\n" +
        "API: " + d.name + "\nDocumentation URL: " + d.docs + "\nCategory: " + d.cat +
        "\nLast checked by OPENVINE: " + d.checked + " (" + d.iso + ")\n\nWhat I saw:";
      window.location.href = "mailto:hello.openvine@gmail.com?subject=" +
        encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }
  countUpStats();
})();
