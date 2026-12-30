/* Course feedback in taps: stars, did it help, what helped most, and an optional sentence.
   MKFeedback.mount(node, {course, saved, send}): with an account every tap is saved at once (MK.saveFeedback), so one tap on a
   star is already an answer. With `send` (no account, /feedback/) the answers go in one message when the button is pressed. */
(function () {
  "use strict";
  var WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"], n = 0;
  var HELPED = [["a lot", "A lot"], ["a little", "A little"], ["not really", "Not really"]];
  var LIKED = ["The 3D animations", "Questions during the video", "Short videos", "Learning at my own pace", "The explanations", "The certificate"];
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) { if (attrs[k] == null) continue; e.setAttribute(k, attrs[k]); }
    if (text !== undefined) e.textContent = text; return e;
  }
  function mount(node, o) {
    var id = "cf" + (++n), d = Object.assign({ stars: 0, helped: "", liked: [], comment: "", permission: "no" }, o.saved || {}), timer = null, queue = Promise.resolve();
    node.innerHTML = "";
    var form = el("form", { class: "cf", novalidate: "" }), st = el("p", { class: "cf-st", role: "status", "aria-live": "polite" });
    function field(title) { var f = el("fieldset"); f.appendChild(el("legend", {}, title)); return f; }
    function say(t, bad) { st.textContent = t; st.className = "cf-st" + (bad ? " err" : ""); }

    var s = field("How do you rate the course?"), row = el("div", { class: "cf-stars" }), word = el("span", { class: "cf-word" }, WORDS[d.stars]);
    var labels = [1, 2, 3, 4, 5].map(function (v) {
      var l = el("label"), i = el("input", { type: "radio", name: id + "s", value: v, "aria-label": v + (v === 1 ? " star, " : " stars, ") + WORDS[v] });
      i.checked = d.stars === v; l.appendChild(i); l.appendChild(el("span", { "aria-hidden": "true" }, "★"));
      i.addEventListener("change", function () { d.stars = v; paint(); changed(); }); row.appendChild(l); return l;
    });
    row.appendChild(word); s.appendChild(row); form.appendChild(s);
    var more = el("div", { class: "cf-more" });

    function chips(f, type, list, on, pick) {
      var box = el("div", { class: "cf-chips" });
      list.forEach(function (x) {
        var l = el("label"), i = el("input", { type: type, name: id + f.name, value: x[0] }); i.checked = on(x[0]);
        l.appendChild(i); l.appendChild(el("span", {}, x[1])); i.addEventListener("change", function () { pick(x[0], i.checked); changed(); }); box.appendChild(l);
      });
      f.appendChild(box); more.appendChild(f);
    }
    var h = field("Do you understand the topic better now?"); h.name = "h";
    chips(h, "radio", HELPED, function (v) { return d.helped === v; }, function (v) { d.helped = v; });
    var w = field("What helped you most? Tap any that fit."); w.name = "w";
    chips(w, "checkbox", LIKED.map(function (x) { return [x, x]; }), function (v) { return d.liked.indexOf(v) >= 0; },
      function (v, on) { d.liked = d.liked.filter(function (x) { return x !== v; }); if (on) d.liked.push(v); });

    var c = el("label", { class: "cf-text" }, "Want to add a sentence? (optional, English or Bahasa Melayu)"), t = el("textarea", { rows: "2", maxlength: "400" }); t.value = d.comment; c.appendChild(t); more.appendChild(c);
    var p = field("May we quote your sentence to lecturers and online?"); p.name = "p";
    chips(p, "radio", [["name", "Yes, with my name"], ["anonymous", "Yes, without my name"], ["no", "No"]], function (v) { return d.permission === v; }, function (v) { d.permission = v; });
    t.addEventListener("input", function () { d.comment = t.value; p.hidden = !t.value.trim(); changed(900); });
    var nameIn = null;
    if (o.send) { var nl = el("label", { class: "cf-text" }, "Your name (optional)"); nameIn = el("input", { type: "text", maxlength: "120", autocomplete: "name" }); nl.appendChild(nameIn); more.appendChild(nl); }
    var b = el("button", { type: "submit", class: "btn solid" }, o.send ? "Send" : "Done"); more.appendChild(b);
    form.appendChild(more); form.appendChild(st);
    form.appendChild(el("p", { class: "cf-note" }, "Voluntary, and it has nothing to do with your marks or your certificate. " + (o.send ? "" : "The Motoreka team at UMPSA sees your answers with your name. ") + "We may publish the average rating, never your name with it."));

    function paint() {
      labels.forEach(function (l, i) { l.className = i < d.stars ? "on" : ""; }); word.textContent = WORDS[d.stars]; more.hidden = !d.stars; p.hidden = !d.comment.trim();
    }
    function save() {      // one save at a time, in order: the last tap wins
      clearTimeout(timer); timer = null; var copy = JSON.parse(JSON.stringify(d));
      queue = queue.catch(function () {}).then(function () { return MK.saveFeedback(o.course, copy); });
      return queue.then(function () { say("Saved. Thank you!"); return true; }, function (e) { say(MK.err(e) + " Tap again to retry.", true); return false; });
    }
    function changed(wait) { if (o.send) return; say("Saving…"); clearTimeout(timer); timer = setTimeout(save, wait || 250); }
    function done() { node.innerHTML = ""; var m = el("div", { class: "cf-done", tabindex: "-1", role: "status" }); m.appendChild(el("b", {}, "Thank you for your feedback!")); m.appendChild(el("p", {}, "It helps us improve the lectures for the next students.")); node.appendChild(m); m.focus(); }
    form.addEventListener("submit", function (e) {
      e.preventDefault(); b.disabled = true;
      if (!o.send) { save().then(function (ok) { b.disabled = false; if (ok) done(); }); return; }
      say("Sending…"); o.send(d, nameIn.value.trim()).then(done, function () { b.disabled = false; say("It did not send. Your answers are still here: try again in a minute.", true); });
    });
    window.addEventListener("pagehide", function () { if (timer) save(); });
    paint(); node.appendChild(form); node.hidden = false;
  }
  window.MKFeedback = { mount: mount };
})();
