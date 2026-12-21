// Les appuis arrière du caneton restent visibles après son passage.
import * as THREE from "three";

// À la course (2,6 unités/s, 11 radians/unité), 40 appuis couvrent 4 secondes.
const COUNT = 40, LIFE = 4;
const corners = [[-1,-1], [-1,1], [1,1], [1,-1]];

export function createFootprints(world, floorY, box, backLimit) {
  const legX = .2, backZ = .17; // place des pattes, en fractions de la boîte du modèle
  const ankle = (box.max.x-box.min.x)*legX;
  const heel = box.min.z + (box.max.z-box.min.z)*backZ;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(COUNT*12), 3);
  const uv = new THREE.BufferAttribute(new Float32Array(COUNT*8), 2);
  const born = new THREE.BufferAttribute(new Float32Array(COUNT*4).fill(-LIFE), 1);
  const indices = [];
  for (let i=0; i<COUNT*4; i+=4) {
    indices.push(i,i+1,i+2, i,i+2,i+3);
    corners.forEach(([u,v], j) => uv.setXY(i+j,u,v));
  }
  geometry.setIndex(indices);
  geometry.setAttribute("position", position);
  geometry.setAttribute("uv", uv);
  geometry.setAttribute("born", born);

  // Trois doigts légèrement écartés. Le bord clair suggère le sable repoussé.
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { now: { value: 0 }, night: { value: false } },
    vertexShader: `
      attribute float born;
      uniform float now;
      varying vec2 p;
      varying float fade;
      void main() {
        p = uv;
        fade = 1. - smoothstep(1., ${LIFE.toFixed(1)}, now-born);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform bool night;
      varying vec2 p;
      varying float fade;
      void main() {
        vec2 side = vec2(abs(p.x)-.51, p.y-.39);
        side.x -= .32*side.y;
        float toes = min(length(side*vec2(1.25,1.))-.27,
                         length((p-vec2(.02,.53))*vec2(1.35,1.))-.32);
        vec2 pad = vec2(p.x*(.82-.24*p.y), p.y+.32+.1*p.x*p.x);
        float d = min(toes, length(pad)-.45);
        float edge = clamp(fwidth(d)*.55, .045, .24);
        float alpha = 1.-smoothstep(-edge, edge+.07, d);
        float rim = smoothstep(-.16,.06,d)*smoothstep(-.04,.24,dFdy(d));
        vec3 ink = night ? vec3(.12,.12,.23) : vec3(.39,.20,.09);
        vec3 sand = night ? vec3(.6,.65,.87) : vec3(1.,.89,.63);
        gl_FragColor = vec4(mix(ink, sand, rim), alpha*fade*.65);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 2;
  world.add(mesh);

  let beat = 0, cursor = 0, expires = 0;
  return {
    clear() {
      if (!mesh.visible) return;
      born.array.fill(-LIFE);
      born.needsUpdate = true;
      mesh.visible = false;
      expires = 0;
    },
    tick(t, pet, gait, moving, decor, night) {
      material.uniforms.now.value = t;
      material.uniforms.night.value = night;
      mesh.visible = t < expires;
      const step = Math.floor(gait/Math.PI);
      if (step === beat) return;
      beat = step;
      if (!moving || Math.abs(pet.position.y-floorY) > .06) return;

      // À chaque passage de sin(gait) par zéro, l'autre patte se pose.
      const side = step%2 ? 1 : -1;
      const scale = pet.scale.x, yaw = pet.rotation.y;
      const x = pet.position.x + scale*(side*ankle*Math.cos(yaw) + heel*Math.sin(yaw));
      const z = pet.position.z + scale*(heel*Math.cos(yaw) - side*ankle*Math.sin(yaw));
      const r = .22*scale;
      if (z-r < backLimit || decor.some(({ box }) =>
        x+r > box.min.x && x-r < box.max.x && z+r > box.min.z && z-r < box.max.z)) return;

      const c = Math.cos(yaw+side*.1), s = Math.sin(yaw+side*.1);
      corners.forEach(([u,v], j) => {
        const dx = u*.18*scale, dz = v*r;
        position.setXYZ(cursor+j, x+c*dx+s*dz, floorY+.009, z+c*dz-s*dx);
        born.setX(cursor+j, t);
      });
      position.needsUpdate = born.needsUpdate = true;
      cursor = (cursor+4) % born.count;
      expires = t+LIFE;
      mesh.visible = true;
    },
  };
}
