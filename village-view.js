// A single renderer serves the map, model previews and classroom exports.
const VillageView = (() => {
  const slots = new Map();
  let renderer, scene, camera, model, sunlight, material;
  let unavailable = false;

  function setup() {
    renderer = new THREE.WebGLRenderer({antialias: true, alpha: false});
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    scene = new THREE.Scene();
    camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 300);
    const common = {vertexColors:true, side:THREE.DoubleSide, shadowSide:THREE.DoubleSide};
    material = [
      new THREE.MeshLambertMaterial(common),
      new THREE.MeshPhongMaterial({...common, shininess:38, specular:0x577887}),
      new THREE.MeshPhongMaterial({...common, shininess:51, specular:0x386d79})
    ];
    material[2].onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 waterPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nwaterPosition = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 waterPosition;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float shoal = clamp(1.22 - length(waterPosition - vec2(${(Landscape.size / 2).toFixed(1)})) / ${Landscape.size}.0, 0.0, 1.0);
          float glint = sin(dot(waterPosition,vec2(.86,.44))) + sin(dot(waterPosition,vec2(-.27,1.52)));
          diffuseColor.rgb = mix(vec3(.008,.125,.254),vec3(.091,.481,.494),clamp(shoal + glint*.024,0.0,1.0));
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.22,.60,.57),vColor.r);
          float crest = sin(dot(waterPosition,vec2(2.53,26.0))+glint*.91);
          float ripple = max(0.0,crest-.79)*max(0.0,glint+.22);
          diffuseColor.rgb += vec3(.032,.048,.042)*ripple;`);
    };
    model = new THREE.Mesh(new THREE.BufferGeometry(), material);
    model.castShadow = model.receiveShadow = true;
    scene.add(model, new THREE.HemisphereLight(0xfffaf1, 0xc3d6cc, 2.25));

    const center = Landscape.size / 2;
    sunlight = new THREE.DirectionalLight(0xfff1d4, 1.8);
    sunlight.position.set(center - 8, 18, center + 8);
    sunlight.target.position.set(center, 0, center);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1024, 1024);
    Object.assign(sunlight.shadow.camera, {left: -12, right: 12, top: 12, bottom: -12, near: .1, far: 55});
    sunlight.shadow.camera.updateProjectionMatrix();
    sunlight.shadow.bias = -.00045;
    sunlight.shadow.normalBias = .013;
    scene.add(sunlight, sunlight.target);
    renderer.domElement.addEventListener('webglcontextlost', () => { unavailable = true; });
    renderer.domElement.addEventListener('webglcontextrestored', () => {
      unavailable = false;
      renderer.shadowMap.needsUpdate = true;
    });
  }

  function geometryFor(mesh, slot) {
    const cached = slots.get(slot);
    if (cached?.source === mesh) return cached.geometry;
    const geometry = new THREE.BufferGeometry();
    // A single buffer holds matte surfaces, windows and the coastal water.
    const groupAt = v => mesh.surface[v] === 1 ? 2 : mesh.surface[v] === 3 ? 1 : 0;
    const counts = [0,0,0];
    for (let v = 0; v < mesh.surface.length; v += 3) counts[groupAt(v)] += 3;
    const starts = [0,counts[0],counts[0]+counts[1]];
    const cursors = [...starts];
    const position = new Float32Array(mesh.coords.length);
    const colors = new Float32Array(mesh.color.length);
    const tint = new THREE.Color();
    for (let v = 0; v < mesh.surface.length; v += 3) {
      const group = groupAt(v), start = cursors[group];
      cursors[group] += 3;
      const i = v*3, j = start*3;
      for (let c = 0; c < 9; c++) position[j+c] = mesh.coords[i+c];
      tint.setRGB(mesh.color[i], mesh.color[i+1], mesh.color[i+2], THREE.SRGBColorSpace);
      for (let k = 0; k < 9; k += 3) {
        tint.toArray(colors,j+k);
        if(group===2)colors[j+k]=mesh.color[i+k];
      }
    }
    counts.forEach((count, group) => { if (count) geometry.addGroup(starts[group],count,group); });
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    // Small changes in sampled water level should read as one reflective surface.
    const normals=geometry.getAttribute('normal');
    for(let v=starts[2];v<starts[2]+counts[2];v++)normals.setXYZ(v,0,1,0);
    cached?.geometry.dispose();
    slots.set(slot, {source: mesh, geometry});
    return geometry;
  }

  function render(mesh, basis, preview) {
    if (unavailable) return null;
    try {
      if (!renderer) setup();
      const geometry = geometryFor(mesh, preview ? 'preview' : 'town');
      const changed = model.geometry !== geometry;
      model.geometry = geometry;
      const {w, h, scale, c, v, u} = basis;
      camera.left = -w / (2 * scale);
      camera.right = -camera.left;
      camera.top = h / (2 * scale);
      camera.bottom = -camera.top;
      camera.position.set(c[0]+v[0]*80, c[1]+v[1]*80, c[2]+v[2]*80);
      camera.up.fromArray(u);
      camera.lookAt(...c);
      camera.updateProjectionMatrix();
      if (renderer.domElement.width !== w || renderer.domElement.height !== h)
        renderer.setSize(w, h, false);
      const inspect = preview === 'inspect';
      model.castShadow = model.receiveShadow = !preview || inspect;
      if (changed && model.castShadow) {
        const center = inspect ? .5 : Landscape.size/2;
        const extent = inspect ? 1.8 : 12;
        sunlight.position.set(center-8,18,center+8);
        sunlight.target.position.set(center,0,center);
        Object.assign(sunlight.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});
        sunlight.shadow.camera.updateProjectionMatrix();
        sunlight.shadow.normalBias = inspect ? .003 : .013;
        renderer.shadowMap.needsUpdate = true;
      }
      renderer.setClearColor(preview ? 0xedf2eb : 0x619eaf);
      renderer.render(scene, camera);
      return renderer.domElement;
    } catch (error) {
      unavailable = true;
      console.warn('Using the software village view.', error);
      return null;
    }
  }
  return {render};
})();
