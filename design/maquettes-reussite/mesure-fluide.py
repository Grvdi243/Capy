# À chaque image affichée, de combien l'animal change-t-il ? Un gros écart d'un coup = un mouvement sec
import sys

from playwright.sync_api import sync_playwright
JS="""async () => { const o=document.createElement('canvas'); o.width=o.height=60; const x=o.getContext('2d',{willReadFrequently:true}); const V={}; const fin=performance.now()+4600; let n=0
 while(performance.now()<fin){ await new Promise(r=>requestAnimationFrame(r)); n++; document.querySelectorAll('.renard').forEach(e=>{ const c=e.querySelector('canvas'), m=e.classList.contains('moqueur')?'moqueur':'centre'; if(!c.width) return; x.clearRect(0,0,60,60); x.drawImage(c,0,0,60,60); const d=x.getImageData(0,0,60,60).data, v=V[m]??={der:null,l:[]}; if(v.der){let s=0; for(let i=0;i<d.length;i++) s+=Math.abs(d[i]-v.der[i]); v.l.push(s/d.length)} v.der=d.slice() }) }
 return {n, V:Object.fromEntries(Object.entries(V).map(([k,v])=>{const l=v.l.slice().sort((a,b)=>b-a); return [k,{pire:l[0].toFixed(1), figees:Math.round(100*l.filter(z=>z<.02).length/l.length)+'%'}]}))} }"""
def f(d):
    with sync_playwright() as p:
        b=p.chromium.launch(); g=b.new_page(viewport={"width":390,"height":664}); g.goto(f"http://127.0.0.1:5313/Capy/design/maquettes-reussite/{d}/index.html"); g.locator(".zone .grand").wait_for(); g.wait_for_timeout(2500)
        g.locator("text=Voir la moquerie").click(); r=g.evaluate(JS); b.close(); return d,r
if __name__=="__main__":
    print(*f(sys.argv[1] if len(sys.argv) > 1 else "paquet"))
