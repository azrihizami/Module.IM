/* The lecturer's class record (/induction-motor-trainer/induction/class/). The server returns a class only to the lecturer
   who owns it (class_report in free-account/supabase/schema.sql); this page only draws it and writes the CSV. */
(function () {
  "use strict";
  var MK = window.MK, D = window.MK_CLASS, $ = function (s) { return document.querySelector(s); };
  var classes = [], report = null;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function msg(t) { $("#lr-msg").textContent = t || ""; $("#lr-msg").hidden = !t; }
  function date(x) { return x ? new Date(x).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; }
  function current() { var id = $("#lr-class").value; return classes.filter(function (c) { return c.id === id; })[0]; }
  function link(c) { return new URL(D.home, location.href).href + "?class=" + c.code; }
  $("#lr-signin").href = D.account + "?next=" + encodeURIComponent(location.pathname) + "#signin";

  function fill(pick) {
    var s = $("#lr-class"); s.innerHTML = "";
    classes.forEach(function (c) { var o = el("option", "", c.name + " (" + c.students + ")"); o.value = c.id; s.appendChild(o); });
    if (pick) s.value = pick;
    $("#lr-pick").hidden = !classes.length; load();
  }
  function load() {
    var c = current(); $("#lr-share").hidden = $("#lr-rec").hidden = !c; report = null; if (!c) return Promise.resolve();
    $("#lr-code").textContent = c.code; $("#lr-link").textContent = link(c);
    $("#lr-csv").disabled = true; $("#lr-sum").textContent = "Loading…"; $(".cl-table thead").innerHTML = ""; $(".cl-table tbody").innerHTML = "";
    return MK.classReport(c.id).then(function (r) { if (current() !== c) return; msg(""); report = r; draw(); }).catch(function (e) { $("#lr-sum").textContent = ""; msg(e.message); });
  }
  function draw() {
    var S = report.students, h = el("tr"), body = $(".cl-table tbody");
    h.appendChild(el("th", "", "Student"));
    D.lectures.forEach(function (l) { var th = el("th", "", l.label.replace(" Part ", " P")); th.title = l.title; h.appendChild(th); });
    ["Passed", "Score", "First try", "Certificate"].forEach(function (x) { h.appendChild(el("th", "", x)); });
    $(".cl-table thead").appendChild(h);
    S.forEach(function (s) {
      var tr = el("tr"), a = el("td", "", s.name); a.appendChild(el("small", "", s.student_no + " · " + s.email)); tr.appendChild(a);
      D.lectures.forEach(function (l) {
        var x = s.lectures.filter(function (y) { return y.id === l.id; })[0], td;
        td = !x || (!x.answered && !x.watched) ? el("td", "none", "–") : !x.answered ? el("td", "none", "watched") : el("td", x.passed ? "ok" : "", x.right + "/" + x.questions);
        if (x && x.answered && x.answered < x.questions) td.appendChild(el("small", "", "not finished"));
        tr.appendChild(td);
      });
      tr.appendChild(el("td", "", s.passed + " of " + D.lectures.length)); tr.appendChild(el("td", "", s.right + "/" + s.questions)); tr.appendChild(el("td", "", s.first + "/" + s.questions));
      var ct = el("td"); if (s.certificate) { var k = el("a", "", date(s.certified_at)); k.href = D.certificate + "?c=" + s.certificate; ct.appendChild(k); } else { ct.className = "none"; ct.textContent = "–"; }
      tr.appendChild(ct); body.appendChild(tr);
    });
    if (!S.length) { var t = el("tr"), d = el("td", "none", "No students yet. Share the link above."); d.colSpan = D.lectures.length + 5; t.appendChild(d); body.appendChild(t); }
    var o = $("#lr-class").selectedOptions[0]; current().students = S.length; if (o) o.textContent = report.class.name + " (" + S.length + ")";
    var done = S.filter(function (s) { return s.certificate; }).length;
    $("#lr-sum").textContent = S.length + (S.length === 1 ? " student" : " students") + " · " + done + (done === 1 ? " certificate" : " certificates");
    $("#lr-csv").disabled = !S.length;
  }
  function cell(v) {      // names come from students: a leading = + - @ would run as a formula in Excel
    v = v == null ? "" : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v;
    return '"' + v.replace(/"/g, '""') + '"';
  }
  $("#lr-csv").addEventListener("click", function () {
    var head = ["Student number", "Name", "Email"];
    D.lectures.forEach(function (l) { head.push(l.label + " right", l.label + " first try", l.label + " passed"); });
    head.push("Lectures passed", "Right (of 21)".replace("21", D.lectures.length * 3), "First try (of 21)".replace("21", D.lectures.length * 3), "Certificate code", "Certificate date", "Last answer");
    var rows = report.students.map(function (s) {
      var r = [s.student_no, s.name, s.email];
      D.lectures.forEach(function (l) { var x = s.lectures.filter(function (y) { return y.id === l.id; })[0] || {}; r.push(x.answered ? x.right : "", x.answered ? x.first : "", x.passed ? "yes" : "no"); });
      return r.concat([s.passed, s.right, s.first, s.certificate, date(s.certified_at), date(s.last_at)]);
    });
    var csv = "\ufeff" + [head].concat(rows).map(function (r) { return r.map(cell).join(","); }).join("\r\n");
    var a = el("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = "MTM-02 " + report.class.name.replace(/[^\w .\-]+/g, " ") + ".csv"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  });
  $("#lr-class").addEventListener("change", load); $("#lr-refresh").addEventListener("click", load);
  $("#lr-copy").addEventListener("click", function (e) {
    var b = e.target; navigator.clipboard.writeText(link(current())).then(function () { b.textContent = "Copied"; }, function () { b.textContent = "Select the link above and copy it"; });
    setTimeout(function () { b.textContent = "Copy the student link"; }, 2500);
  });
  $("#f-class").addEventListener("submit", function (e) {
    e.preventDefault(); var f = e.target, b = f.querySelector("button"); b.disabled = true; msg("");
    MK.createClass(D.course, f.name.value).then(function (c) { f.reset(); classes.unshift(c); fill(c.id); }).catch(function (er) { msg(er.message); }).then(function () { b.disabled = false; });
  });

  function out(why) { $("#lr-why").textContent = why; $("#lr-out").hidden = false; }
  if (!MK || !MK.configured) { out("Accounts are not connected yet."); return; }
  MK.ready.then(function (st) {
    if (!st.user) { out("This page is for the lecturer of a class. Sign in to see your classes."); return; }
    return MK.isLecturer().then(function (yes) {
      if (!yes) { out("You are signed in as " + st.user.email + ", which is not a lecturer account. Sign out on the account page, then sign in with your lecturer email."); $("#lr-signin").textContent = "Go to the account page"; return; }
      return MK.myClasses(D.course).then(function (r) { classes = r || []; $("#lr-in").hidden = false; fill(); });
    });
  }).catch(function (e) { out(e.message); });
})();
