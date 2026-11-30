const STORAGE_KEY = 'utc_users_db';

function vacio(v) {
  if (v === undefined || v === null) return '';
  var s = String(v).trim();
  if (s === 'undefined' || s === 'null') return '';
  return String(v);
}

function defaultProfile(nombre, correo) {
  return {
    nombre: vacio(nombre),
    correo: vacio(correo),
    telefono: '',
    curp: '',
    preparatoria: '',
    carrera: '',
    periodo: '',
    universidad: '',
    periodoUniversidad: '',
    extracurricular: [],
    experiencia: [],
    proyectos: [],
    habilidades: [],
    intereses: ''
  };
}

function normalizeUser(raw, fallbackKey) {
  var key = vacio(fallbackKey);
  var base = defaultProfile(key, key);
  if (!raw || typeof raw !== 'object') {
    return {
      name: key,
      email: key,
      password: '',
      profile: base
    };
  }

  var src = raw.profile && typeof raw.profile === 'object' ? raw.profile : raw;
  var nombre = vacio(src.nombre || raw.name || key);
  var correo = vacio(src.correo || raw.email || key);

  return {
    name: nombre,
    email: correo,
    password: vacio(raw.password),
    profile: {
      nombre: nombre,
      correo: correo,
      telefono: vacio(src.telefono),
      curp: vacio(src.curp),
      preparatoria: vacio(src.preparatoria),
      carrera: vacio(src.carrera),
      periodo: vacio(src.periodo),
      universidad: vacio(src.universidad),
      periodoUniversidad: vacio(src.periodoUniversidad),
      extracurricular: Array.isArray(src.extracurricular)
        ? src.extracurricular.map(vacio).filter(Boolean)
        : (vacio(src.extracurricular) ? [vacio(src.extracurricular)] : []),
      experiencia: Array.isArray(src.experiencia)
        ? src.experiencia.map(vacio).filter(Boolean)
        : (vacio(src.experiencia) ? [vacio(src.experiencia)] : []),
      proyectos: Array.isArray(src.proyectos)
        ? src.proyectos.map(vacio).filter(Boolean)
        : (vacio(src.proyectos) ? [vacio(src.proyectos)] : []),
      habilidades: Array.isArray(src.habilidades)
        ? src.habilidades.map(vacio).filter(Boolean)
        : (vacio(src.habilidades) ? [vacio(src.habilidades)] : []),
      intereses: vacio(src.intereses)
    }
  };
}

var usersDB = {};
var currentUserKey = null;
var isGuest = false;

function loadDB() {
  try {
    var data = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!data || typeof data !== 'object') {
      usersDB = {};
      return;
    }
    var cleaned = {};
    Object.keys(data).forEach(function (k) {
      cleaned[k] = normalizeUser(data[k], k);
    });
    usersDB = cleaned;
    saveDB();
  } catch (e) {
    usersDB = {};
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {}
  }
}

function saveDB() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usersDB));
  } catch (e) {}
}

function getProfile() {
  if (isGuest) {
    if (!usersDB['__guest__']) {
      usersDB['__guest__'] = normalizeUser({
        name: 'Invitado',
        email: '',
        password: '',
        profile: defaultProfile('Invitado', '')
      }, 'invitado');
    }
    usersDB['__guest__'] = normalizeUser(usersDB['__guest__'], 'invitado');
    return usersDB['__guest__'].profile;
  }

  if (!currentUserKey) return defaultProfile('', '');

  if (!usersDB[currentUserKey]) {
    usersDB[currentUserKey] = normalizeUser({
      name: currentUserKey,
      email: currentUserKey,
      password: '',
      profile: defaultProfile(currentUserKey, currentUserKey)
    }, currentUserKey);
  }

  usersDB[currentUserKey] = normalizeUser(usersDB[currentUserKey], currentUserKey);
  return usersDB[currentUserKey].profile;
}

function showScreen(id) {
  var screens = document.querySelectorAll('.screen');
  for (var i = 0; i < screens.length; i++) {
    screens[i].classList.remove('active');
  }
  var el = document.getElementById(id);
  if (el) el.classList.add('active');
}

function openRegister() {
  var n = document.getElementById('reg-name');
  var e = document.getElementById('reg-email');
  var p = document.getElementById('reg-pass');
  if (n) n.value = '';
  if (e) e.value = '';
  if (p) p.value = '';
  var m = document.getElementById('modal-register');
  if (m) m.classList.add('active');
}

function openUMLModal() {
  var m = document.getElementById('modal-uml');
  if (m) m.classList.add('active');
}

function closeModal(id) {
  var m = document.getElementById(id);
  if (m) m.classList.remove('active');
}

function updateModeLabel() {
  var lbl = document.getElementById('user-mode-label');
  if (!lbl) return;
  if (isGuest) {
    lbl.textContent = 'Modo: Invitado';
  } else if (currentUserKey) {
    var p = getProfile();
    lbl.textContent = 'Usuario: ' + vacio(p.nombre || currentUserKey);
  } else {
    lbl.textContent = 'Modo: Inicio de Sesión';
  }
}

function login() {
  var uEl = document.getElementById('login-user');
  var pEl = document.getElementById('login-pass');
  var rawU = uEl ? vacio(uEl.value).trim() : '';
  var rawP = pEl ? vacio(pEl.value) : '';

  if (!rawU) {
    alert('Ingresa un usuario o correo.');
    return;
  }

  var key = rawU.toLowerCase();
  if (usersDB[key]) {
    var savedP = vacio(usersDB[key].password);
    if (savedP && rawP && savedP !== rawP) {
      alert('Contraseña incorrecta.');
      return;
    }
    if (!savedP && rawP) {
      usersDB[key].password = rawP;
      saveDB();
    }
  } else {
    usersDB[key] = normalizeUser({
      name: rawU,
      email: rawU.indexOf('@') !== -1 ? rawU : '',
      password: rawP,
      profile: defaultProfile(rawU, rawU.indexOf('@') !== -1 ? rawU : '')
    }, rawU);
    saveDB();
  }

  isGuest = false;
  currentUserKey = key;
  updateModeLabel();
  showScreen('screen-dashboard');
  goToModule('2');
}

function submitRegister() {
  var nEl = document.getElementById('reg-name');
  var eEl = document.getElementById('reg-email');
  var pEl = document.getElementById('reg-pass');
  var name = nEl ? vacio(nEl.value).trim() : '';
  var email = eEl ? vacio(eEl.value).trim() : '';
  var pass = pEl ? vacio(pEl.value) : '';

  if (!name || !email) {
    alert('Completa nombre y correo.');
    return;
  }

  var key = email.toLowerCase();
  usersDB[key] = normalizeUser({
    name: name,
    email: email,
    password: pass,
    profile: defaultProfile(name, email)
  }, email);

  saveDB();
  closeModal('modal-register');

  var lu = document.getElementById('login-user');
  var lp = document.getElementById('login-pass');
  if (lu) lu.value = email;
  if (lp) lp.value = pass;

  alert('Cuenta registrada.');
}

function guestLogin() {
  isGuest = true;
  currentUserKey = null;
  usersDB['__guest__'] = normalizeUser({
    name: 'Invitado',
    email: '',
    password: '',
    profile: defaultProfile('Invitado', '')
  }, 'invitado');
  saveDB();
  updateModeLabel();
  showScreen('screen-dashboard');
  goToModule('2');
}

function logout() {
  currentUserKey = null;
  isGuest = false;
  updateModeLabel();
  showScreen('screen-login');
}

function goToModule(val) {
  var sel = document.getElementById('module-select');
  if (sel) sel.value = String(val);
  renderModule(String(val));
}

function escAttr(str) {
  var q = String.fromCharCode(34);
  return vacio(str).split(q).join('&quot;');
}

function saveAndContinue(currentMod, nextMod) {
  var p = getProfile();
  var num = String(currentMod || '2');

  if (num === '2') {
    var n = document.getElementById('p-nombre');
    var c = document.getElementById('p-correo');
    var t = document.getElementById('p-telefono');
    var curp = document.getElementById('p-curp');

    p.nombre = n ? vacio(n.value).trim() : '';
    p.correo = c ? vacio(c.value).trim() : '';
    p.telefono = t ? vacio(t.value).trim() : '';
    p.curp = curp ? vacio(curp.value).trim() : '';

    if (!isGuest && currentUserKey && usersDB[currentUserKey] && p.nombre) {
      usersDB[currentUserKey].name = p.nombre;
    }
  } else if (num === '3') {
    var prepa = document.getElementById('fa-prepa');
    var car = document.getElementById('fa-carrera');
    var per = document.getElementById('fa-periodo');
    var uni = document.getElementById('fa-uni');
    var perUni = document.getElementById('fa-periodo-uni');

    p.preparatoria = prepa ? vacio(prepa.value).trim() : '';
    p.carrera = car ? vacio(car.value).trim() : '';
    p.periodo = per ? vacio(per.value).trim() : '';
    p.universidad = uni ? vacio(uni.value).trim() : '';
    p.periodoUniversidad = perUni ? vacio(perUni.value).trim() : '';
  } else if (num === '4') {
    var extInp = document.getElementById('ext-inp');
    var extVal = extInp ? vacio(extInp.value).trim() : '';
    if (extVal) {
      if (!Array.isArray(p.extracurricular)) p.extracurricular = [];
      p.extracurricular.push(extVal);
    }
  } else if (num === '5') {
    var expInp = document.getElementById('exp-inp');
    var expVal = expInp ? vacio(expInp.value).trim() : '';
    if (expVal) {
      if (!Array.isArray(p.experiencia)) p.experiencia = [];
      p.experiencia.push(expVal);
    }
  } else if (num === '6') {
    var proyInp = document.getElementById('proy-inp');
    var proyVal = proyInp ? vacio(proyInp.value).trim() : '';
    if (proyVal) {
      if (!Array.isArray(p.proyectos)) p.proyectos = [];
      p.proyectos.push(proyVal);
    }
  } else if (num === '7') {
    var habInp = document.getElementById('hab-inp');
    var habVal = habInp ? vacio(habInp.value).trim() : '';
    if (habVal) {
      if (!Array.isArray(p.habilidades)) p.habilidades = [];
      p.habilidades.push(habVal);
    }
  } else if (num === '8') {
    var intEl = document.getElementById('int-texto');
    p.intereses = intEl ? vacio(intEl.value).trim() : '';
  }

  saveDB();
  updateModeLabel();
  if (nextMod) {
    goToModule(nextMod);
  } else {
    renderModule(num);
  }
}

function addItem(key, inputId, mod) {
  var inp = document.getElementById(inputId);
  var val = inp ? vacio(inp.value).trim() : '';
  if (!val) return;
  var p = getProfile();
  if (!Array.isArray(p[key])) p[key] = [];
  p[key].push(val);
  saveDB();
  renderModule(mod);
}

function removeItem(key, idx, mod) {
  var p = getProfile();
  if (!Array.isArray(p[key])) return;
  p[key].splice(idx, 1);
  saveDB();
  renderModule(mod);
}

function renderList(arr, key, mod) {
  var list = Array.isArray(arr) ? arr : [];
  if (!list.length) return '';
  return '<ul class="item-list">' + list.map(function (item, i) {
    return '<li><span>' + vacio(item) + '</span><button type="button" class="btn-del" onclick="removeItem(\'' + key + '\',' + i + ',\'' + mod + '\')">&times;</button></li>';
  }).join('') + '</ul>';
}

function renderModule(modNum) {
  var card = document.getElementById('module-card');
  if (!card) return;
  var num = String(modNum || '2');
  var p = getProfile();

  if (num === '2') {
    card.innerHTML =
      '<h3>Perfil</h3>' +
      '<div class="form-group-modal"><label>Nombre:</label><input type="text" id="p-nombre" value="' + escAttr(p.nombre) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>Teléfono:</label><input type="text" id="p-telefono" value="' + escAttr(p.telefono) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>CURP:</label><input type="text" id="p-curp" value="' + escAttr(p.curp) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>Correo Elec:</label><input type="text" id="p-correo" value="' + escAttr(p.correo) + '" placeholder=""></div>' +
      '<button type="button" class="btn btn-primary" onclick="saveAndContinue(\'2\',\'3\')">Guardar y Continuar</button>';
    return;
  }

  if (num === '3') {
    card.innerHTML =
      '<h3>Formación Académica</h3>' +
      '<div class="form-group-modal"><label>Preparatoria:</label><input type="text" id="fa-prepa" value="' + escAttr(p.preparatoria) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>Carrera:</label><input type="text" id="fa-carrera" value="' + escAttr(p.carrera) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>Periodo:</label><input type="text" id="fa-periodo" value="' + escAttr(p.periodo) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>Universidad:</label><input type="text" id="fa-uni" value="' + escAttr(p.universidad) + '" placeholder=""></div>' +
      '<div class="form-group-modal"><label>Periodo Universidad:</label><input type="text" id="fa-periodo-uni" value="' + escAttr(p.periodoUniversidad) + '" placeholder=""></div>' +
      '<button type="button" class="btn btn-primary" onclick="saveAndContinue(\'3\',\'4\')">Guardar y Continuar</button>';
    return;
  }

  if (num === '4') {
    card.innerHTML =
      '<h3>Formación Extracurricular</h3>' +
      '<div class="form-group-modal"><label>Agregar:</label><input type="text" id="ext-inp" value="" placeholder=""></div>' +
      '<button type="button" class="btn btn-primary" onclick="addItem(\'extracurricular\',\'ext-inp\',\'4\')">Agregar</button>' +
      renderList(p.extracurricular, 'extracurricular', '4') +
      '<button type="button" class="btn btn-primary" style="margin-top:8px;" onclick="saveAndContinue(\'4\',\'5\')">Guardar y Continuar</button>';
    return;
  }

  if (num === '5') {
    card.innerHTML =
      '<h3>Experiencia Laboral</h3>' +
      '<div class="form-group-modal"><label>Agregar:</label><input type="text" id="exp-inp" value="" placeholder=""></div>' +
      '<button type="button" class="btn btn-primary" onclick="addItem(\'experiencia\',\'exp-inp\',\'5\')">Agregar</button>' +
      renderList(p.experiencia, 'experiencia', '5') +
      '<button type="button" class="btn btn-primary" style="margin-top:8px;" onclick="saveAndContinue(\'5\',\'6\')">Guardar y Continuar</button>';
    return;
  }

  if (num === '6') {
    card.innerHTML =
      '<h3>Proyectos / Prácticas</h3>' +
      '<div class="form-group-modal"><label>Agregar:</label><input type="text" id="proy-inp" value="" placeholder=""></div>' +
      '<button type="button" class="btn btn-primary" onclick="addItem(\'proyectos\',\'proy-inp\',\'6\')">Agregar</button>' +
      renderList(p.proyectos, 'proyectos', '6') +
      '<button type="button" class="btn btn-primary" style="margin-top:8px;" onclick="saveAndContinue(\'6\',\'7\')">Guardar y Continuar</button>';
    return;
  }

  if (num === '7') {
    card.innerHTML =
      '<h3>Habilidades</h3>' +
      '<div class="form-group-modal"><label>Agregar:</label><input type="text" id="hab-inp" value="" placeholder=""></div>' +
      '<button type="button" class="btn btn-primary" onclick="addItem(\'habilidades\',\'hab-inp\',\'7\')">Agregar</button>' +
      renderList(p.habilidades, 'habilidades', '7') +
      '<button type="button" class="btn btn-primary" style="margin-top:8px;" onclick="saveAndContinue(\'7\',\'8\')">Guardar y Continuar</button>';
    return;
  }

  card.innerHTML =
    '<h3>Intereses e Imprimir CV</h3>' +
    '<div class="form-group-modal"><label>Intereses:</label><textarea id="int-texto" rows="3" placeholder="">' + vacio(p.intereses) + '</textarea></div>' +
    '<button type="button" class="btn btn-primary" onclick="downloadPDF()">Descargar PDF</button>' +
    '<button type="button" class="btn btn-secondary" style="margin-top:8px;" onclick="printCV()">Imprimir CV</button>' +
    '<div class="cv-preview" style="margin-top:12px;padding:10px;border:1px solid #cbd5e1;border-radius:8px;">' +
    '<h4>' + vacio(p.nombre) + '</h4>' +
    '<p><strong>Teléfono:</strong> ' + vacio(p.telefono) + '</p>' +
    '<p><strong>CURP:</strong> ' + vacio(p.curp) + '</p>' +
    '<p><strong>Correo Elec:</strong> ' + vacio(p.correo) + '</p>' +
    '<p><strong>Preparatoria:</strong> ' + vacio(p.preparatoria) + '</p>' +
    '<p><strong>Carrera:</strong> ' + vacio(p.carrera) + '</p>' +
    '<p><strong>Periodo:</strong> ' + vacio(p.periodo) + '</p>' +
    '<p><strong>Universidad:</strong> ' + vacio(p.universidad) + '</p>' +
    '<p><strong>Periodo Universidad:</strong> ' + vacio(p.periodoUniversidad) + '</p>' +
    '<p><strong>Formación Extracurricular:</strong> ' + p.extracurricular.map(vacio).join(', ') + '</p>' +
    '<p><strong>Experiencia Laboral:</strong> ' + p.experiencia.map(vacio).join(', ') + '</p>' +
    '<p><strong>Proyectos / Prácticas:</strong> ' + p.proyectos.map(vacio).join(', ') + '</p>' +
    '<p><strong>Habilidades:</strong> ' + p.habilidades.map(vacio).join(', ') + '</p>' +
    '<p><strong>Intereses:</strong> ' + vacio(p.intereses) + '</p>' +
    '<button type="button" class="btn btn-primary" style="margin-top:10px;" onclick="printCV()">Imprimir</button>' +
    '</div>';
}

function buildCVDocument(p, includePrintBtn) {
  var btnHtml = includePrintBtn
    ? '<button type="button" class="btn-print" onclick="window.print()">Imprimir</button>'
    : '';
  return (
    '<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><title>CV - ' + vacio(p.nombre) + '</title>' +
    '<style>body{font-family:Arial,sans-serif;padding:24px;color:#111827;}h1{margin-bottom:6px;}h2{border-bottom:1px solid #cbd5e1;padding-bottom:4px;margin-top:16px;font-size:15px;}p{margin:4px 0;white-space:pre-line;}.btn-print{margin-top:20px;padding:10px 18px;background:#0b63ce;color:#fff;border:none;border-radius:6px;font-size:14px;cursor:pointer;}@media print{.btn-print{display:none;}}</style></head><body>' +
    '<h1>' + vacio(p.nombre) + '</h1>' +
    '<p><strong>Teléfono:</strong> ' + vacio(p.telefono) + '</p>' +
    '<p><strong>CURP:</strong> ' + vacio(p.curp) + '</p>' +
    '<p><strong>Correo Elec:</strong> ' + vacio(p.correo) + '</p>' +
    '<h2>Formación Académica</h2>' +
    '<p><strong>Preparatoria:</strong> ' + vacio(p.preparatoria) + '</p>' +
    '<p><strong>Carrera:</strong> ' + vacio(p.carrera) + '</p>' +
    '<p><strong>Periodo:</strong> ' + vacio(p.periodo) + '</p>' +
    '<p><strong>Universidad:</strong> ' + vacio(p.universidad) + '</p>' +
    '<p><strong>Periodo Universidad:</strong> ' + vacio(p.periodoUniversidad) + '</p>' +
    '<h2>Formación Extracurricular</h2><p>' + p.extracurricular.map(vacio).join('\n') + '</p>' +
    '<h2>Experiencia Laboral</h2><p>' + p.experiencia.map(vacio).join('\n') + '</p>' +
    '<h2>Proyectos / Prácticas</h2><p>' + p.proyectos.map(vacio).join('\n') + '</p>' +
    '<h2>Habilidades</h2><p>' + p.habilidades.map(vacio).join('\n') + '</p>' +
    '<h2>Intereses</h2><p>' + vacio(p.intereses) + '</p>' +
    btnHtml +
    '</body></html>'
  );
}

function openCVWindow(p, autoPrint) {
  var win = window.open('', '_blank');
  if (!win) {
    if (autoPrint) window.print();
    return;
  }
  win.document.open();
  win.document.write(buildCVDocument(p, true));
  win.document.close();
  win.focus();
  if (autoPrint) {
    setTimeout(function () {
      try {
        win.print();
      } catch (e) {}
    }, 150);
  }
}

function triggerFileDownload(p) {
  var safeName = vacio(p.nombre || 'CV').replace(/[^a-zA-Z0-9_-]/g, '_');
  var blob = new Blob([buildCVDocument(p, false)], { type: 'text/html;charset=utf-8' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = 'CV_' + safeName + '.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 500);
}

function downloadPDF() {
  var intEl = document.getElementById('int-texto');
  var p = getProfile();
  if (intEl) {
    p.intereses = vacio(intEl.value).trim();
    saveDB();
  }
  triggerFileDownload(p);
}

function printCV() {
  var intEl = document.getElementById('int-texto');
  var p = getProfile();
  if (intEl) {
    p.intereses = vacio(intEl.value).trim();
    saveDB();
  }
  openCVWindow(p, true);
}

document.addEventListener('DOMContentLoaded', function () {
  loadDB();
  updateModeLabel();
  goToModule('2');
});