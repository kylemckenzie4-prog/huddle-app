try { const mode = localStorage.getItem("huddle-theme"); document.documentElement.dataset.theme = mode || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") } catch {}
try {
 const prefs=JSON.parse(localStorage.getItem('huddle-preferences')||'null')
 if(prefs){
  const d=document.documentElement.dataset
  d.theme=prefs.theme==='System'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):prefs.theme.toLowerCase()
  d.accent=prefs.accent;d.density=prefs.density;d.photos=String(prefs.photos);d.projections=String(prefs.projected);d.background=prefs.background
 }
} catch {}
