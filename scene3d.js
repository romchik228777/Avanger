(() => {
  const TAU = Math.PI * 2;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (from, to, amount) => from + (to - from) * amount;
  const ease = (value) => value * value * (3 - 2 * value);
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
  const multiply = (a, value) => ({ x: a.x * value, y: a.y * value, z: a.z * value });
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
  const cross = (a, b) => ({
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x
  });
  const normalize = (a) => {
    const length = Math.sqrt(dot(a, a)) || 1;
    return multiply(a, 1 / length);
  };
  const point = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const rotation = (x = 0, y = 0, z = 0) => ({ x, y, z });
  const rotatePoint = (p, angles) => {
    let result = p;
    const sinX = Math.sin(angles.x);
    const cosX = Math.cos(angles.x);
    const sinY = Math.sin(angles.y);
    const cosY = Math.cos(angles.y);
    const sinZ = Math.sin(angles.z);
    const cosZ = Math.cos(angles.z);
    result = {
      x: result.x,
      y: result.y * cosX - result.z * sinX,
      z: result.y * sinX + result.z * cosX
    };
    result = {
      x: result.x * cosY + result.z * sinY,
      y: result.y,
      z: -result.x * sinY + result.z * cosY
    };
    return {
      x: result.x * cosZ - result.y * sinZ,
      y: result.x * sinZ + result.y * cosZ,
      z: result.z
    };
  };
  const lerpPoint = (from, to, amount) => ({
    x: lerp(from.x, to.x, amount),
    y: lerp(from.y, to.y, amount),
    z: lerp(from.z, to.z, amount)
  });
  const colorToRgb = (color) => {
    const value = color.replace('#', '');
    const full = value.length === 3 ? value.split('').map((letter) => letter + letter).join('') : value;
    return {
      r: parseInt(full.slice(0, 2), 16),
      g: parseInt(full.slice(2, 4), 16),
      b: parseInt(full.slice(4, 6), 16)
    };
  };
  const shadeColor = (color, brightness) => {
    const rgb = colorToRgb(color);
    const channel = (value) => clamp(Math.round(value * brightness), 0, 255);
    return `rgb(${channel(rgb.r)}, ${channel(rgb.g)}, ${channel(rgb.b)})`;
  };
  const boxGeometry = (width, height, depth) => {
    const x = width / 2;
    const y = height / 2;
    const z = depth / 2;
    return {
      vertices: [
        point(-x, -y, -z), point(x, -y, -z), point(x, y, -z), point(-x, y, -z),
        point(-x, -y, z), point(x, -y, z), point(x, y, z), point(-x, y, z)
      ],
      faces: [
        [0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4],
        [2, 3, 7, 6], [1, 2, 6, 5], [0, 3, 7, 4]
      ]
    };
  };
  const sphereGeometry = (radius, widthSegments = 10, heightSegments = 6) => {
    const vertices = [];
    const faces = [];
    for (let y = 0; y <= heightSegments; y += 1) {
      const phi = (y / heightSegments) * Math.PI;
      for (let x = 0; x <= widthSegments; x += 1) {
        const theta = (x / widthSegments) * TAU;
        vertices.push(point(
          radius * Math.sin(phi) * Math.cos(theta),
          radius * Math.cos(phi),
          radius * Math.sin(phi) * Math.sin(theta)
        ));
      }
    }
    for (let y = 0; y < heightSegments; y += 1) {
      for (let x = 0; x < widthSegments; x += 1) {
        const a = y * (widthSegments + 1) + x;
        const b = a + widthSegments + 1;
        faces.push([a, b, b + 1, a + 1]);
      }
    }
    return { vertices, faces };
  };
  const cylinderGeometry = (radius, height, segments = 16) => {
    const vertices = [];
    const faces = [];
    for (let y = 0; y < 2; y += 1) {
      for (let i = 0; i < segments; i += 1) {
        const angle = (i / segments) * TAU;
        vertices.push(point(Math.cos(angle) * radius, y === 0 ? -height / 2 : height / 2, Math.sin(angle) * radius));
      }
    }
    for (let i = 0; i < segments; i += 1) {
      const next = (i + 1) % segments;
      faces.push([i, next, next + segments, i + segments]);
    }
    faces.push(Array.from({ length: segments }, (_, index) => segments - index - 1));
    faces.push(Array.from({ length: segments }, (_, index) => index + segments));
    return { vertices, faces };
  };
  const torusGeometry = (radius, tube, segments = 24, sides = 8) => {
    const vertices = [];
    const faces = [];
    for (let i = 0; i <= segments; i += 1) {
      const u = (i / segments) * TAU;
      for (let j = 0; j <= sides; j += 1) {
        const v = (j / sides) * TAU;
        const ring = radius + tube * Math.cos(v);
        vertices.push(point(ring * Math.cos(u), ring * Math.sin(u), tube * Math.sin(v)));
      }
    }
    for (let i = 0; i < segments; i += 1) {
      for (let j = 0; j < sides; j += 1) {
        const a = i * (sides + 1) + j;
        const b = a + sides + 1;
        faces.push([a, b, b + 1, a + 1]);
      }
    }
    return { vertices, faces };
  };

  class Avenger3D {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.mode = 'menu';
      this.characterId = null;
      this.sceneIndex = 0;
      this.time = 0;
      this.lastTime = 0;
      this.width = 1;
      this.height = 1;
      this.objects = [];
      this.lines = [];
      this.particles = [];
      this.heroGroups = [];
      this.heroGroup = null;
      this.cutscene = null;
      this.action = null;
      this.paused = false;
      this.camera = null;
      this.frame = this.frame.bind(this);
      this.resize = this.resize.bind(this);
      window.addEventListener('resize', this.resize);
      this.resize();
      this.createParticles();
      this.buildMenu();
      requestAnimationFrame(this.frame);
    }

    resize() {
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(this.width * ratio));
      this.canvas.height = Math.max(1, Math.floor(this.height * ratio));
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
      this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    createParticles() {
      let seed = 41;
      const random = () => {
        seed = (seed * 16807) % 2147483647;
        return (seed - 1) / 2147483646;
      };
      for (let i = 0; i < 48; i += 1) {
        this.particles.push({
          x: (random() - 0.5) * 18,
          y: random() * 6,
          z: (random() - 0.5) * 14,
          speed: 0.08 + random() * 0.22,
          size: 1 + random() * 2
        });
      }
    }

    clearScene() {
      this.objects = [];
      this.lines = [];
      this.heroGroups = [];
      this.heroGroup = null;
    }

    makeGroup(position, scale = 1) {
      return { position, rotation: rotation(), scale };
    }

    addObject(geometry, color, position = point(), angles = rotation(), group = null, options = {}) {
      const object = {
        geometry,
        color,
        position,
        rotation: angles,
        group,
        alpha: options.alpha === undefined ? 1 : options.alpha,
        emissive: Boolean(options.emissive)
      };
      this.objects.push(object);
      return object;
    }

    box(group, width, height, depth, color, position = point(), angles = rotation(), options = {}) {
      return this.addObject(boxGeometry(width, height, depth), color, position, angles, group, options);
    }

    sphere(group, radius, color, position = point(), options = {}) {
      return this.addObject(
        sphereGeometry(radius, options.widthSegments || 10, options.heightSegments || 6),
        color,
        position,
        options.rotation || rotation(),
        group,
        options
      );
    }

    cylinder(group, radius, height, color, position = point(), angles = rotation(), options = {}) {
      return this.addObject(cylinderGeometry(radius, height, options.segments || 16), color, position, angles, group, options);
    }

    torus(group, radius, tube, color, position = point(), angles = rotation(), options = {}) {
      return this.addObject(torusGeometry(radius, tube, options.segments || 24, options.sides || 8), color, position, angles, group, options);
    }

    tag(object, part) {
      object.part = part;
      object.basePosition = { ...object.position };
      object.baseRotation = { ...object.rotation };
      return object;
    }

    addLine(points, color, width = 1, group = null) {
      this.lines.push({ points, color, width, group });
    }

    addGround() {
      this.box(null, 30, 0.16, 30, '#101a2b', point(0, -0.12, 0));
      for (let i = -10; i <= 10; i += 2) {
        this.addLine([point(i, 0, -10), point(i, 0, 10)], '#26344f', 1);
        this.addLine([point(-10, 0, i), point(10, 0, i)], '#26344f', 1);
      }
    }

    buildCity() {
      for (let i = 0; i < 10; i += 1) {
        const x = (i % 5 - 2) * 3.1;
        const z = -4 - Math.floor(i / 5) * 3.4;
        const height = 2.2 + ((i * 37) % 5);
        this.box(null, 2.1, height, 1.8, i % 2 ? '#18243a' : '#1d2b45', point(x, height / 2, z));
        this.box(null, 0.32, 0.42, 0.05, '#ffcf5c', point(x - 0.45, height * 0.65, z + 0.93), rotation(), { emissive: true });
        this.box(null, 0.32, 0.42, 0.05, '#6c8cff', point(x + 0.45, height * 0.65, z + 0.93), rotation(), { emissive: true });
      }
    }

    buildAsgard() {
      for (const x of [-4.5, 4.5]) {
        this.cylinder(null, 0.42, 5.5, '#33415e', point(x, 2.75, -3), rotation(), { segments: 12 });
        this.cylinder(null, 0.62, 0.25, '#c6a44c', point(x, 5.5, -3), rotation(), { segments: 12 });
      }
      this.torus(null, 2.1, 0.12, '#6c8cff', point(0, 2.5, -4.5), rotation(), { emissive: true, segments: 32 });
      this.box(null, 5, 0.35, 2, '#273752', point(0, 0.18, -2));
    }

    buildLab() {
      this.box(null, 5, 0.25, 2, '#26344f', point(0, 0.85, -2));
      this.box(null, 0.25, 1.7, 0.25, '#53617c', point(-2, 0.85, -2));
      this.box(null, 0.25, 1.7, 0.25, '#53617c', point(2, 0.85, -2));
      this.box(null, 2.4, 1.4, 0.16, '#111a2c', point(0, 2.4, -4));
      this.box(null, 1.8, 0.85, 0.05, '#62e6a7', point(0, 2.4, -3.9), rotation(), { emissive: true, alpha: 0.7 });
      this.cylinder(null, 0.5, 1.2, '#33415e', point(-4, 0.6, -1), rotation(), { segments: 12 });
      this.cylinder(null, 0.5, 1.2, '#33415e', point(4, 0.6, -1), rotation(), { segments: 12 });
    }

    buildHQ() {
      this.torus(null, 1.75, 0.1, '#ffcf5c', point(0, 2.2, -3), rotation(), { emissive: true, segments: 32 });
      this.torus(null, 1.35, 0.05, '#6c8cff', point(0, 2.2, -2.95), rotation(), { emissive: true, segments: 32 });
      for (const x of [-5, 5]) {
        this.cylinder(null, 0.35, 4.5, '#26344f', point(x, 2.25, -2), rotation(), { segments: 12 });
      }
    }

    createHero(id, group) {
      const palettes = {
        spider: { primary: '#c92f45', secondary: '#243b73', limb: '#243b73', head: '#c92f45', accent: '#e8edff', eye: '#f4f7ff' },
        thor: { primary: '#315a9e', secondary: '#c6a44c', limb: '#27477e', head: '#e0b18c', accent: '#e7c56a', eye: '#20304d' },
        iron: { primary: '#b82935', secondary: '#d7a93e', limb: '#8e2430', head: '#b82935', accent: '#f0c65a', eye: '#8ff5ff' }
      };
      const palette = palettes[id] || palettes.spider;
      this.heroGroups.push(group);
      this.tag(this.box(group, 0.28, 0.78, 0.32, palette.limb, point(-0.21, 0.45, 0)), 'leftLeg');
      this.tag(this.box(group, 0.28, 0.78, 0.32, palette.limb, point(0.21, 0.45, 0)), 'rightLeg');
      this.tag(this.box(group, 0.82, 0.18, 0.46, palette.secondary, point(0, 0.9, 0)), 'belt');
      this.tag(this.box(group, 0.82, 0.86, 0.44, palette.primary, point(0, 1.35, 0)), 'torso');
      this.tag(this.sphere(group, 0.32, palette.head, point(0, 2.02, 0)), 'head');
      this.tag(this.box(group, 0.22, 0.72, 0.26, palette.limb, point(-0.56, 1.35, 0), rotation(0, 0, -0.12)), 'leftArm');
      this.tag(this.box(group, 0.22, 0.72, 0.26, palette.limb, point(0.56, 1.35, 0), rotation(0, 0, 0.12)), 'rightArm');
      this.box(group, 0.1, 0.07, 0.04, palette.eye, point(-0.11, 2.06, 0.29), rotation(), { emissive: id === 'iron' });
      this.box(group, 0.1, 0.07, 0.04, palette.eye, point(0.11, 2.06, 0.29), rotation(), { emissive: id === 'iron' });
      if (id === 'thor') {
        this.box(group, 0.54, 0.16, 0.42, '#e7c56a', point(0, 2.3, 0));
        this.box(group, 0.72, 0.95, 0.09, '#27477e', point(0, 1.35, -0.28), rotation(0.12, 0, 0));
        this.tag(this.box(group, 0.09, 1.05, 0.09, '#6b4a2f', point(0.78, 1.1, 0), rotation(0, 0, -0.35)), 'hammer');
        this.tag(this.box(group, 0.52, 0.28, 0.3, '#aab7cc', point(0.96, 1.58, 0), rotation(0, 0, -0.35)), 'hammerHead');
      }
      if (id === 'iron') {
        this.sphere(group, 0.1, '#7df9ff', point(0, 1.42, 0.25), { emissive: true, widthSegments: 8, heightSegments: 4 });
        this.box(group, 0.86, 0.12, 0.48, palette.secondary, point(0, 1.72, 0));
      }
      if (id === 'spider') {
        this.box(group, 0.84, 0.12, 0.46, palette.secondary, point(0, 1.72, 0));
      }
    }

    buildMenu() {
      this.clearScene();
      this.addGround();
      this.cylinder(null, 3.2, 0.24, '#253454', point(0, 0.02, 0), rotation(), { segments: 40 });
      this.cylinder(null, 2.65, 0.12, '#111a2c', point(0, 0.18, 0), rotation(), { segments: 40 });
      const ids = ['spider', 'thor', 'iron'];
      ids.forEach((id, index) => {
        const selected = this.mode === 'select' && this.characterId === id;
        let x = (index - 1) * 2.5;
        if (this.mode === 'select') {
          if (selected) x = 0;
          else if (this.characterId) {
            const otherIds = ids.filter((item) => item !== this.characterId);
            x = otherIds.indexOf(id) === 0 ? -3.2 : 3.2;
          } else x = (index - 1) * 3.2;
        }
        const z = this.mode === 'select' && !selected ? -2 : 0;
        const scale = selected ? 1.12 : this.mode === 'select' ? 0.68 : 0.78;
        this.createHero(id, this.makeGroup(point(x, 0.25, z), scale));
      });
      for (let i = 0; i < 6; i += 1) {
        const height = 2 + (i % 3);
        this.box(null, 1.5, height, 1.5, '#142138', point((i - 2.5) * 3.4, height / 2, -6));
      }
    }

    buildGame() {
      this.clearScene();
      this.addGround();
      if (this.characterId === 'thor') this.buildAsgard();
      else if (this.characterId === 'iron') this.buildLab();
      else this.buildCity();
      this.heroGroup = this.makeGroup(point(0, 0, 0), 1.08);
      this.createHero(this.characterId || 'spider', this.heroGroup);
    }

    buildEnd() {
      this.clearScene();
      this.addGround();
      this.buildHQ();
      this.heroGroup = this.makeGroup(point(0, 0.1, 0), 1.2);
      this.createHero(this.characterId || 'spider', this.heroGroup);
    }

    setMode(mode) {
      this.mode = mode;
      this.cutscene = null;
      this.action = null;
      if (mode === 'game') this.buildGame();
      else if (mode === 'end') this.buildEnd();
      else this.buildMenu();
    }

    setCharacter(characterId) {
      this.characterId = characterId;
      if (this.mode === 'game') this.buildGame();
      else if (this.mode === 'end') this.buildEnd();
      else this.buildMenu();
    }

    setScene(sceneIndex) {
      this.sceneIndex = sceneIndex;
      if (this.mode === 'game') this.buildGame();
    }

    playCutscene(callback) {
      this.cutscene = { elapsed: 0, duration: 4.2, callback };
    }

    skipCutscene() {
      if (!this.cutscene) return;
      const callback = this.cutscene.callback;
      this.cutscene = null;
      callback();
    }

    playAction(success) {
      this.action = { elapsed: 0, duration: 1.15, success };
    }

    setPaused(paused) {
      this.paused = paused;
      this.lastTime = 0;
    }

    updateAnimations() {
      this.heroGroups.forEach((group, index) => {
        group.rotation.y = this.mode === 'menu' || this.mode === 'select'
          ? this.time * 0.28 + index * 0.35
          : Math.sin(this.time * 0.7 + index) * 0.1;
        this.objects.forEach((object) => {
          if (object.group !== group || !object.baseRotation) return;
          object.rotation = { ...object.baseRotation };
          if (object.part === 'leftArm') object.rotation.x += Math.sin(this.time * 2 + index) * 0.08;
          if (object.part === 'rightArm') object.rotation.x -= Math.sin(this.time * 2 + index) * 0.08;
        });
      });
      if (!this.heroGroup) return;
      if (this.cutscene) {
        const progress = ease(clamp(this.cutscene.elapsed / this.cutscene.duration, 0, 1));
        this.heroGroup.position.x = lerp(-2.2, 0, progress);
        this.heroGroup.rotation.y = lerp(-0.65, 0, progress);
        this.objects.forEach((object) => {
          if (object.group === this.heroGroup && object.part === 'rightArm') object.rotation.x = -1.1 * progress;
        });
      } else {
        this.heroGroup.position.x = 0;
        this.heroGroup.rotation.y = Math.sin(this.time * 0.7) * 0.1;
      }
      if (this.action) {
        const progress = clamp(this.action.elapsed / this.action.duration, 0, 1);
        const height = this.action.success ? 1.15 : 0.35;
        this.heroGroup.position.y = Math.sin(progress * Math.PI) * height;
        this.heroGroup.rotation.z = Math.sin(progress * TAU) * (this.action.success ? 0.16 : -0.22);
      } else if (!this.cutscene) {
        this.heroGroup.position.y = this.mode === 'end' ? 0.1 : 0;
        this.heroGroup.rotation.z = 0;
      }
    }

    updateParticles(delta) {
      this.particles.forEach((particle) => {
        particle.y += particle.speed * delta;
        if (particle.y > 6) particle.y = 0;
      });
    }

    getCamera() {
      if (this.mode === 'menu' || this.mode === 'select') {
        const angle = this.time * 0.12;
        return {
          position: point(Math.sin(angle) * 7.5, 3.5, Math.cos(angle) * 7.5),
          target: point(0, 1.15, 0),
          fov: 50
        };
      }
      if (this.mode === 'end') {
        const angle = this.time * 0.18;
        return {
          position: point(Math.sin(angle) * 5.5, 2.8, Math.cos(angle) * 5.5),
          target: point(0, 1.35, 0),
          fov: 48
        };
      }
      let position = point(4.8, 2.8, 7);
      let target = point(0, 1.25, 0);
      if (this.cutscene) {
        const progress = ease(clamp(this.cutscene.elapsed / this.cutscene.duration, 0, 1));
        const variant = this.sceneIndex % 3;
        const from = variant === 0 ? point(5, 3.2, 8) : variant === 1 ? point(-5, 3.5, 7) : point(0, 4.2, 8);
        const to = variant === 0 ? point(-2.4, 2.1, 4.8) : variant === 1 ? point(2.8, 2.2, 4.5) : point(0, 2, 4.2);
        position = lerpPoint(from, to, progress);
        target = lerpPoint(point(0, 1, 0), point(0, 1.5, 0), progress);
      }
      if (this.action) {
        const progress = clamp(this.action.elapsed / this.action.duration, 0, 1);
        const shake = (1 - progress) * 0.12;
        position.x += Math.sin(progress * 45) * shake;
        position.y += Math.cos(progress * 38) * shake;
      }
      return { position, target, fov: 48 };
    }

    project(worldPoint) {
      if (!this.camera) return null;
      const forward = normalize(sub(this.camera.target, this.camera.position));
      const right = normalize(cross(forward, point(0, 1, 0)));
      const up = cross(right, forward);
      const relative = sub(worldPoint, this.camera.position);
      const z = dot(relative, forward);
      if (z <= 0.12) return null;
      const focal = this.height / (2 * Math.tan((this.camera.fov * Math.PI) / 360));
      return {
        x: this.width / 2 + (dot(relative, right) / z) * focal,
        y: this.height / 2 - (dot(relative, up) / z) * focal,
        z
      };
    }

    transformPoint(object, vertex) {
      let result = rotatePoint(vertex, object.rotation);
      result = add(multiply(result, object.scale || 1), object.position);
      if (object.group) {
        result = rotatePoint(result, object.group.rotation);
        result = multiply(result, object.group.scale);
        result = add(result, object.group.position);
      }
      return result;
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);
      const background = ctx.createLinearGradient(0, 0, 0, this.height);
      background.addColorStop(0, '#080b16');
      background.addColorStop(0.55, '#101a30');
      background.addColorStop(1, '#080b14');
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, this.width, this.height);
      for (let i = 0; i < 55; i += 1) {
        const x = (i * 97) % this.width;
        const y = (i * 53) % (this.height * 0.72);
        const alpha = 0.18 + (Math.sin(this.time + i) + 1) * 0.12;
        ctx.fillStyle = `rgba(180, 200, 255, ${alpha})`;
        ctx.fillRect(x, y, 1.5, 1.5);
      }
      this.camera = this.getCamera();
      const renderables = [];
      this.objects.forEach((object) => {
        const vertices = object.geometry.vertices.map((vertex) => this.transformPoint(object, vertex));
        object.geometry.faces.forEach((face) => {
          const projected = face.map((index) => this.project(vertices[index]));
          if (projected.some((item) => !item)) return;
          const depth = projected.reduce((sum, item) => sum + item.z, 0) / projected.length;
          const normal = normalize(cross(sub(vertices[face[1]], vertices[face[0]]), sub(vertices[face[2]], vertices[face[0]])));
          const light = normalize(point(-0.4, 0.8, 0.6));
          const brightness = object.emissive ? 1.25 : 0.48 + Math.abs(dot(normal, light)) * 0.52;
          renderables.push({
            type: 'poly',
            depth,
            points: projected,
            color: shadeColor(object.color, brightness),
            alpha: object.alpha
          });
        });
      });
      this.lines.forEach((line) => {
        const projected = line.points.map((vertex) => this.project(this.transformPoint({ position: point(), rotation: rotation(), group: line.group }, vertex)));
        if (projected.some((item) => !item)) return;
        renderables.push({
          type: 'line',
          depth: projected.reduce((sum, item) => sum + item.z, 0) / projected.length,
          points: projected,
          color: line.color,
          width: line.width,
          alpha: 0.65
        });
      });
      renderables.sort((a, b) => b.depth - a.depth);
      renderables.forEach((item) => {
        ctx.globalAlpha = item.alpha;
        ctx.beginPath();
        item.points.forEach((vertex, index) => {
          if (index === 0) ctx.moveTo(vertex.x, vertex.y);
          else ctx.lineTo(vertex.x, vertex.y);
        });
        if (item.type === 'poly') {
          ctx.closePath();
          ctx.fillStyle = item.color;
          ctx.fill();
          ctx.strokeStyle = 'rgba(4, 8, 16, 0.28)';
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          ctx.strokeStyle = item.color;
          ctx.lineWidth = item.width;
          ctx.stroke();
        }
      });
      ctx.globalAlpha = 1;
      this.particles.forEach((particle) => {
        const projected = this.project(particle);
        if (!projected) return;
        ctx.fillStyle = 'rgba(160, 190, 255, 0.55)';
        ctx.fillRect(projected.x, projected.y, particle.size, particle.size);
      });
    }

    frame(timestamp) {
      if (this.paused) {
        this.lastTime = timestamp;
        requestAnimationFrame(this.frame);
        return;
      }
      const delta = this.lastTime ? Math.min((timestamp - this.lastTime) / 1000, 0.05) : 0;
      this.lastTime = timestamp;
      this.time += delta;
      if (this.cutscene) {
        this.cutscene.elapsed += delta;
        if (this.cutscene.elapsed >= this.cutscene.duration) {
          const callback = this.cutscene.callback;
          this.cutscene = null;
          callback();
        }
      }
      if (this.action) {
        this.action.elapsed += delta;
        if (this.action.elapsed >= this.action.duration) this.action = null;
      }
      this.updateParticles(delta);
      this.updateAnimations();
      this.render();
      requestAnimationFrame(this.frame);
    }
  }

  window.Avenger3D = Avenger3D;
})();
