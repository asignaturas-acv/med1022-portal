(() => {
"use strict";
const C = window.PORTAL_CONFIG;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n => n == null ? "—" : Number(n).toFixed(1).replace(".", ",");
const LET = ["a","b","c","d","e"];
let D = null;

const normRut = r => String(r).replace(/[^0-9kK]/g, "").toUpperCase();
const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

async function derive(rut, pw) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(pw.trim().toLowerCase()), "PBKDF2", false, ["deriveBits"]);
  const bits = new Uint8Array(await crypto.subtle.deriveBits(
    {name: "PBKDF2", hash: "SHA-256", salt: enc.encode(C.salt + normRut(rut)), iterations: C.iter}, base, 512));
  const key = await crypto.subtle.importKey("raw", bits.slice(0, 32), "AES-GCM", false, ["decrypt"]);
  const id = Array.from(bits.slice(32, 48), b => b.toString(16).padStart(2, "0")).join("");
  return {key, id};
}
async function decrypt(key, buf) {
  const u = new Uint8Array(buf);
  return crypto.subtle.decrypt({name: "AES-GCM", iv: u.slice(0, 12)}, key, u.slice(12));
}

// ---------- ingreso ----------
$("rut").addEventListener("blur", e => {
  const r = normRut(e.target.value);
  if (r.length > 1) e.target.value = r.slice(0, -1).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "-" + r.slice(-1);
});
$("fLogin").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("loginMsg"), btn = $("btnLogin");
  msg.className = "msg"; msg.textContent = "Verificando…"; btn.disabled = true;
  try {
    if (!window.crypto || !crypto.subtle) throw new Error("Tu navegador no permite descifrar los datos. Usa una versión actual de Chrome, Safari, Firefox o Edge.");
    const {key, id} = await derive($("rut").value, $("pw").value);
    const res = await fetch("data/" + id + ".bin", {cache: "no-store"});
    if (!res.ok) throw new Error("RUT o contraseña incorrectos.");
    D = JSON.parse(new TextDecoder().decode(await decrypt(key, await res.arrayBuffer())));
    $("pw").value = "";
    show();
  } catch (err) {
    msg.className = "msg err"; msg.textContent = err.message && err.message.length < 200 ? err.message : "No fue posible ingresar.";
  } finally { btn.disabled = false; }
});
$("salir").addEventListener("click", () => location.reload());

document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => {
  document.querySelectorAll(".tabs button").forEach(x => x.setAttribute("aria-selected", x === b));
  document.querySelectorAll(".panel").forEach(p => p.hidden = p.id !== "p-" + b.dataset.tab);
}));

function show() {
  $("login").hidden = true; $("app").hidden = false; $("salir").hidden = false;
  $("nombre").textContent = D.nombre;
  $("meta").textContent = "RUT " + D.rut + " · Sección " + D.seccion;
  renderTalleres(); renderEv2(); renderPreguntas(); renderSorteo();
}

// ---------- talleres ----------
function renderTalleres() {
  let h = "<h2>Notas de talleres</h2><table><thead><tr><th>Taller</th><th>Tema</th><th style='text-align:right'>Nota</th></tr></thead><tbody>";
  for (const t of D.talleres) {
    h += "<tr><td><b>" + esc(t.id.replace("T", "Taller ")) + "</b></td><td>" + esc(t.nombre === "Taller " + t.id.slice(1) ? "" : t.nombre) +
      (t.estado ? "<br><span class='pill warn'>" + esc(t.estado) + "</span>" : "") + "</td><td class='n'>" + fmt(t.nota) + "</td></tr>";
  }
  h += "</tbody></table>";
  h += "<div class='big'><div class='stat navy'><span>Promedio de talleres</span><b>" + fmt(D.promedio) + "</b></div></div>";
  const conDet = D.talleres.filter(t => t.detalle);
  if (conDet.length) {
    h += "<h3 style='margin-top:22px'>Detalle de la evaluación</h3><p class='muted'>Puntaje por criterio, comentarios y pauta de cada taller evaluado con rúbrica. La evaluación es grupal: todos los integrantes del grupo reciben el mismo detalle.</p>";
    for (const t of conDet) h += detalleTaller(t);
  }
  h += "<p class='note'>Notas en escala de 1,0 a 7,0. El promedio es el promedio simple de los talleres con nota. Si un taller aparece sin entrega o sin intento y crees que es un error, escríbelo en la pestaña <b>Preguntas y comentarios</b>.</p>";
  $("p-talleres").innerHTML = h;
}


const pts = n => n == null ? "—" : String(Math.round(n * 100) / 100).replace(".", ",");
function detalleTaller(t) {
  const d = t.detalle, p = d.pauta;
  let h = "<details class='det'><summary><b>" + esc(t.id.replace("T", "Taller ")) + " · " + esc(t.nombre) + "</b><span>Nota " + fmt(t.nota) + "</span></summary><div class='det-in'>";
  if (d.contexto) h += "<p class='muted'>" + esc(d.contexto) + "</p>";
  if (d.criterios.length) {
    h += "<table><thead><tr><th>Criterio</th><th style='text-align:right'>Puntaje</th></tr></thead><tbody>";
    for (const c of d.criterios) h += "<tr><td>" + esc(c.nombre) + "</td><td class='n'>" + pts(c.puntaje) + " / " + pts(c.max) + "</td></tr>";
    h += "<tr><td><b>Total</b></td><td class='n'>" + pts(d.total) + " / " + pts(d.total_max) + "</td></tr></tbody></table>";
  }
  if (d.comentario) h += "<div class='coment'><b>Comentarios del docente</b><p>" + esc(d.comentario) + "</p></div>";
  h += "<details class='pauta'><summary>Ver la pauta de evaluación</summary><p class='muted'>" + esc(p.titulo) + "</p><table><thead><tr>" +
    p.th.map(x => "<th>" + esc(x) + "</th>").join("") + "</tr></thead><tbody>" +
    p.criterios.map(r => "<tr>" + r.map(x => "<td>" + esc(x) + "</td>").join("") + "</tr>").join("") + "</tbody></table>";
  for (const n of p.notas) h += "<p class='small'>" + esc(n) + "</p>";
  if (p.tabla) h += "<p class='small'><b>" + esc(p.tabla.titulo) + "</b></p><div class='scroll'><table class='small'><thead><tr>" + p.tabla.th.map(x => "<th>" + esc(x) + "</th>").join("") +
    "</tr></thead><tbody>" + p.tabla.filas.map(r => "<tr>" + r.map(x => "<td>" + esc(x) + "</td>").join("") + "</tr>").join("") + "</tbody></table></div>";
  h += "</details></div></details>";
  return h;
}

// ---------- segunda evaluación ----------
function renderEv2() {
  const p = $("p-ev2"), e = D.ev2;
  if (!e) {
    p.innerHTML = "<h2>Segunda evaluación</h2><p class='note'>Tu informe de la segunda evaluación aún no está disponible en el portal. Aparecerá aquí, junto con los enunciados de tu forma, cuando el docente lo publique.</p>";
    return;
  }
  const temas = {};
  for (const it of e.items) {
    const t = temas[it.tema] || (temas[it.tema] = {n: 0, ok: 0});
    t.n++; if (it.ans === it.key) t.ok++;
  }
  let h = "<h2>Segunda evaluación · Forma " + esc(e.forma) + "</h2>";
  h += "<div class='big'><div class='stat navy'><span>Nota</span><b>" + fmt(e.nota) + "</b></div>" +
    "<div class='stat'><span>Correctas</span><b>" + (e.correctas ?? "—") + " / " + e.items.length + "</b></div>" +
    "<div class='stat'><span>Incorrectas</span><b>" + (e.incorrectas ?? "—") + "</b></div>" +
    "<div class='stat'><span>Sin marca / doble marca</span><b>" + (e.sin_marca ?? 0) + " / " + (e.doble_marca ?? 0) + "</b></div></div>";
  h += "<p class='muted'>29 preguntas, 1 punto cada una. Nota 4,0 con el 60 % del puntaje.</p>";
  if (e.hoja) h += "<button class='btn' id='btnHoja'>Ver mi hoja de respuestas</button> <button class='btn ghost2' id='btnHojaDl' hidden>Descargar imagen</button> <span id='hojaMsg' class='muted'></span><div id='hojaBox' hidden><img id='hojaImg' class='hoja' alt='Hoja de respuestas escaneada'></div>";
  h += "<h3 style='margin-top:22px'>Resultado por tema</h3><table><thead><tr><th>Tema</th><th style='text-align:right'>Correctas</th><th style='text-align:right'>Logro</th></tr></thead><tbody>";
  for (const [t, v] of Object.entries(temas)) h += "<tr><td>" + esc(t) + "</td><td class='n'>" + v.ok + " / " + v.n + "</td><td class='n'>" + Math.round(100 * v.ok / v.n) + " %</td></tr>";
  h += "</tbody></table>";
  h += "<h3 style='margin-top:22px'>Revisión pregunta a pregunta</h3><p class='muted'>En verde, la alternativa correcta. En rojo, tu marca cuando no coincide con la clave.</p>";
  h += "<h3>Ítem I · Imagenología</h3>";
  let casoShown = false;
  for (const it of e.items) {
    if (!casoShown && it.tema.startsWith("Caso")) {
      casoShown = true;
      h += "<h3>Ítem II · " + esc(e.caso.titulo) + "</h3><div class='caso'>" + esc(e.caso.texto) + "</div>";
    }
    const st = it.ans === it.key ? "ok" : (it.ans === "" ? "blank" : (it.ans === "*" ? "blank" : "bad"));
    const lab = st === "ok" ? "<span class='pill ok'>Correcta</span>" : it.ans === "" ? "<span class='pill warn'>Sin marca</span>" :
      it.ans === "*" ? "<span class='pill warn'>Doble marca</span>" : "<span class='pill bad'>Incorrecta</span>";
    h += "<div class='q " + st + "'><div class='head'><span>Pregunta " + it.n + " · " + esc(it.tema) + "</span>" + lab + "</div><p class='stem'>" + esc(it.stem) + "</p><ol>";
    it.opts.forEach((o, i) => {
      const l = LET[i], isKey = l === it.key, mine = l === it.ans;
      h += "<li class='" + (isKey ? "key" : mine ? "wrong" : "") + "'><span class='l'>" + l + ")</span><span>" + esc(o) + "</span>" +
        (isKey && mine ? "<span class='tag'>Tu respuesta · correcta</span>" : isKey ? "<span class='tag'>Respuesta correcta</span>" : mine ? "<span class='tag'>Tu respuesta</span>" : "") + "</li>";
    });
    h += "</ol></div>";
  }
  h += "<p class='note'>Si tienes dudas sobre la corrección de alguna pregunta, anótala en la pestaña <b>Preguntas y comentarios</b> indicando el número de la pregunta.</p>";
  p.innerHTML = h;
  if (e.hoja) {
    let url = null;
    $("btnHoja").addEventListener("click", async () => {
      const m = $("hojaMsg"), box = $("hojaBox");
      if (url) { box.hidden = !box.hidden; $("btnHoja").textContent = box.hidden ? "Ver mi hoja de respuestas" : "Ocultar mi hoja de respuestas"; return; }
      m.textContent = "Cargando…";
      try {
        const key = await crypto.subtle.importKey("raw", b64d(e.hoja.key), "AES-GCM", false, ["decrypt"]);
        const r = await fetch(e.hoja.file); if (!r.ok) throw 0;
        url = URL.createObjectURL(new Blob([await decrypt(key, await r.arrayBuffer())], {type: "image/jpeg"}));
        $("hojaImg").src = url; box.hidden = false; $("btnHojaDl").hidden = false; m.textContent = "";
        $("btnHoja").textContent = "Ocultar mi hoja de respuestas";
      } catch { m.textContent = "No fue posible cargar la imagen."; }
    });
    $("btnHojaDl").addEventListener("click", () => {
      const a = document.createElement("a"); a.href = url; a.download = "Hoja_respuestas_Evaluacion2_MED1022.jpg";
      document.body.appendChild(a); a.click(); a.remove();
    });
  }
}

// ---------- preguntas ----------
function renderPreguntas() {
  const nq = D.ev2 ? D.ev2.items.length : 29;
  let opts = "<option value='General'>Comentario general</option><option value='Talleres'>Notas de talleres</option>";
  for (let i = 1; i <= nq; i++) opts += "<option value='Ev2 pregunta " + i + "'>Segunda evaluación · pregunta " + i + "</option>";
  opts += "<option value='Sorteo'>Sorteo de temas del examen</option>";
  $("p-preguntas").innerHTML = "<h2>Preguntas y comentarios</h2>" +
    "<p class='muted'>Deja aquí tus dudas sobre la revisión de la prueba o sobre tus notas. El docente las revisará después; no es un chat en línea.</p>" +
    "<form id='fQ'><label>Sobre qué es <select id='qTema'>" + opts + "</select></label>" +
    "<label>Tu pregunta o comentario <textarea id='qTxt' rows='6' maxlength='3000' required placeholder='Escribe con el mayor detalle posible. Si es sobre una pregunta de la prueba, explica por qué crees que tu respuesta es correcta.'></textarea></label>" +
    "<button class='btn' id='qBtn' type='submit'>" + (C.endpoint ? "Enviar" : "Enviar por correo") + "</button><p id='qMsg' class='msg' role='status'></p></form>";
  $("fQ").addEventListener("submit", async ev => {
    ev.preventDefault();
    const txt = $("qTxt").value.trim(), tema = $("qTema").value, m = $("qMsg");
    if (!txt) return;
    if (!C.endpoint) {
      const subj = "MED1022 · " + tema + " · " + D.nombre;
      const body = "Estudiante: " + D.nombre + "\nRUT: " + D.rut + "\nSección: " + D.seccion + "\nTema: " + tema + "\n\n" + txt;
      location.href = "mailto:" + C.correo + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(body);
      m.className = "msg ok"; m.textContent = "Se abrió tu programa de correo con el mensaje listo para enviar.";
      return;
    }
    $("qBtn").disabled = true; m.className = "msg"; m.textContent = "Enviando…";
    try {
      await fetch(C.endpoint, {method: "POST", mode: "no-cors", headers: {"Content-Type": "text/plain;charset=utf-8"},
        body: JSON.stringify({rut: D.rut, nombre: D.nombre, seccion: D.seccion, token: D.token, tema, mensaje: txt})});
      m.className = "msg ok"; m.textContent = "Recibido. Gracias; el docente revisará tu mensaje.";
      $("qTxt").value = "";
    } catch {
      m.className = "msg err"; m.textContent = "No se pudo enviar. Revisa tu conexión o escribe a " + C.correo + ".";
    } finally { $("qBtn").disabled = false; }
  });
}

// ---------- sorteo ----------
function renderSorteo() {
  const list = C.temas.map(t => "<li>" + esc(t) + "</li>").join("");
  $("p-sorteo").innerHTML = "<h2>Sorteo de temas del examen</h2>" +
    "<p>El examen considera <b>5 temas</b> sorteados entre los " + C.temas.length + " temas disciplinares trabajados en el semestre, según el calendario de clases (Cardiovascular cuenta como un solo tema). " +
    "Lo rinden quienes tengan promedio inferior a 5,5; el sorteo está disponible para todos.</p>" +
    "<p class='muted'>No se sortean los conocimientos transversales de base: " + C.transversales.map(esc).join("; ") + ".</p>" +
    "<p class='note'>El sorteo es único por estudiante y queda registrado para el docente: si vuelves a presionar el botón, obtendrás los mismos temas.</p>" +
    "<button class='btn amber' id='btnSorteo'>Sortear mis 5 temas</button><ol class='resultado' id='res'></ol>" +
    "<h3 style='margin-top:18px'>Temas que entran al sorteo</h3><ul class='temas-grid' id='grid'>" + list + "</ul>";
  $("btnSorteo").addEventListener("click", () => {
    const btn = $("btnSorteo"), lis = [...$("grid").children], res = $("res");
    btn.disabled = true; res.innerHTML = "";
    const finalIdx = D.sorteo.map(t => C.temas.indexOf(t));
    let k = 0;
    const spin = setInterval(() => {
      lis.forEach(li => li.classList.remove("hit"));
      for (let i = 0; i < 5; i++) lis[Math.floor(Math.random() * lis.length)].classList.add("hit");
      if (++k > 18) {
        clearInterval(spin);
        lis.forEach((li, i) => li.classList.toggle("hit", finalIdx.includes(i)));
        res.innerHTML = D.sorteo.map(t => "<li>" + esc(t) + "</li>").join("");
        btn.disabled = false; btn.textContent = "Ver de nuevo";
      }
    }, 110);
  });
}
})();
