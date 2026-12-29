/* Insumos agregados desde la página (compartido por inventario, admin y compras) */
(function () {
  var SB = 'https://axxbsjbywivolwluzvrd.supabase.co'
  var KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF4eGJzamJ5d2l2b2x3bHV6dnJkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3MzYyMzAsImV4cCI6MjA5NzMxMjIzMH0.p5q_hMukrWhsVQDBVaMlFboGcD9WmIWo2gudgK0-Mfk'
  var H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
  var K = 'tc_insumos_extra'
  function read() { try { return JSON.parse(localStorage.getItem(K) || '[]') } catch (e) { return [] } }
  function merge(INS, list) {
    list.forEach(function (x) {
      if (!INS.some(function (i) { return i[0] === x.nombre })) INS.push([x.nombre, x.categoria, x.unidad, Number(x.minimo) || 0, 0])
    })
  }
  window.trExtras = {
    apply: function (INS) { merge(INS, read()) },
    sync: async function (INS) {
      try {
        var r = await fetch(SB + '/rest/v1/insumos_custom?select=*&order=created_at.asc', { headers: H })
        if (!r.ok) return false
        var rows = await r.json()
        if (!Array.isArray(rows)) return false
        var local = read(), names = {}
        rows.forEach(function (x) { names[x.nombre] = 1 })
        var missing = local.filter(function (x) { return !names[x.nombre] })
        if (missing.length) await fetch(SB + '/rest/v1/insumos_custom', { method: 'POST', headers: H, body: JSON.stringify(missing) })
        var all = rows.concat(missing)
        localStorage.setItem(K, JSON.stringify(all))
        var before = INS.length
        merge(INS, all)
        return INS.length !== before
      } catch (e) { return false }
    },
    add: async function (INS, item) {
      var list = read()
      if (!list.some(function (x) { return x.nombre === item.nombre })) { list.push(item); localStorage.setItem(K, JSON.stringify(list)) }
      merge(INS, [item])
      try { await fetch(SB + '/rest/v1/insumos_custom', { method: 'POST', headers: H, body: JSON.stringify(item) }) } catch (e) {}
      return INS.findIndex(function (i) { return i[0] === item.nombre })
    }
  }
})()
