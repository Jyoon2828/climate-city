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
      new THREE.MeshPhongMaterial({...common, shininess:34, specular:0x435653})
    ];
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
    // Partition flat triangles into two contiguous draw calls. No 32-bit element
    // indices or material switches per window are needed on mobile devices.
    const isGlazed = i => mesh.surface[i] === 1 || mesh.surface[i] === 3;
    let matteVertices = 0;
    for (let v = 0; v < mesh.surface.length; v += 3) if (!isGlazed(v)) matteVertices += 3;
    const position = new Float32Array(mesh.coords.length);
    const colors = new Float32Array(mesh.color.length);
    const tint = new THREE.Color();
    let matte = 0, polished = matteVertices;
    for (let v = 0; v < mesh.surface.length; v += 3) {
      let start;
      if (isGlazed(v)) { start = polished; polished += 3; }
      else { start = matte; matte += 3; }
      const i = v*3, j = start*3;
      for (let c = 0; c < 9; c++) position[j+c] = mesh.coords[i+c];
      tint.setRGB(mesh.color[i], mesh.color[i+1], mesh.color[i+2], THREE.SRGBColorSpace);
      for (let k = j; k < j+9; k += 3) tint.toArray(colors,k);
    }
    if (matteVertices) geometry.addGroup(0, matteVertices, 0);
    if (polished > matteVertices) geometry.addGroup(matteVertices, polished-matteVertices, 1);
    geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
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
