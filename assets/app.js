
(function(){
  "use strict";
  var DATA_URL = "/assets/data.json";
  var dataPromise = null;
  function loadData(){
    if(!dataPromise){
      dataPromise = fetch(DATA_URL).then(function(r){ return r.json(); });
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
      (e.cors ? '<span class="badge">CORS open</span>' : "");
    var icon = fav
      ? '<img class="fav" src="' + fav + '" alt="" loading="lazy">'
      : '<span class="tile">' + esc(initials(e.name)) + "</span>";
    var date = e.last_checked ? e.last_checked.slice(8,10) + " " +
      ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
      [parseInt(e.last_checked.slice(5,7),10)-1] + " " + e.last_checked.slice(0,4) : "";
    return '<article class="card" data-name="' + esc(e.name.toLowerCase()) + '">' +
      '<div class="top"><span>' + esc(e.category) + "</span><span>" + e.latency_ms + " ms</span></div>" +
      "<h3>" + icon + '<a href="/api/' + e._slug + '/">' + esc(e.name) + "</a></h3>" +
      '<p class="desc">' + esc(e.description) + "</p>" +
      '<div class="badges">' + badges + "</div>" +
      '<div class="foot"><span>Checked ' + date + "</span>" +
      '<a href="/api/' + e._slug + '/">Details \u2192</a></div></article>';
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
    var favMap = window.PRISM_FAV || {};
    var baseOrder = null;
    function favFor(e){
      var dom = "";
      try { dom = new URL(e.docs_url).hostname.replace(/^www\./,""); } catch(_){}
      return favMap[dom] || null;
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
      countEl.textContent = list.length.toLocaleString("en-US") + " APIs";
      grid.innerHTML = list.slice(0, 48).map(function(e){ return cardHTML(e, favFor(e)); }).join("");
    }
    var deb = null;
    function onFilter(){
      var q = homeSearch.value.trim();
      var corsOnly = document.getElementById("cors-only") &&
        document.getElementById("cors-only").checked;
      var sort = document.getElementById("sort") ? document.getElementById("sort").value : "curated";
      var cat = document.getElementById("cat") ? document.getElementById("cat").value : "all";
      if(!q && !corsOnly && cat === "all"){
        location.reload();
        return;
      }
      loadData().then(function(all){
        var toks = tokens(q);
        var list = all.filter(function(e){
          if(toks.length && !matchEntry(e, toks)) return false;
          if(corsOnly && !e.cors) return false;
          if(cat !== "all" && e.category !== cat) return false;
          return true;
        });
        titleEl.textContent = q ? "Search results" : "All APIs";
        render(applySort(list, sort));
      });
    }
    homeSearch.addEventListener("input", function(){
      clearTimeout(deb); deb = setTimeout(onFilter, 200);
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
      function done(){ btn.textContent = "Copied"; setTimeout(function(){ btn.textContent = "Copy"; }, 1500); }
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
  // ---- Submit form -> mailto
  var submitForm = document.getElementById("submit-form");
  if(submitForm){
    submitForm.addEventListener("submit", function(ev){
      ev.preventDefault();
      var g = function(id){ var el = document.getElementById(id); return el ? el.value.trim() : ""; };
      var name = g("f-name"), docs = g("f-docs"), desc = g("f-desc"),
          cat = g("f-cat"), auth = g("f-auth");
      var subject = "[PRISM] API submission: " + name;
      var body = "Hi,\n\nI\u2019d like to suggest an API for PRISM.\n\n" +
        "Name: " + name + "\nDocumentation URL: " + docs + "\nDescription: " + desc +
        "\nCategory: " + cat + "\nAuthentication: " + auth + "\n\nThanks!";
      window.location.href = "mailto:smnalfrz@gmail.com?subject=" +
        encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }
  // ---- Report dead API -> mailto
  var reportBtn = document.getElementById("report-btn");
  if(reportBtn){
    reportBtn.addEventListener("click", function(){
      var d = reportBtn.dataset;
      var subject = "[PRISM] Dead API report: " + d.name;
      var body = "Hi,\n\nThis API listing on PRISM looks dead. It no longer answers.\n\n" +
        "API: " + d.name + "\nDocumentation URL: " + d.docs + "\nCategory: " + d.cat +
        "\nLast checked by PRISM: " + d.checked + " (" + d.iso + ")\n\nWhat I saw:";
      window.location.href = "mailto:smnalfrz@gmail.com?subject=" +
        encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    });
  }
})();
