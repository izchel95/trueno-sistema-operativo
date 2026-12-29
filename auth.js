/* Acceso con PIN + bitácora de actividad (Trueno).
   Se incluye en el <head> de cada página. Lista de personas: editar PERSONAS. */
window.__trHash = location.hash;
(function () {
  const SB = 'https://axxbsjbywivolwluzvrd.supabase.co'
  const KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4eGJzamJ5d2l2b2x3bHV6dnJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3MzYyMzAsImV4cCI6MjA5NzMxMjIzMH0.p5q_hMukrWhsVQDBVaMlFboGcD9WmIWo2gudgK0-Mfk'
  const PERSONAS = ['Jhocelin', 'Izchel']
  const SESION_HORAS = 14
  const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }
  const _fetch = window.fetch.bind(window)
  const page = location.pathname.split('/').pop() || 'index.html'

  const LABEL = {
    attendance_records: 'Asistencia', schedules: 'Horario', employee_requests: 'Solicitud de empleado',
    consig_ventas: 'Venta consignación', consig_stock: 'Stock consignación', consig_products: 'Producto consignación',
    inventario_stock: 'Stock inventario', inventario_historial: 'Entrada de inventario', mermas: 'Merma',
    shift_reports: 'Reporte de turno', shift_entries: 'Checklist de barra', shift_tasks: 'Tareas de barra',
    'rpc/change_employee_pin': 'Cambio de PIN'
  }

  let sess = null
  try { const s = JSON.parse(localStorage.getItem('tr_sess') || 'null'); if (s && s.exp > Date.now()) sess = s } catch {}

  function logEv(evento, detalle, empleado) {
    _fetch(SB + '/rest/v1/activity_log', {
      method: 'POST', headers: { ...H, Prefer: 'return=minimal' },
      body: JSON.stringify({ empleado: empleado || (sess && sess.name) || '?', evento, pagina: page, detalle: detalle || '' })
    }).catch(() => {})
  }
  const ADMIN_EMAIL = 'izchelac@hotmail.com'
  const AH = { apikey: KEY, 'Content-Type': 'application/json' }
  window.trAdmin = {
    email: ADMIN_EMAIL,
    async login(pass) {
      try {
        const r = await _fetch(SB + '/auth/v1/token?grant_type=password', { method: 'POST', headers: AH, body: JSON.stringify({ email: ADMIN_EMAIL, password: pass }) })
        const d = await r.json()
        if (r.ok && d.access_token) { try { sessionStorage.setItem('trueno_admin_token', d.access_token) } catch (e) {} return { ok: true, token: d.access_token } }
      } catch (e) {}
      return { ok: false }
    },
    async recover() {
      const redirect = location.origin + location.pathname.replace(/[^/]*$/, '') + 'admin.html'
      try {
        const r = await _fetch(SB + '/auth/v1/recover?redirect_to=' + encodeURIComponent(redirect), { method: 'POST', headers: AH, body: JSON.stringify({ email: ADMIN_EMAIL }) })
        return r.ok
      } catch (e) { return false }
    },
    async setPassword(token, pass) {
      try {
        const r = await _fetch(SB + '/auth/v1/user', { method: 'PUT', headers: { ...AH, Authorization: 'Bearer ' + token }, body: JSON.stringify({ password: pass }) })
        return r.ok
      } catch (e) { return false }
    },
    token() { try { return sessionStorage.getItem('trueno_admin_token') } catch (e) { return null } }
  }
  window.trLog = d => logEv('movimiento', d)
  window.trUser = () => (sess ? sess.name : null)

  window.fetch = function (input, init) {
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || ''
      const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase()
      const base = SB + '/rest/v1/'
      if (sess && url.startsWith(base) && method !== 'GET' && method !== 'HEAD') {
        const path = url.slice(base.length).split('?')[0]
        const skip = path === 'activity_log' || path === 'rpc/verify_employee_pin' || (path === 'inventario_stock' && method === 'POST')
        if (!skip) {
          let body = ''
          if (init && typeof init.body === 'string' && path !== 'rpc/change_employee_pin') {
            body = init.body.replace(/"(p_?old_pin|p_?new_pin|p_?pin|auth_pin_hash)"\s*:\s*"[^"]*"/g, '"$1":"***"').slice(0, 180)
          }
          logEv('movimiento', (LABEL[path] || path) + ' · ' + method + (body ? ' · ' + body : ''))
        }
      }
    } catch {}
    return _fetch(input, init)
  }

  function chip() {
    const c = document.createElement('div')
    c.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9998;background:#1a1814;border:1px solid #3a352d;color:#d9cbb2;font:11px -apple-system,Segoe UI,sans-serif;padding:5px 9px;border-radius:6px;opacity:.75;cursor:pointer'
    c.textContent = sess.name + ' · salir'
    c.onclick = () => { logEv('salida', ''); try { localStorage.removeItem('tr_sess') } catch {} location.reload() }
    document.body.appendChild(c)
  }

  function overlay() {
    const o = document.createElement('div')
    o.id = 'tr-login'
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#0e0e0e;display:flex;align-items:center;justify-content:center;padding:24px;font-family:-apple-system,Segoe UI,sans-serif;color:#f0ede8'
    o.innerHTML =
      '<div style="width:100%;max-width:320px">' +
      '<div style="font-size:10px;letter-spacing:3px;text-transform:uppercase;color:#7a7367;margin-bottom:6px">Trueno Coffee House</div>' +
      '<div style="font-size:20px;font-weight:700;margin-bottom:18px">Ingresar</div>' +
      '<div id="tr-names" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px"></div>' +
      '<input id="tr-pin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN" autocomplete="off" style="width:100%;background:#141414;border:1px solid #2a2620;border-radius:6px;color:#f0ede8;font-size:16px;padding:11px 12px;outline:none;letter-spacing:4px;margin-bottom:8px">' +
      '<div id="tr-err" style="color:#d49a9a;font-size:12px;min-height:16px;margin-bottom:6px"></div>' +
      '<div id="tr-forgot" style="font-size:12px;color:#8a8478;text-align:center;margin-top:12px;cursor:pointer;text-decoration:underline">¿Olvidé mi PIN?</div>' +
      '<button id="tr-go" style="width:100%;padding:11px;background:#d9cbb2;color:#0e0e0e;border:none;border-radius:8px;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;cursor:pointer">Entrar</button>' +
      '</div>'
    document.body.appendChild(o)
    let nombre = ''
    const names = o.querySelector('#tr-names')
    PERSONAS.forEach(p => {
      const b = document.createElement('div')
      b.textContent = p
      b.style.cssText = 'padding:7px 12px;border:1px solid #2a2620;border-radius:6px;background:#141414;color:#8a8478;font-size:13px;cursor:pointer'
      b.onclick = () => {
        nombre = p
        names.querySelectorAll('div').forEach(x => { x.style.background = '#141414'; x.style.color = '#8a8478'; x.style.borderColor = '#2a2620' })
        b.style.background = '#d9cbb2'; b.style.color = '#0e0e0e'; b.style.borderColor = '#d9cbb2'
        o.querySelector('#tr-pin').focus()
      }
      names.appendChild(b)
    })
    const err = o.querySelector('#tr-err'), pinEl = o.querySelector('#tr-pin'), go = o.querySelector('#tr-go')
    async function entrar() {
      err.textContent = ''
      const pin = pinEl.value.trim()
      if (!nombre || !pin) { err.textContent = 'Elige tu nombre y escribe tu PIN'; return }
      go.disabled = true
      try {
        const r = await _fetch(SB + '/rest/v1/rpc/verify_employee_pin', { method: 'POST', headers: H, body: JSON.stringify({ p_name: nombre, p_pin: pin }) })
        const d = await r.json()
        if (!Array.isArray(d) || !d.length) {
          logEv('intento fallido', 'PIN incorrecto', nombre)
          err.textContent = 'PIN incorrecto'; pinEl.value = ''; go.disabled = false; return
        }
        sess = { name: nombre, exp: Date.now() + SESION_HORAS * 3600 * 1000 }
        try { localStorage.setItem('tr_sess', JSON.stringify(sess)) } catch {}
        logEv('ingreso', '')
        o.remove(); chip()
      } catch { err.textContent = 'Sin conexión, intenta de nuevo'; go.disabled = false }
    }
    const rec = document.createElement('div')
    rec.style.cssText = 'display:none;margin-top:14px;border-top:1px solid #2a2620;padding-top:14px'
    rec.innerHTML =
      '<div style="font-size:12px;color:#8a8478;margin-bottom:8px">Te mandamos un código al correo que registraste en Mi Portal.</div>' +
      '<input id="tr-mail" type="email" placeholder="Tu correo" autocomplete="email" style="width:100%;background:#141414;border:1px solid #2a2620;border-radius:6px;color:#f0ede8;font-size:14px;padding:10px 12px;outline:none;margin-bottom:8px">' +
      '<button id="tr-sendcode" style="width:100%;padding:9px;background:transparent;color:#d9cbb2;border:1px solid #3a352d;border-radius:8px;font-size:12px;cursor:pointer">Enviar código</button>' +
      '<div id="tr-step2" style="display:none;margin-top:10px">' +
      '<input id="tr-code" type="text" inputmode="numeric" placeholder="Código del correo" autocomplete="one-time-code" style="width:100%;background:#141414;border:1px solid #2a2620;border-radius:6px;color:#f0ede8;font-size:14px;padding:10px 12px;outline:none;margin-bottom:8px">' +
      '<input id="tr-newpin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN nuevo (4 a 8 dígitos)" autocomplete="new-password" style="width:100%;background:#141414;border:1px solid #2a2620;border-radius:6px;color:#f0ede8;font-size:14px;padding:10px 12px;outline:none;margin-bottom:8px">' +
      '<button id="tr-setpin" style="width:100%;padding:9px;background:#d9cbb2;color:#0e0e0e;border:none;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer">Cambiar PIN</button></div>' +
      '<div id="tr-recmsg" style="font-size:12px;margin-top:8px;min-height:14px;color:#d9cbb2"></div>' +
      '<div id="tr-askadmin" style="font-size:11px;color:#7a7367;text-align:center;margin-top:8px;cursor:pointer;text-decoration:underline">No tengo correo registrado: pedir a Izchel</div>'
    o.querySelector('#tr-forgot').after(rec)
    const msg = t => rec.querySelector('#tr-recmsg').textContent = t
    o.querySelector('#tr-forgot').onclick = () => {
      if (!nombre) { err.style.color = '#d49a9a'; err.textContent = 'Primero elige tu nombre'; return }
      err.textContent = ''; rec.style.display = rec.style.display === 'none' ? 'block' : 'none'
    }
    rec.querySelector('#tr-sendcode').onclick = async () => {
      const email = rec.querySelector('#tr-mail').value.trim()
      if (!/^\S+@\S+\.\S+$/.test(email)) return msg('Escribe un correo válido')
      msg('Enviando...')
      try {
        const r = await _fetch(SB + '/auth/v1/otp', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, create_user: true }) })
        if (!r.ok) throw new Error()
        rec.querySelector('#tr-step2').style.display = 'block'; msg('Código enviado. Revisa tu correo (y spam).')
      } catch (e) { msg('No se pudo enviar. Intenta en unos minutos.') }
    }
    rec.querySelector('#tr-setpin').onclick = async () => {
      const email = rec.querySelector('#tr-mail').value.trim(), token = rec.querySelector('#tr-code').value.trim(), np = rec.querySelector('#tr-newpin').value.trim()
      if (!token) return msg('Escribe el código del correo')
      if (!/^\d{4,8}$/.test(np)) return msg('El PIN debe tener de 4 a 8 dígitos')
      msg('Verificando...')
      try {
        const v = await _fetch(SB + '/auth/v1/verify', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'email', email, token }) })
        const d = await v.json()
        if (!v.ok || !d.access_token) return msg('Código incorrecto o vencido')
        const r = await _fetch(SB + '/rest/v1/rpc/employee_reset_pin', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + d.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_name: nombre, p_new_pin: np }) })
        if (!r.ok) return msg('Ese correo no es el que registraste para ' + nombre + '. Pide a Izchel que te resetee el PIN.')
        logEv('pin restablecido', 'por correo', nombre)
        rec.style.display = 'none'; err.style.color = '#d9cbb2'; err.textContent = 'PIN actualizado. Ya puedes entrar.'
      } catch (e) { msg('No se pudo. Intenta de nuevo.') }
    }
    rec.querySelector('#tr-askadmin').onclick = async () => {
      try {
        const r = await _fetch(SB + '/rest/v1/pin_reset_requests', { method: 'POST', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ empleado: nombre }) })
        if (!r.ok) throw new Error()
        msg('Listo. Avisa a Izchel: te dará un PIN temporal.')
      } catch (e) { msg('No se pudo enviar. Avisa a Izchel directamente.') }
    }
    go.onclick = entrar
    pinEl.addEventListener('keydown', e => { if (e.key === 'Enter') entrar() })
  }

  function init() {
    if (sess) { chip(); logEv('pagina', '') } else if (!/type=recovery/.test(window.__trHash || '')) overlay()
  }
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init)
})()
