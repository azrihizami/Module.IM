/* The class page of MTM-02 Induction (/induction-motor-trainer/induction/): join a class with its code, see which lectures
   are passed, get the certificate. Reads window.MK_CLASS (web/build_free_account.py). The class code in a shared link
   (?class=CODE) is kept in this browser while the student signs in. */
(function () {
  "use strict";
  var MK = window.MK, D = window.MK_CLASS, $ = function (s) { return document.querySelector(s); }, KEY = "mk-class-code";
  var cards = ["#cl-out", "#cl-consent", "#cl-join", "#cl-in"];
  function show(id) { cards.forEach(function (c) { $(c).hidden = c !== id; }); }
  function store(v) { try { if (v === undefined) return localStorage.getItem(KEY) || ""; if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) { return ""; } }
  function el(tag, attrs, text) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; }
  function msg(node, text) { node.textContent = text; node.hidden = !text; }
  var code = (new URLSearchParams(location.search).get("class") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  if (code) store(code); else code = store();
  var acc = D.account + "?next=" + encodeURIComponent(location.pathname);
  $("#cl-signup").href = acc + "#signup"; $("#cl-signin").href = acc + "#signin"; $("#cl-finish").href = acc;

  function joinForm(cls) {
    var f = $("#f-join"); f.code.value = code; f.no.value = cls ? cls.student_no : "";
    $(".cl-me").textContent = (MK.state.user && MK.state.user.email) || ""; show("#cl-join");
  }
  $("#f-join").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, b = f.querySelector("button"); b.disabled = true; msg($("#join-msg"), "");
    MK.joinClass(D.course, f.code.value, f.no.value).then(function (c) { store(""); return inside(c); })
      .catch(function (er) { msg($("#join-msg"), er.message); }).then(function () { b.disabled = false; });
  });

  function inside(cls) {
    $("#cl-name").textContent = cls.name; $("#cl-who").textContent = "Student number " + cls.student_no + ". Your quiz results are recorded for your lecturer.";
    $("#cl-change").onclick = function () { joinForm(cls); };
    show("#cl-in");
    return MK.course(D.course).then(progress);
  }
  function progress(d) {
    var passed = 0, now = false;
    (d.lectures || []).forEach(function (l) {
      var li = document.querySelector('[data-lec="' + l.id + '"]'); if (!li) return;
      if (l.passed) passed++;
      var chip = li.querySelector(".chip"), fail = !l.passed && l.answered === l.questions;
      chip.textContent = l.passed ? "Passed" : fail ? "Retake" : l.answered ? "In progress" : "To do"; chip.className = "chip" + (l.passed ? " ok" : "");
      if (l.answered) li.querySelector(".lec-line").textContent = l.right + " of " + l.questions + " right" + (fail ? ": " + l.pass_min + " needed" : "");
      li.querySelector("a").textContent = l.passed ? "Watch again" : l.answered ? "Continue" : "Watch";
      li.classList.toggle("now", !l.passed && !now); if (!l.passed) now = true;
    });
    $("#cl-count").textContent = passed + " of " + D.total + " passed";
    var c = $("#cl-cert-body"); c.innerHTML = ""; $("#cl-cert").hidden = false;
    if (d.certificate) {
      c.appendChild(el("p", {}, "Issued on " + new Date(d.certificate.issued_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + "."));
      c.appendChild(el("a", { class: "btn copper", href: D.certificate + "?c=" + d.certificate.code }, "View your certificate"));
    } else if (passed >= D.total) {
      return MK.learner().then(function (me) {
        c.appendChild(el("p", {}, "You passed all " + D.total + " lectures. The certificate will carry this name:"));
        c.appendChild(el("b", {}, me.name)); c.appendChild(el("a", { href: D.account }, "Change the name"));
        var b = el("button", { type: "button", class: "btn copper" }, "Get your certificate"), err = el("p", { class: "enq-msg err", role: "status", hidden: "" });
        b.addEventListener("click", function () {
          b.disabled = true;
          MK.claim(D.course).then(function (r) { location.href = D.certificate + "?c=" + r.code; }).catch(function (er) { b.disabled = false; msg(err, er.message); });
        });
        c.appendChild(b); c.appendChild(err);
      });
    } else c.appendChild(el("p", {}, "Pass the quiz of all " + D.total + " lectures to get it. " + (D.total - passed) + " to go."));
  }
  function route() {
    msg($("#cl-err"), "");
    if (!MK || !MK.configured) { show("#cl-out"); return; }
    MK.ready.then(function (st) {
      if (!st.user) { $("#cl-cert").hidden = true; show("#cl-out"); return; }
      return MK.learner().then(function (me) {
        if (!me || !me.consent_at) { show("#cl-consent"); return; }
        return MK.myClass(D.course).then(function (c) { return c ? inside(c) : joinForm(null); });
      });
    }).catch(function (er) { msg($("#cl-err"), er.message); });
  }
  route();
})();
