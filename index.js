let faecher = [];
const technikFaecher = ["Chemie", "Physik", "Technik", "Mathe Additum"];

// --- Theme Management ---
function initTheme() {
  const savedTheme = localStorage.getItem("bosTheme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  updateThemeIcon(savedTheme);
}

function toggleTheme() {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("bosTheme", newTheme);
  updateThemeIcon(newTheme);
}

function updateThemeIcon(theme) {
  const iconElement = document.getElementById("themeIcon");
  if (theme === "dark") iconElement.setAttribute("data-lucide", "sun");
  else iconElement.setAttribute("data-lucide", "moon");
  lucide.createIcons();
}

// --- Local Storage ---
function speichern() {
  localStorage.setItem("bosRechnerFinal", JSON.stringify({
    faecher,
    technik: document.getElementById("technikToggle").checked,
    abi: {
      deutsch: document.getElementById("abiDeutsch").value,
      englisch: document.getElementById("abiEnglisch").value,
      mathe: document.getElementById("abiMathe").value,
      pflicht: document.getElementById("abiPflicht").value,
      pflichtName: document.getElementById("pflichtName").value
    }
  }));
}

function laden() {
  const daten = JSON.parse(localStorage.getItem("bosRechnerFinal"));
  if (!daten) return;

  faecher = daten.faecher || [];
  faecher.forEach(f => {
    if (f.dropH1 === undefined) f.dropH1 = false;
    if (f.dropH2 === undefined) f.dropH2 = false;
  });

  document.getElementById("abiDeutsch").value = daten.abi?.deutsch || "";
  document.getElementById("abiEnglisch").value = daten.abi?.englisch || "";
  document.getElementById("abiMathe").value = daten.abi?.mathe || "";
  document.getElementById("abiPflicht").value = daten.abi?.pflicht || "";
  document.getElementById("pflichtName").value = daten.abi?.pflichtName || "";

  if (daten.technik) document.getElementById("technikToggle").checked = true;

  renderFaecher();
}

function ladeStandard() {
  if (faecher.length > 0) return;
  fachErstellen("Mathematik"); fachErstellen("Deutsch"); fachErstellen("Englisch");
  fachErstellen("Ethik"); fachErstellen("Fachreferat", 1);
}

function fachErstellen(name, halbjahre = 2) {
  faecher.push({ id: Date.now() + Math.random(), name, halbjahre, h1: "", h2: "", dropH1: false, dropH2: false });
  speichern(); renderFaecher();
}

function fachHinzufuegen() {
  const name = prompt("Name des Fachs:");
  if (name && name.trim() !== "") fachErstellen(name.trim());
}

function fachLoeschen(id) {
  faecher = faecher.filter(f => f.id !== id);
  speichern(); renderFaecher();
}

function updateWert(id, feld, wert) {
  const fach = faecher.find(f => f.id === id);
  if (!fach) return;
  if (wert === "" || (wert >= 0 && wert <= 15)) {
    fach[feld] = wert; 
    speichern();
    evaluateDrops();
  }
}

// --- Manuelles Streichen mit Blockade für 2x selbes Fach ---
function toggleDrop(id, hType) {
  const fach = faecher.find(f => f.id === id);
  if (fach) {
    // Verhindere, dass beide Halbjahre gestrichen werden
    if (hType === 'h1' && !fach.dropH1 && fach.dropH2) {
      alert("Du kannst maximal ein Halbjahr pro Fach streichen!");
      return;
    }
    if (hType === 'h2' && !fach.dropH2 && fach.dropH1) {
      alert("Du kannst maximal ein Halbjahr pro Fach streichen!");
      return;
    }

    if (hType === 'h1') fach.dropH1 = !fach.dropH1;
    if (hType === 'h2') fach.dropH2 = !fach.dropH2;
    speichern();
    renderFaecher(); 
    berechnen();     
  }
}

// --- Live Streich-Logik (Max 1 pro Fach) ---
function evaluateDrops() {
  let gradePool = [];
  let allFilled = true; 
  let totalToDrop = 4;

  for (let fach of faecher) {
    if (fach.name !== "Fachreferat") {
      if (fach.h1 !== "") {
        gradePool.push({ id: fach.id, type: 'h1', name: fach.name, val: parseInt(fach.h1), manualDrop: !!fach.dropH1 });
      } else { allFilled = false; }
      
      if (fach.halbjahre === 2) {
        if (fach.h2 !== "") {
          gradePool.push({ id: fach.id, type: 'h2', name: fach.name, val: parseInt(fach.h2), manualDrop: !!fach.dropH2 });
        } else { allFilled = false; }
      }
    }
  }

  let manualDropped = gradePool.filter(g => g.manualDrop);
  let activeGrades = gradePool.filter(g => !g.manualDrop);

  // Nach Punkten absteigend sortieren (die schlechtesten stehen am Ende)
  activeGrades.sort((a,b) => b.val - a.val);

  let countedGrades = [...activeGrades];
  let autoDroppedGrades = [];

  // Automatisches Streichen (nur wenn alles voll ist)
  if (allFilled) {
    let autoDropCount = Math.max(0, totalToDrop - manualDropped.length);
    // Wir merken uns, aus welchen Fächern schon gestrichen wurde (manuell)
    let droppedSubjectIds = new Set(manualDropped.map(g => g.id));

    // Wir gehen die Liste von hinten (den schlechtesten Noten) durch
    for (let i = countedGrades.length - 1; i >= 0 && autoDroppedGrades.length < autoDropCount; i--) {
      let candidate = countedGrades[i];
      // Note NUR streichen, wenn aus diesem Fach noch nichts gestrichen wurde!
      if (!droppedSubjectIds.has(candidate.id)) {
        autoDroppedGrades.push(candidate);
        droppedSubjectIds.add(candidate.id); // Fach als "hat eine Streichung" markieren
      }
    }

    // Die am Ende gewerteten Noten sind alle, die nicht auto-dropped wurden
    countedGrades = countedGrades.filter(g => !autoDroppedGrades.includes(g));
  }

  document.querySelectorAll('.grade-group').forEach(el => {
    el.classList.remove('auto-dropped', 'manual-dropped');
  });

  autoDroppedGrades.forEach(g => {
    const el = document.getElementById(`group-${g.type}-${g.id}`);
    if (el) el.classList.add('auto-dropped');
  });

  manualDropped.forEach(g => {
    const el = document.getElementById(`group-${g.type}-${g.id}`);
    if (el) el.classList.add('manual-dropped');
  });

  return {
    summeHJ: countedGrades.reduce((a,b) => a + b.val, 0),
    countedGradesCount: countedGrades.length,
    allDropped: [...manualDropped, ...autoDroppedGrades],
    allFilled
  };
}

function renderFaecher() {
  const container = document.getElementById("faecherListe");
  container.innerHTML = "";
  
  faecher.forEach(fach => {
    const div = document.createElement("div");
    div.className = "fach";
    
    const buildGroup = (hType, val, isDropped) => {
      const isRef = fach.name === "Fachreferat";
      const btn = isRef ? '' : `
        <button tabindex="-1" class="btn-strike ${isDropped ? 'active' : ''}" onclick="toggleDrop(${fach.id}, '${hType}')" title="${isDropped ? 'Wieder einbringen' : 'Manuell streichen'}">
          <i data-lucide="${isDropped ? 'undo-2' : 'x'}"></i>
        </button>
      `;
      return `
        <div class="grade-group" id="group-${hType}-${fach.id}">
          <input type="number" min="0" max="15" placeholder="${hType.toUpperCase()}" 
                 value="${val}" oninput="updateWert(${fach.id}, '${hType}', this.value)">
          ${btn}
        </div>
      `;
    };

    let inputs = buildGroup('h1', fach.h1, fach.dropH1);
    if (fach.halbjahre === 2) {
      inputs += buildGroup('h2', fach.h2, fach.dropH2);
    }

    div.innerHTML = `
      <div class="fach-name">${fach.name}</div>
      <div class="fach-inputs">
        ${inputs}
        <button tabindex="-1" class="btn-delete" onclick="fachLoeschen(${fach.id})" title="Fach löschen"><i data-lucide="trash-2"></i></button>
      </div>`;
    container.appendChild(div);
  });
  
  lucide.createIcons();
  evaluateDrops();
}

function toggleTechnik() {
  const aktiv = document.getElementById("technikToggle").checked;
  if (aktiv) {
    technikFaecher.forEach(name => {
      if (!faecher.some(f => f.name === name)) fachErstellen(name);
    });
  } else {
    faecher = faecher.filter(f => !technikFaecher.includes(f.name));
  }
  speichern(); renderFaecher();
}

function feiereBestehen() {
  confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 }, colors: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'], gravity: 0.9, scalar: 1.1 });
  setTimeout(() => {
    confetti({ particleCount: 50, angle: 60, spread: 55, origin: { x: 0 }, colors: ['#3b82f6', '#10b981'] });
    confetti({ particleCount: 50, angle: 120, spread: 55, origin: { x: 1 }, colors: ['#f59e0b', '#ef4444'] });
  }, 200);
}

// --- Hauptberechnung ---
function berechnen() {
  const ergebnis = document.getElementById("ergebnis");
  let fachreferat = 0;
  
  for (let fach of faecher) {
    if (fach.name === "Fachreferat") {
      fachreferat = parseInt(fach.h1) || 0;
      if (fach.h1 !== "" && fachreferat === 0) {
        ergebnis.innerHTML = `<div class="card ergebnis-box"><div class="status-header red"><i data-lucide="x-circle"></i> Nicht bestanden</div><p style="color:var(--text-main);">Dein Fachreferat hat 0 Punkte.</p></div>`;
        lucide.createIcons();
        return;
      }
    }
  }

  const { summeHJ, countedGradesCount, allDropped, allFilled } = evaluateDrops();

  const abiInputs = [
    document.getElementById("abiDeutsch").value,
    document.getElementById("abiEnglisch").value,
    document.getElementById("abiMathe").value,
    document.getElementById("abiPflicht").value
  ];

  const abiEntered = abiInputs.filter(v => v !== "").map(v => parseInt(v));
  const abiMissingCount = 4 - abiEntered.length;
  const abiSumme = abiEntered.reduce((a,b) => a+b, 0) * 2; 
  
  const currentGesamt = summeHJ + fachreferat + abiSumme;
  let inadequateExams = abiEntered.reduce((count, note) => count + (note === 0 ? 2 : (note < 4 ? 1 : 0)), 0);
  
  let bestanden = true;
  let grund = "";

  if (inadequateExams > 2) {
    bestanden = false;
    grund = "Zu viele schlechte Prüfungsergebnisse (Max 2x unter 4 Pkt. erlaubt, 0 Pkt. zählt doppelt).";
  }

  let schnittHtml = "";
  if (bestanden && allFilled && abiMissingCount === 0) {
    let totalWeights = countedGradesCount + 1 + 8;
    let averagePoints = currentGesamt / totalWeights;
    
    let rawSchnitt = (17 - averagePoints) / 3;
    let finalSchnitt = Math.max(1.0, Math.floor(rawSchnitt * 10) / 10); 

    schnittHtml = `
      <div class="schnitt-display">
        Gesamtschnitt: <span>${finalSchnitt.toFixed(1)}</span>
      </div>
    `;
  }

  let htmlOutput = "";
  let droppedHtml = "";
  
  if (!allFilled) {
    droppedHtml = ``; 
  } else if (allDropped.length > 0) {
    droppedHtml = `
      <div class="hinweis-text" style="margin-top: 20px; border-top: 1px dashed var(--border-color); padding-top: 15px;">
        <strong style="color:var(--text-main); display:flex; align-items:center; gap:6px; margin-bottom:8px;">
          <i data-lucide="scissors" style="width:16px; height:16px;"></i> Folgende 4 Noten wurden gestrichen:
        </strong>
        ${allDropped.map(g => `${g.name} (${g.type.toUpperCase()}: ${g.val}P)`).join(', ')}
      </div>
    `;
  }

  // 1. ZWISCHENSTAND-MODUS
  if (abiMissingCount > 0) {
    let fehlend = 130 - currentGesamt;
    
    htmlOutput += `<div class="card ergebnis-box">`;
    htmlOutput += `<div class="status-header" style="color: var(--primary)"><i data-lucide="bar-chart-2"></i> Zwischenstand</div>`;
    htmlOutput += `<div class="details">
      <p>Halbjahre (bisher eingetragen): <strong>${summeHJ} P</strong></p>
      <p>Fachreferat: <strong>${fachreferat} P</strong></p>
      <p>Abitur (bisher eingetragen, doppelt): <strong>${abiSumme} P</strong></p>
    </div>`;
    htmlOutput += `<div class="bold-total">${currentGesamt} <span style="font-size: 1.2rem; opacity: 0.7;">Punkte bisher</span></div>`;
    
    if (!bestanden) {
      htmlOutput += `<hr style="margin: 15px 0; border: 0; border-top: 1px dashed var(--border-color);">
                     <p style="color: var(--danger); font-weight: 500;">Du kannst leider nicht mehr bestehen: ${grund}</p>`;
    } else if (!allFilled) {
      htmlOutput += `<hr style="margin: 15px 0; border: 0; border-top: 1px dashed var(--border-color);">
                     <p style="color: var(--text-muted); font-weight: 500;">Trage erst <strong>alle Halbjahresnoten</strong> ein, um genau zu berechnen, wie viele Punkte dir noch im Abitur fehlen und welche 4 Noten gestrichen werden.</p>`;
    } else if (fehlend <= 0) {
      htmlOutput += `<hr style="margin: 15px 0; border: 0; border-top: 1px dashed var(--border-color);">
                     <p style="color: var(--success); font-weight: 600;">Du hast die nötigen 130 Punkte bereits erreicht!</p>
                     <p>Du musst in den restlichen ${abiMissingCount} Prüfung(en) nur noch darauf achten, nicht unter 4 Punkte zu fallen.</p>`;
    } else {
      let rawPointsNeeded = Math.ceil(fehlend / 2);
      let avgNeeded = (rawPointsNeeded / abiMissingCount).toFixed(1);
      
      if (avgNeeded > 15) {
        htmlOutput += `<hr style="margin: 15px 0; border: 0; border-top: 1px dashed var(--border-color);">
                       <p style="color: var(--danger); font-weight: 500;">Leider nicht mehr zu schaffen. Du bräuchtest durchschnittlich ${avgNeeded} Punkte in den fehlenden Prüfungen.</p>`;
      } else {
        htmlOutput += `<hr style="margin: 15px 0; border: 0; border-top: 1px dashed var(--border-color);">
                       <p style="font-weight:600; color:var(--text-main);">Dir fehlen noch ${fehlend} Punkte bis 130.</p>
                       <p>Du brauchst noch <strong>${rawPointsNeeded} Rohpunkte</strong> in den verbleibenden ${abiMissingCount} Prüfung(en). Das ist ein <strong>Schnitt von ${avgNeeded} Punkten</strong> pro noch fehlender Prüfung.</p>`;
      }
    }
    
    htmlOutput += droppedHtml;
    htmlOutput += `</div>`;
    
    ergebnis.innerHTML = htmlOutput;
    lucide.createIcons();
    return;
  }

  // 2. ABSCHLUSS-MODUS
  if (currentGesamt < 130) {
    bestanden = false;
    grund = "Gesamtpunktzahl unter 130.";
  }

  htmlOutput += `
    <div class="card ergebnis-box">
      <div class="status-header ${bestanden ? 'green' : 'red'}">
        <i data-lucide="${bestanden ? 'check-circle' : 'x-circle'}"></i> 
        ${bestanden ? "Bestanden!" : "Nicht bestanden"}
      </div>
      ${grund ? `<p style="margin-bottom: 12px; font-weight: 500; color:var(--text-main);">Grund: ${grund}</p>` : ''}
      
      ${schnittHtml}
      
      <div class="details">
        <p>Halbjahre (eingebrachte): <strong>${summeHJ} P</strong></p>
        <p>Fachreferat: <strong>${fachreferat} P</strong></p>
        <p>Abitur (zählt doppelt): <strong>${abiSumme} P</strong></p>
      </div>
      <div class="bold-total">${currentGesamt} <span style="font-size: 1.2rem; opacity: 0.7;">Punkte</span></div>
      
      ${droppedHtml}
    </div>
  `;
  
  ergebnis.innerHTML = htmlOutput;
  lucide.createIcons();

  if (bestanden) feiereBestehen();
}

window.onload = function() {
  initTheme(); laden(); ladeStandard();
  document.getElementById("technikToggle").addEventListener("change", toggleTechnik);
  lucide.createIcons();
};