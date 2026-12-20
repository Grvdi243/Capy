// Compteurs de la passe principale, après le rendu des ombres (Three r170).
export function mesurer(scene){
 if(!import.meta.env?.DEV||!new URLSearchParams(location.search).has('mesures'))return
 scene.onAfterRender=renderer=>{
  const {calls,triangles}=renderer.info.render
  const canvas=renderer.domElement
  const value=calls+' / '+triangles
  if(canvas.dataset.rendu!==value)canvas.dataset.rendu=value
 }
}
