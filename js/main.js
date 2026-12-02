/* Vaz & Associates — site behaviour (vanilla JS, no dependencies) */
(function () {
  "use strict";
  var root = document.documentElement;

  /* When pages are opened straight from disk (file://), folder links need an explicit index.html. */
  if (location.protocol === "file:") {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var h = a.getAttribute("href");
      if (/^(https?:|mailto:|tel:|#)/.test(h)) return;
      var parts = h.split("#");
      if (parts[0] === "" || parts[0] === "./" ) parts[0] = "./";
      if (/\/$/.test(parts[0])) {
        parts[0] += "index.html";
        a.setAttribute("href", parts.join("#"));
      }
    });
  }

  /* Theme toggle: explicit choice is remembered; otherwise follows the OS setting. */
  var toggle = document.querySelector(".theme-toggle");
  function currentTheme() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function syncToggle() {
    if (!toggle) return;
    var dark = currentTheme() === "dark";
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("va-theme", next); } catch (e) { /* storage unavailable */ }
      syncToggle();
    });
    syncToggle();
  }

  /* Mobile navigation */
  var navBtn = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (navBtn && nav) {
    navBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      navBtn.setAttribute("aria-expanded", String(open));
      navBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        nav.classList.remove("is-open");
        navBtn.setAttribute("aria-expanded", "false");
        navBtn.focus();
      }
    });
  }

  /* Services drop-down */
  var subs = document.querySelectorAll(".has-sub");
  subs.forEach(function (li) {
    var btn = li.querySelector(".sub-toggle");
    if (!btn) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = li.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", String(open));
    });
  });
  function closeSubs() {
    subs.forEach(function (li) {
      li.classList.remove("is-open");
      var b = li.querySelector(".sub-toggle");
      if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  document.addEventListener("click", function (e) {
    if (!e.target.closest || !e.target.closest(".has-sub")) closeSubs();
  });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSubs(); });

  /* Reveal on scroll (disabled automatically by CSS under prefers-reduced-motion) */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* 3D pointer tilt on cards (desktop mouse only; off under reduced motion) */
  var fine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (fine && !still) {
    document.querySelectorAll(".card, .firm-card, .stat, .portrait-photo img").forEach(function (el) {
      var max = el.classList.contains("firm-card") ? 6 : el.classList.contains("stat") ? 5 : 7;
      el.classList.add("tilt");
      var frame = 0;
      el.addEventListener("pointermove", function (e) {
        if (frame) return;
        frame = requestAnimationFrame(function () {
          frame = 0;
          var r = el.getBoundingClientRect();
          var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
          el.classList.add("is-tilting");
          el.style.setProperty("--ry", ((px - 0.5) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--rx", ((0.5 - py) * 2 * max).toFixed(2) + "deg");
          el.style.setProperty("--gx", (px * 100).toFixed(1) + "%");
          el.style.setProperty("--gy", (py * 100).toFixed(1) + "%");
        });
      });
      el.addEventListener("pointerleave", function () {
        el.classList.remove("is-tilting");
        el.style.setProperty("--rx", "0deg");
        el.style.setProperty("--ry", "0deg");
      });
    });
  }

  /* Footer year */
  var y = document.getElementById("year");
  if (y) y.textContent = String(new Date().getFullYear());

  /* Contact form.
     If data-endpoint is set to a form service URL (e.g. Formspree), the form is POSTed there.
     Otherwise it opens the visitor's email app with the message pre-filled. */
  var form = document.getElementById("contact-form");
  if (form) {
    var status = form.querySelector(".form-status");
    function say(msg, state) {
      status.textContent = msg;
      status.setAttribute("data-state", state || "ok");
    }
    var via = "email";
    form.querySelectorAll("button[data-via]").forEach(function (b) {
      b.addEventListener("click", function () { via = b.getAttribute("data-via"); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.querySelector(".hp input").value) return; // spam trap
      if (!form.checkValidity()) {
        form.reportValidity();
        say("Please complete the required fields.", "error");
        return;
      }
      var data = new FormData(form);
      var endpoint = (form.getAttribute("data-endpoint") || "").trim();
      var to = (form.getAttribute("data-email") || "").trim();

      if (endpoint && endpoint.indexOf("[") !== 0) {
        say("Sending…");
        fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (r) {
            if (!r.ok) throw new Error("Request failed");
            form.reset();
            say("Thank you. Your message has been sent.");
          })
          .catch(function () {
            say("The message could not be sent. Please call or email instead.", "error");
          });
        return;
      }

      if (via === "whatsapp") {
        var wmsg = "Hello Ryan,\n\nName: " + data.get("name") + "\nEmail: " + data.get("email") +
          "\nPhone: " + (data.get("phone") || "-") + "\nTopic: " + (data.get("topic") || "General") +
          "\n\n" + data.get("message");
        window.location.href = "https://wa.me/916366446161?text=" + encodeURIComponent(wmsg);
        say("WhatsApp should open with your message ready to send.");
        return;
      }
      var subject = "Enquiry: " + (data.get("topic") || "General");
      var body =
        "Name: " + data.get("name") + "\n" +
        "Email: " + data.get("email") + "\n" +
        "Phone: " + (data.get("phone") || "-") + "\n" +
        "Topic: " + (data.get("topic") || "-") + "\n\n" +
        data.get("message");
      window.location.href = "mailto:" + encodeURIComponent(to).replace("%40", "@") +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      say("Your email app should open with the message ready to send. If nothing opens, please ");
      var wl = document.createElement("a");
      wl.href = "https://wa.me/916366446161?text=" + encodeURIComponent("Hello Ryan, I tried your contact form. " + (data.get("message") || ""));
      wl.target = "_blank"; wl.rel = "noopener"; wl.textContent = "message us on WhatsApp";
      var el = document.createElement("a");
      el.href = "mailto:" + to; el.textContent = to;
      status.appendChild(wl);
      status.appendChild(document.createTextNode(", write to "));
      status.appendChild(el);
      status.appendChild(document.createTextNode(", or call +91 63664 46161."));
    });
  }
})();

/* ga-events: count enquiry actions in Google Analytics */
(function(){
  function send(name,params){ if(typeof window.gtag==="function"){ window.gtag("event",name,params||{}); } }
  document.addEventListener("click",function(e){
    var a=e.target.closest&&e.target.closest("a"); if(!a) return;
    var h=a.getAttribute("href")||"";
    if(h.indexOf("tel:")===0) send("click_phone",{link_url:h,page:location.pathname});
    else if(h.indexOf("mailto:")===0) send("click_email",{link_url:h.split("?")[0],page:location.pathname});
    else if(/wa\.me|whatsapp/i.test(h)) send("click_whatsapp",{page:location.pathname});
    else if(/quote/i.test(a.textContent||"")) send("click_get_quote",{page:location.pathname});
  },true);
  document.addEventListener("submit",function(e){
    var f=e.target; if(f.id!=="contact-form"&&f.id!=="wd-form") return; send("generate_lead",{form_id:f.id,page:location.pathname});
  },true);
})();

/* Floating WhatsApp button on every page (pages can provide their own .wa-fab) */
(function(){
  if (document.querySelector(".wa-fab")) return;
  var h1 = document.querySelector("h1");
  var topic = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : document.title;
  var msg = "Hello Ryan, I have a query" + (topic ? " (from your page: " + topic + ")" : "") + ".";
  var a = document.createElement("a");
  a.className = "wa-fab";
  a.href = "https://wa.me/916366446161?text=" + encodeURIComponent(msg);
  a.target = "_blank"; a.rel = "noopener";
  a.setAttribute("aria-label", "Chat on WhatsApp");
  a.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/></svg><span>WhatsApp</span>';
  document.body.appendChild(a);
})();

/* Call button on phones (shown by CSS below 760px) */
(function(){
  if (document.querySelector(".call-fab")) return;
  var a = document.createElement("a");
  a.className = "call-fab";
  a.href = "tel:+916366446161";
  a.setAttribute("aria-label", "Call +91 63664 46161");
  a.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg><span>Call</span>';
  document.body.appendChild(a);
})();

/* Piju (site assistant) button. The assistant itself (js/chatbot.js) loads only when first opened. */
(function(){
  var script = document.querySelector('script[src$="js/main.js"]');
  if (!script) return;
  var base = script.src.replace(/js\/main\.js$/, "");
  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "cb-fab";
  btn.setAttribute("aria-label", "Ask a question: Piju, the site assistant");
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 12a8 8 0 0 1-8 8H4l2.2-3A8 8 0 1 1 21 12z"/></svg><span>Ask a question</span>';
  document.body.appendChild(btn);
  var bot = null, loading = false;
  function track(name, params){ if (typeof window.gtag === "function") window.gtag("event", name, params || {}); }
  function start(){
    bot = window.VazChatbot.create({ base: base, track: track, launcher: btn });
    bot.show(true);
    track("chatbot_open", { page: location.pathname });
  }
  btn.addEventListener("click", function(){
    if (bot) { bot.show(true); return; }
    if (loading) return;
    loading = true;
    var s = document.createElement("script");
    s.src = base + "js/chatbot.js";
    s.onload = start;
    s.onerror = function(){ loading = false; window.location.href = base + "contact/"; };
    document.head.appendChild(s);
  });
})();

/* WhatsApp topic picker: any WhatsApp link opens a short list of topics first;
   the chosen topic is filled into the WhatsApp message. Not used on web-design pages. */
(function(){
  if (/^\/web-design\//.test(location.pathname)) return;
  var NUMBER = "916366446161";
  var ms = document.querySelector('script[src$="js/main.js"]');
  var BASE = ms ? ms.src.replace(/js\/main\.js$/, "") : "/";
  var TOPICS = [
    "Income tax",
    "GST",
    "Audit and assurance",
    "Accounting and bookkeeping",
    "NRI taxation",
    "Housing society accounts",
    "Banking and bank finance",
    "Fractional CFO and MIS",
    "IT, automation and AI",
    "Other"
  ];
  var h1 = document.querySelector("h1");
  var page = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : document.title;

  var css = document.createElement("style");
  css.textContent =
    ".wa-pick-back{position:fixed;inset:0;background:rgba(13,34,64,.55);z-index:1000;display:flex;align-items:flex-end;justify-content:center;padding:16px}" +
    "@media(min-width:600px){.wa-pick-back{align-items:center}}" +
    ".wa-pick{background:var(--surface,#fff);color:var(--text,#253746);border:1px solid var(--line,#dce4ea);border-radius:14px;max-width:420px;width:100%;max-height:90vh;overflow:auto;padding:20px;box-shadow:0 12px 40px rgba(0,0,0,.25)}" +
    ".wa-pick h2{font-size:20px;margin:0 0 4px;color:var(--ink,#101c2c)}" +
    ".wa-pick p{margin:0 0 10px;font-size:15px;color:var(--muted,#4f6170)}" +
    ".wa-pick ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}" +
    ".wa-pick li button{width:100%;text-align:left;font:inherit;font-size:16px;padding:8px 14px;border-radius:10px;border:1px solid var(--line,#dce4ea);background:transparent;color:var(--ink,#101c2c);cursor:pointer}" +
    ".wa-pick li button:hover,.wa-pick li button:focus-visible{border-color:#1f9e57;background:rgba(31,158,87,.08);outline:none}" +
    ".wa-pick .wa-pick-note{margin:0 0 10px;font-size:13px;color:var(--muted,#4f6170)}" +
    ".wa-pick .wa-pick-note a{color:inherit}" +
    ".wa-pick .wa-pick-x{margin-top:14px;font:inherit;font-size:15px;background:none;border:0;color:var(--muted,#4f6170);cursor:pointer;text-decoration:underline}";
  document.head.appendChild(css);

  var back = null, lastFocus = null, intro = "";
  function close(){ if (back) { back.remove(); back = null; } if (lastFocus) lastFocus.focus(); }
  function send(topic){
    var msg = intro || ("Hello Ryan, I have a query" + (page ? " (from your page: " + page + ")" : "") + ".");
    msg += topic === "Other" ? "\nTopic: Other - " : "\nTopic: " + topic;
    if (typeof window.gtag === "function") window.gtag("event", "whatsapp_topic", { topic: topic, page: location.pathname });
    close();
    window.open("https://wa.me/" + NUMBER + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  }
  function open(){
    lastFocus = document.activeElement;
    back = document.createElement("div");
    back.className = "wa-pick-back";
    var box = document.createElement("div");
    box.className = "wa-pick";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "wa-pick-title");
    box.innerHTML = '<h2 id="wa-pick-title">What would you like to discuss?</h2><p>Choose a topic. WhatsApp will open with it filled in.</p>';
    var priv = document.createElement("p");
    priv.className = "wa-pick-note";
    priv.appendChild(document.createTextNode("Ryan reads every message. An AI tool helps prepare draft replies, and Ryan approves each reply before it is sent. Please do not send PAN, Aadhaar or bank details. "));
    var pl = document.createElement("a");
    pl.href = BASE + "privacy/#whatsapp-ai"; pl.textContent = "Privacy notice";
    priv.appendChild(pl);
    box.appendChild(priv);
    var ul = document.createElement("ul");
    TOPICS.forEach(function(t){
      var li = document.createElement("li");
      var b = document.createElement("button");
      b.type = "button"; b.textContent = t;
      b.addEventListener("click", function(){ send(t); });
      li.appendChild(b); ul.appendChild(li);
    });
    box.appendChild(ul);
    var x = document.createElement("button");
    x.type = "button"; x.className = "wa-pick-x"; x.textContent = "Cancel";
    x.addEventListener("click", close);
    box.appendChild(x);
    back.appendChild(box);
    back.addEventListener("click", function(e){ if (e.target === back) close(); });
    back.addEventListener("keydown", function(e){ if (e.key === "Escape") close(); });
    document.body.appendChild(back);
    ul.querySelector("button").focus();
  }
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!a || a.hasAttribute("data-wa-direct")) return;
    e.preventDefault();
    var m = (a.getAttribute("href") || "").match(/[?&]text=([^&]*)/);
    try { intro = m ? decodeURIComponent(m[1].replace(/\+/g, " ")).trim() : ""; } catch (err) { intro = ""; }
    open();
  });
})();
