// Une seule texture pour les bouquets de tous les plans. Les quatre cases
// correspondent aux coordonnées UV de spray() dans tools/paysages_blender.py.
import * as THREE from "three";

// Feuille à bout arrondi, contour franc, nervure fine : douce de forme, nette de près.
function leaf(c, x, y, angle, length, width, shade, light) {
  const w = width*.62;
  const outline = () => {
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(-w*1.25, -length*.28, -w, -length*.92, 0, -length);
    c.bezierCurveTo(w, -length*.92, w*1.25, -length*.28, 0, 0);
  };
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const tone = c.createLinearGradient(-w*.6, -length, w*.6, 0);
  tone.addColorStop(0, light);
  tone.addColorStop(1, shade);
  outline();
  c.fillStyle = tone;
  c.fill();
  c.beginPath();
  c.moveTo(0, -length*.08);
  c.lineTo(0, -length*.84);
  c.lineWidth = Math.max(1, width*.045);
  c.strokeStyle = light;
  c.stroke();
  c.restore();
}

function branch(c, x, y, dx, dy, thickness, color) {
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(x + .35*dx, y + .65*dy, x + dx, y + dy);
  c.lineWidth = thickness;
  c.strokeStyle = color;
  c.stroke();
}

export function foliageAtlas(c, w, h, rnd) {
  const greens = ["#2b6552", "#37775a", "#4a8b5d", "#629f5c", "#7fb45f",
    "#99c566", "#b4d57a", "#d0e598", "#ebf4c4"];
  for (let tile = 0; tile < 4; tile++) {
    c.save();
    c.translate(tile%2*w/2, Math.floor(tile/2)*h/2);
    c.scale(w/1024, h/1024);
    c.beginPath();
    c.rect(8, 8, 496, 496);
    c.clip();
    if (tile < 2) {
      // Chaque rameau porte ses propres paires de feuilles. Le bas de la
      // couronne reste dans l'ombre, les pointes prennent le soleil.
      for (let j = 0; j < 31; j++) {
        const a = (rnd()-.5)*2.65;
        const r = .32+.68*Math.sqrt(rnd());
        const dx = 178*Math.sin(a)*r, dy = -76-275*Math.cos(a)*r;
        const x = 256+dx, y = 475+dy;
        branch(c, 256, 489, dx, dy-14, j < 8 ? 7 : 4, "#59442c");
        for (let k = 1; k < 10; k++) {
          const t = k/10;
          const u = 256+dx*t*(.7+.3*t), v = 478+dy*t*(1.3-.3*t);
          const tone = Math.floor(rnd()*2+t*2+j/18);
          leaf(c, u,v, a*.6+(k%2?1:-1)*(.5+rnd()), 48+rnd()*40, 20+rnd()*19,
            greens[tone], greens[tone+1]);
        }
        for (let k=0; k<18; k++) {
          const s = k*2.4, ox = Math.cos(s)*rnd()*55, oy = Math.sin(s)*rnd()*44;
          const tone = Math.max(0, Math.min(7,Math.floor(1+(450-y-oy)/95+1.9*rnd()+.7*Math.cos(s))));
          leaf(c, x+ox,y+oy, (rnd()-.5)*3.95, 29+rnd()*50, (tile ? 11 : 19)+rnd()*18,
            greens[tone],greens[tone+1]);
        }
      }
    } else if (tile === 2) {
      // Grandes feuilles lancéolées, nervure claire et extrémités retombantes.
      for (let j=0; j<46; j++) {
        const a = (rnd()-.5)*3.05;
        const tone = Math.floor(rnd()*4+2*Math.cos(a));
        const len = (166+236*Math.cos(a))*(.55+.45*rnd());
        leaf(c, 256+85*Math.sin(j), 450-65*rnd(), a, len, 34+74*rnd(),
          greens[tone],greens[tone+2]);
      }
    } else {
      for (let j=0; j<145; j++) {
        const tone = Math.floor(1+rnd()*5);
        leaf(c, 48+rnd()*416, 503, rnd()*1.23-.62, 70+rnd()*226, 6+rnd()*14,
          greens[tone],greens[tone+1]);
      }
      for (let j=0; j<12; j++) {
        const x = 54+400*rnd(), y = 48+287*rnd();
        branch(c,x,y,53*rnd()-25,500-y,4,"#63812c");
        for (let k=0; k<6; k++) {
          leaf(c,x,y,k*Math.PI/3,21+rnd()*11,18,j%3?"#fffae4":"#ff8b3e","#ffed9a");
        }
        c.fillStyle = "#ffb629";
        c.beginPath(); c.arc(x,y,10,0,Math.PI*2); c.fill();
      }
    }
    c.restore();
  }
}

// Fibres verticales et cicatrices laissées par les anciennes palmes.
export function bark(c, w, h, rnd) {
  c.fillStyle = "#c9a283";
  c.fillRect(0,0,w,h);
  for (let i=0; i<1400; i++) {
    branch(c, w*rnd(), h*rnd(), 7*rnd()-3.5, 9+90*rnd(), 1+5*rnd(),
      i%2 ? "#8a5f4a3a" : "#f3dcc440");
  }
  for (let i=0; i<22; i++) {
    for (const [dy, color, size] of [[6,"#f0dac4aa",5],[0,"#7d574888",5]]) {
      c.beginPath();
      for (let x=0; x<=w; x+=4)
        c.lineTo(x, dy + (i+.35)*h/22 + 7*Math.sin(x*.025+i) + 2*Math.sin(x*.154-i));
      c.strokeStyle = color;
      c.lineWidth = size;
      c.stroke();
    }
  }
}

// Le temps appartient à la pièce. Les mêmes sommets et textures peuvent
// servir simultanément à une scène animée et à une scène au repos.
export function windMaterial(m, time, lawn = false) {
  m.alphaTest = lawn ? 0 : .36;
  if (!lawn) {
    // Bords de feuilles lissés par l'anticrénelage, sans laisser voir la page derrière le cadre
    Object.assign(m, { alphaToCoverage: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor,
      blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
  }
  m.customProgramCacheKey = () => lawn ? "herbe" : "feuillage";
  m.onBeforeCompile = shader => {
    shader.uniforms.breezeTime = time;
    // pousse : hauteur au-dessus de son propre sol. Un relief (pousse = 0) ne bouge pas, ses brins oui.
    shader.vertexShader = "uniform float breezeTime;\n" + (lawn ? "attribute float pousse; varying vec2 auSol;\n" : "") + shader.vertexShader.replace(
      "#include <begin_vertex>", `
      #include <begin_vertex>
      vec3 p = (modelMatrix * vec4(position,1.)).xyz;
      ${lawn ? "auSol = p.xz;" : ""}
      float gust = sin(1.9*breezeTime - 1.18*p.x + .81*p.z + sin(.74*p.z + breezeTime));
      float flutter = sin(4.6*breezeTime - 3.2*p.x - 1.8*p.z + p.y);
      float weight = ${lawn ? "max(0.,pousse)*.65" : "step(.001,uv.x)*.14*clamp((.495-mod(uv.y,.5))/.49,0.,1.)"};
      transformed.x += weight*(gust+.28*flutter);
      transformed.y -= weight*.21*gust*gust;
      transformed.z += weight*.24*flutter;
      vColor.rgb *= 1. + weight*(1.45*gust + .65*flutter);
      `);
    // Les brins gardent leur volume mais regardent le ciel : la pelouse prend la lumière d'un seul tenant.
    if (lawn) shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>",
      "#include <beginnormal_vertex>\n objectNormal = normalize(objectNormal*sign(objectNormal.y+.0001)*.8 + vec3(0.,.75,0.));");
    if (lawn) shader.fragmentShader = "varying vec2 auSol;\n" + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", lawn ? `
      // Peinte selon la place dans la pièce, pas dalle par dalle : aucun raccord
      vec3 strokes = texture2D(map, auSol/8. + vec2(.5,.825)).rgb;
      diffuseColor.rgb *= clamp(.47 + strokes * vec3(1.44,.89,2.95), .57, 1.43);
      // De larges nuances qui passent d'un sol à l'autre : ni limite, ni motif de dalle qui se répète, même vu de haut
      float nuance = sin(.23*auSol.x + 1.7*sin(.11*auSol.y)) * sin(.19*auSol.y - .8 + 1.3*sin(.13*auSol.x));
      diffuseColor.rgb *= 1. + vec3(.13,.09,.06) * nuance;
    ` : `
      if (vMapUv.x > .001) diffuseColor *= texture2D(map, vMapUv);
    `).replace("#include <normal_fragment_begin>", `#include <normal_fragment_begin>
      ${lawn ? "" : "if (vMapUv.x > .001)"} { normal = normalize(vNormal); nonPerturbedNormal = normal; }
    `).replace("#include <normal_fragment_maps>", lawn ? "#include <normal_fragment_maps>" : `
      // Relief des feuilles, seulement de près : au loin, plusieurs feuilles tombent dans un même point, leur relief
      // devenait une falaise qui renvoyait le soleil (grains blancs qui clignotaient au vent). Jamais plus raide que .35.
      float serre = 2048. * max(length(dFdx(vBumpMapUv)), length(dFdy(vBumpMapUv)));
      vec2 pente = dHdxy_fwd() * (1. - smoothstep(.8, 2., serre));
      normal = perturbNormalArb(-vViewPosition, normal, pente / max(1., length(pente) / .35), faceDirection);
    `);
  };
  return m;
}

// Matières nettes de près, multipliées par la couleur des sommets (blanc = inchangé). Raccord sur les bords.
export function woodGrain(c, w, h, rnd) {
  c.fillStyle = "#fff"; c.fillRect(0,0,w,h);
  for (let i=0; i<520; i++) {
    const y = h*rnd(), x = w*rnd(), length = w*(.12+.5*rnd()), wave = 2+9*rnd(), p = 6.3*rnd(), n = 1+Math.floor(3*rnd());
    c.strokeStyle = `rgba(122,78,44,${(.07+.17*rnd()).toFixed(3)})`;
    c.lineWidth = .8+1.7*rnd();
    for (const shift of [0,-w]) {
      c.beginPath();
      for (let u=0; u<=length; u+=16) c.lineTo(x+u+shift, y+wave*Math.sin((x+u)/w*2*Math.PI*n+p));
      c.stroke();
    }
  }
  for (let i=0; i<5200; i++) {
    c.fillStyle = `rgba(104,64,36,${(.08+.16*rnd()).toFixed(3)})`;
    c.fillRect(w*rnd(), h*rnd(), 6+26*rnd(), 1.1);
  }
}
export function sandGrain(c, w, h, rnd) {
  c.fillStyle = "#fff"; c.fillRect(0,0,w,h);
  for (let i=0; i<46000; i++) {
    c.fillStyle = i%3 ? `rgba(150,104,84,${(.05+.16*rnd()).toFixed(3)})` : "rgba(255,255,255,.55)";
    const s = .9+1.5*rnd();
    c.fillRect(w*rnd(), h*rnd(), s, s);
  }
}
