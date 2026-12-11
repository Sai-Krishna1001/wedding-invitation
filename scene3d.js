(() => {
  const canvas = document.querySelector('#worldCanvas');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!gl) {
    document.body.classList.add('no-webgl');
    return;
  }

  /* ---------------------------------------------------------------- shaders */
  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec3 aColor;
    uniform mat4 uProjection;
    uniform mat4 uView;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying vec3 vWorld;
    void main() {
      vNormal = aNormal;
      vColor = aColor;
      vWorld = aPosition;
      gl_Position = uProjection * uView * vec4(aPosition, 1.0);
    }
  `;
  const fragmentSource = `
    precision highp float;
    uniform vec3 uAmbient;
    uniform vec3 uKeyColor;
    uniform vec3 uSunDir;
    uniform vec3 uFogColor;
    uniform vec3 uFlash;
    uniform vec3 uEye;
    uniform vec3 uLightPos[9];
    uniform vec3 uLightColor[9];
    varying vec3 vNormal;
    varying vec3 vColor;
    varying vec3 vWorld;
    void main() {
      vec3 n = normalize(vNormal);
      float diff = max(dot(n, normalize(uSunDir)), 0.0);
      float sky = max(n.y, 0.0);
      vec3 light = uAmbient + uKeyColor * diff + vec3(0.16, 0.14, 0.20) * sky * 0.55;
      for (int i = 0; i < 9; i++) {
        vec3 d = uLightPos[i] - vWorld;
        float att = 24.0 / (1.0 + dot(d, d) * 1.35);
        float lam = max(dot(n, normalize(d)), 0.0) * 0.8 + 0.2;
        light += uLightColor[i] * att * lam;
      }
      vec3 color = vColor * light + vColor * 0.10;
      color += uFlash * (0.45 + 0.55 * max(n.y, 0.0));
      float fog = smoothstep(58.0, 165.0, distance(vWorld, uEye));
      color = mix(color, uFogColor, fog * 0.82);
      vec3 over = max(color - 0.78, 0.0);
      color = color / (1.0 + over);
      gl_FragColor = vec4(color, 1.0);
    }
  `;
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);

  const textVertex = `attribute vec3 aPosition;attribute vec2 aUv;uniform mat4 uProjection;uniform mat4 uView;varying vec2 vUv;void main(){vUv=aUv;gl_Position=uProjection*uView*vec4(aPosition,1.0);}`;
  const textFragment = `precision mediump float;uniform sampler2D uTexture;varying vec2 vUv;void main(){gl_FragColor=texture2D(uTexture,vUv);}`;
  const textProgram = gl.createProgram();
  gl.attachShader(textProgram, compile(gl.VERTEX_SHADER, textVertex));
  gl.attachShader(textProgram, compile(gl.FRAGMENT_SHADER, textFragment));
  gl.linkProgram(textProgram);
  if (!gl.getProgramParameter(textProgram, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(textProgram));

  /* ------------------------------------------------------------ geometry kit */
  const positions = [], normals = [], colors = [];
  const C = {
    stone: [.40, .36, .31], stoneDark: [.23, .20, .18], stoneLight: [.61, .55, .46],
    ivory: [.93, .89, .79], cream: [.83, .76, .63], charcoal: [.13, .11, .12],
    gold: [.94, .70, .32], goldDark: [.62, .41, .15], brass: [.80, .56, .22],
    maroon: [.36, .05, .10], wine: [.23, .035, .07], silk: [.57, .09, .17],
    marigold: [.99, .56, .11], saffron: [.99, .72, .25], jasmine: [.96, .93, .84],
    leaf: [.16, .40, .18], leafDark: [.075, .23, .11], leafLight: [.30, .56, .25],
    banana: [.24, .53, .21], bark: [.27, .19, .12], trunk: [.35, .25, .17],
    water: [.03, .10, .15], flame: [1.0, .61, .17], flameHot: [1.0, .87, .56],
    wood: [.30, .17, .10], skin: [.62, .42, .29], skinDeep: [.43, .26, .17],
    hair: [.075, .048, .038], white: [.95, .93, .88], rose: [.86, .32, .38],
    cyan: [.30, .72, .92], violet: [.66, .32, .86],
    elephant: [.47, .45, .44], elephantDark: [.31, .30, .30], tusk: [.95, .91, .80]
  };
  const pushVertex = (p, n, color) => { positions.push(p[0], p[1], p[2]); normals.push(n[0], n[1], n[2]); colors.push(color[0], color[1], color[2]); };
  function normalOf(a, b, c) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    return [n[0] / l, n[1] / l, n[2] / l];
  }
  function tri(a, b, c, color) {
    const n = normalOf(a, b, c);
    pushVertex(a, n, color); pushVertex(b, n, color); pushVertex(c, n, color);
  }
  function quad(a, b, c, d, color, up = false) {
    let n = normalOf(a, b, c);
    if (up && n[1] < 0) n = [-n[0], -n[1], -n[2]];
    pushVertex(a, n, color); pushVertex(b, n, color); pushVertex(c, n, color);
    pushVertex(a, n, color); pushVertex(c, n, color); pushVertex(d, n, color);
  }
  function box(x, y, z, sx, sy, sz, color) {
    const x0 = x - sx / 2, x1 = x + sx / 2, y0 = y - sy / 2, y1 = y + sy / 2, z0 = z - sz / 2, z1 = z + sz / 2;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], color);
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], color);
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], color);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], color);
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], color, true);
    quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], color);
  }
  function cylinder(x, y, z, r, h, color, sides = 12) {
    const bottom = y - h / 2, top = y + h / 2;
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides, b = (i + 1) * Math.PI * 2 / sides;
      const p0 = [x + Math.cos(a) * r, bottom, z + Math.sin(a) * r], p1 = [x + Math.cos(b) * r, bottom, z + Math.sin(b) * r];
      const p2 = [p1[0], top, p1[2]], p3 = [p0[0], top, p0[2]];
      const n0 = [Math.cos(a), 0, Math.sin(a)], n1 = [Math.cos(b), 0, Math.sin(b)];
      pushVertex(p0, n0, color); pushVertex(p1, n1, color); pushVertex(p2, n1, color);
      pushVertex(p0, n0, color); pushVertex(p2, n1, color); pushVertex(p3, n0, color);
      pushVertex([x, bottom, z], [0, -1, 0], color); pushVertex(p1, [0, -1, 0], color); pushVertex(p0, [0, -1, 0], color);
      pushVertex([x, top, z], [0, 1, 0], color); pushVertex(p3, [0, 1, 0], color); pushVertex(p2, [0, 1, 0], color);
    }
  }
  function sphere(x, y, z, r, color, seg = 8, rings = 6) {
    const pt = (p, az) => [x + r * Math.sin(p) * Math.cos(az), y + r * Math.cos(p), z + r * Math.sin(p) * Math.sin(az)];
    const nr = (p, az) => [Math.sin(p) * Math.cos(az), Math.cos(p), Math.sin(p) * Math.sin(az)];
    for (let i = 0; i < rings; i++) {
      const p0 = Math.PI * i / rings, p1 = Math.PI * (i + 1) / rings;
      for (let j = 0; j < seg; j++) {
        const a0 = j * Math.PI * 2 / seg, a1 = (j + 1) * Math.PI * 2 / seg;
        const A = pt(p0, a0), B = pt(p0, a1), D = pt(p1, a0), E = pt(p1, a1);
        const nA = nr(p0, a0), nB = nr(p0, a1), nD = nr(p1, a0), nE = nr(p1, a1);
        pushVertex(A, nA, color); pushVertex(B, nB, color); pushVertex(E, nE, color);
        pushVertex(A, nA, color); pushVertex(E, nE, color); pushVertex(D, nD, color);
      }
    }
  }
  function ring(cx, cz, r0, r1, color, seg = 40, y = .05) {
    for (let i = 0; i < seg; i++) {
      const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
      quad(
        [cx + Math.cos(a) * r0, y, cz + Math.sin(a) * r0],
        [cx + Math.cos(b) * r0, y, cz + Math.sin(b) * r0],
        [cx + Math.cos(b) * r1, y, cz + Math.sin(b) * r1],
        [cx + Math.cos(a) * r1, y, cz + Math.sin(a) * r1], color, true
      );
    }
  }
  /* ------------------------------------------------------------------ nature */
  function frond(x, y, z, angle, len, color) {
    const dx = Math.cos(angle), dz = Math.sin(angle), px = -dz, pz = dx;
    const segs = 4, pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const cx = x + dx * len * t, cz = z + dz * len * t;
      const cy = y + Math.sin(t * Math.PI * .8) * .55 - t * t * len * .22;
      pts.push({ c: [cx, cy, cz], w: (1 - t) * len * .16 + .05, p: [px, pz] });
    }
    for (let i = 0; i < segs; i++) {
      const a = pts[i], b = pts[i + 1];
      quad(
        [a.c[0] + a.p[0] * a.w, a.c[1], a.c[2] + a.p[1] * a.w],
        [b.c[0] + b.p[0] * b.w, b.c[1], b.c[2] + b.p[1] * b.w],
        [b.c[0] - b.p[0] * b.w, b.c[1], b.c[2] - b.p[1] * b.w],
        [a.c[0] - a.p[0] * a.w, a.c[1], a.c[2] - a.p[1] * a.w], color, true
      );
    }
  }
  function palm(x, z, s = 1) {
    const h = 8 * s;
    for (let i = 0; i < 6; i++) {
      const lean = .14 * i * s;
      cylinder(x + lean, .9 + i * h / 6, z + lean * .4, .3 * s - i * .023 * s, h / 6 + .15, C.trunk, 7);
    }
    const topx = x + .7 * s, topz = z + .2 * s, topy = 1.25 + h;
    sphere(topx, topy, topz, .42 * s, C.leafDark, 6, 4);
    for (let i = 0; i < 13; i++) {
      const a = i * Math.PI * 2 / 13 + .15;
      frond(topx, topy, topz, a, (2.7 + (i % 3) * .5) * s, i % 2 ? C.leaf : C.leafLight);
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3;
      sphere(topx + Math.cos(a) * .38 * s, topy - .3 * s - (i % 2) * .12 * s, topz + Math.sin(a) * .38 * s, .2 * s, i % 3 ? C.bark : C.banana, 6, 4);
    }
    flowerBed(x - .5 * s, z + .5 * s, .8 * s, s > 1.05 ? C.rose : C.marigold);
  }
  function banana(x, z, s = 1) {
    // A plantain clump: a tall mother stem with two younger suckers.
    const stems = [[0, 0, 1, 9], [.46, .2, .82, 6], [-.38, -.24, .88, 6]];
    for (const [ox, oz, hs, leaves] of stems) {
      const bx = x + ox * s, bz = z + oz * s, h = 2.3 * s * hs;
      cylinder(bx, h * .5, bz, .2 * s * hs, h, C.banana, 7);
      for (let i = 0; i < leaves; i++) {
        const a = i * 2.39996 + bx * .31;
        const dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx;
        const len = (2.1 + (i % 3) * .32) * s * hs;
        const base = [bx, h * .85, bz];
        const mid = [bx + dx * len * .45, h * 1.14 + (i % 2) * .12 * s, bz + dz * len * .45];
        const tip = [bx + dx * len, h * .74, bz + dz * len];
        const w = .58 * s * hs;
        quad(
          [mid[0] + px * w, mid[1], mid[2] + pz * w],
          tip,
          [mid[0] - px * w, mid[1], mid[2] - pz * w],
          base, i % 2 ? C.banana : C.leaf, true
        );
      }
    }
    const top = 2.35 * s;
    cylinder(x + .12 * s, top - .12 * s, z - .05 * s, .05 * s, .66 * s, C.banana, 5);
    sphere(x + .12 * s, top - .48 * s, z - .05 * s, .18 * s, C.maroon, 6, 4);
    sphere(x + .12 * s, top - .66 * s, z - .05 * s, .09 * s, C.wine, 5, 4);
    flowerBed(x + .7 * s, z + .85 * s, .8 * s, C.marigold);
  }
  function garland(x1, y1, z1, x2, y2, z2, count = 16, sag = .8, r = .09, c1 = C.marigold, c2 = C.saffron) {
    for (let i = 1; i < count; i++) {
      const t = i / count;
      sphere(
        x1 + (x2 - x1) * t,
        y1 + (y2 - y1) * t - Math.sin(Math.PI * t) * sag,
        z1 + (z2 - z1) * t,
        r, i % 2 ? c1 : c2, 4, 3
      );
    }
  }
  function rangoli(cx, cz, s = 1) {
    ring(cx, cz, 2.7 * s, 2.9 * s, C.jasmine, 48);
    ring(cx, cz, 2.3 * s, 2.42 * s, C.marigold, 48);
    ring(cx, cz, .55 * s, .72 * s, C.jasmine, 32);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const inner = [cx + Math.cos(a) * .75 * s, .05, cz + Math.sin(a) * .75 * s];
      const outer = [cx + Math.cos(a) * 2.2 * s, .05, cz + Math.sin(a) * 2.2 * s];
      const mid = [cx + Math.cos(a) * 1.5 * s, .05, cz + Math.sin(a) * 1.5 * s];
      const px = -Math.sin(a) * .3 * s, pz = Math.cos(a) * .3 * s;
      quad(inner, [mid[0] + px, .05, mid[2] + pz], outer, [mid[0] - px, .05, mid[2] - pz], i % 2 ? C.marigold : C.silk, true);
    }
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      sphere(cx + Math.cos(a) * 2.08 * s, .07, cz + Math.sin(a) * 2.08 * s, .09 * s, C.marigold, 4, 3);
    }
  }
  function flowerBed(x, z, s = 1, color = C.marigold) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.39996;
      sphere(x + Math.cos(a) * .45 * s, .16 + (i % 2) * .1, z + Math.sin(a) * .45 * s, .22 * s, i % 3 ? color : C.leaf, 5, 4);
    }
  }
  function floralColumn(x, z, s = 1) {
    // A slim pole wreathed in jasmine and marigold, used to line the processional path.
    cylinder(x, 1.15 * s, z, .15 * s, 2.3 * s, C.bark, 7);
    cylinder(x, 2.36 * s, z, .24 * s, .14 * s, C.gold, 9);
    for (let k = 0; k < 6; k++) {
      const a = k * 2.39996;
      sphere(x + Math.cos(a) * .26 * s, 2.42 * s, z + Math.sin(a) * .26 * s, (.27 - k * .012) * s, k % 2 ? C.jasmine : C.marigold, 5, 4);
    }
    sphere(x, 2.66 * s, z, .26 * s, C.rose, 6, 4);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2 + .4;
      sphere(x + Math.cos(a) * .34 * s, 1.65 * s, z + Math.sin(a) * .34 * s, .16 * s, k % 2 ? C.marigold : C.jasmine, 5, 4);
    }
    flowerBed(x, z + .72 * s, .9 * s, C.marigold);
  }
  function petals(cx, cz, r = 1, color = C.marigold, count = 6) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + cx * .61;
      const d = ((i % 3) + .6) * r / 3;
      const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d;
      const dx = Math.cos(a) * .17, dz = Math.sin(a) * .17, px = -dz * .55, pz = dx * .55;
      quad(
        [x - dx + px, .04, z - dz + pz], [x + dx + px, .04, z + dz + pz],
        [x + dx - px, .04, z + dz - pz], [x - dx - px, .04, z - dz - pz],
        i % 3 === 0 && color === C.marigold ? C.rose : color, true
      );
    }
  }
  function lotus(x, z, s = 1) {
    cylinder(x, .075, z, .5 * s, .04, C.leafDark, 10);
    cylinder(x, .08, z, .4 * s, .04, C.leaf, 10);
    for (let i = 0; i < 7; i++) {
      const a = i * Math.PI * 2 / 7 + .3;
      const dx = Math.cos(a), dz = Math.sin(a);
      quad(
        [x + dx * .1, .13, z + dz * .1],
        [x + dx * .3, .3 * s, z + dz * .3],
        [x + dx * .52, .12, z + dz * .52],
        [x + dx * .32, .12, z + dz * .32], i % 3 ? C.rose : C.silk, true
      );
    }
    sphere(x, .18 * s, z, .13 * s, C.jasmine, 6, 4);
  }
  function floralArch(z) {
    for (const sx of [-1, 1]) {
      cylinder(sx * 5.65, 2.2, z, .18, 4.4, C.bark, 7);
      cylinder(sx * 5.65, 4.2, z, .3, .24, C.goldDark, 9);
      sphere(sx * 5.65, 4.46, z, .3, C.leafDark, 6, 4);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1;
        sphere(sx * 5.65 + Math.cos(a) * .12, 4.52 + Math.sin(a) * .1, z + Math.sin(a) * .12, .2, k % 2 ? C.marigold : C.jasmine, 5, 4);
      }
      flowerBed(sx * 5.2, z + .7, 1.0, sx < 0 ? C.rose : C.marigold);
    }
    garland(-5.65, 4.46, z, 0, 3.62, z, 18, .55, .12);
    garland(0, 3.62, z, 5.65, 4.46, z, 18, .55, .12);
    for (let i = 0; i < 5; i++) sphere(-2.4 + i * 1.2, 3.92 - Math.sin((i + 1) / 6 * Math.PI) * .12, z + .04, .14, i % 2 ? C.jasmine : C.flameHot, 5, 4);
  }

  /* ------------------------------------------------------------------- props */
  function hangingLamp(x, y, z, scale = 1) {
    cylinder(x, y - .55 * scale, z, .035 * scale, 1.1 * scale, C.goldDark, 5);
    cylinder(x, y - 1.15 * scale, z, .26 * scale, .12 * scale, C.brass, 10);
    cylinder(x, y - 1.34 * scale, z, .13 * scale, .3 * scale, C.brass, 8);
    sphere(x, y - 1.58 * scale, z, .13 * scale, C.flame, 6, 4);
  }
  function kalasham(x, y, z, s = 1) {
    cylinder(x, y + .1 * s, z, .34 * s, .22 * s, C.gold, 10);
    sphere(x, y + .42 * s, z, .33 * s, C.gold, 8, 6);
    cylinder(x, y + .72 * s, z, .15 * s, .22 * s, C.gold, 8);
    sphere(x, y + .9 * s, z, .19 * s, C.cream, 8, 6);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      quad([x, y + .84 * s, z], [x + Math.cos(a) * .5 * s, y + 1.08 * s, z + Math.sin(a) * .5 * s], [x + Math.cos(a + .55) * .36 * s, y + 1.12 * s, z + Math.sin(a + .55) * .36 * s], [x, y + .9 * s, z], C.leaf, true);
    }
  }
  function pillar(x, z, scale = 1) {
    box(x, .3 * scale, z, 1.7 * scale, .6 * scale, 1.7 * scale, C.stoneDark);
    box(x, .68 * scale, z, 1.32 * scale, .22 * scale, 1.32 * scale, C.stoneLight);
    cylinder(x, 2.7 * scale, z, .47 * scale, 4.1 * scale, C.stone, 14);
    for (let y = 1.1; y < 4.6; y += .44) cylinder(x, y * scale, z, .53 * scale, .1 * scale, C.stoneLight, 14);
    box(x, 4.85 * scale, z, 1.36 * scale, .32 * scale, 1.36 * scale, C.gold);
    box(x, 5.14 * scale, z, 1.68 * scale, .24 * scale, 1.68 * scale, C.stone);
    box(x, 5.36 * scale, z, 1.88 * scale, .2 * scale, 1.88 * scale, C.stoneLight);
    for (let k = -1; k <= 1; k++) box(x + k * .44 * scale, 3.15 * scale, z + .5 * scale, .12 * scale, 1.35 * scale, .1 * scale, C.gold);
  }
  function photoFrame(x, z, color, s = 1) {
    cylinder(x, .78, z, .065, 1.56, C.brass, 6);
    box(x, 1.82, z, 1.52 * s, 1.4 * s, .1, C.gold);
    box(x, 1.82, z + .07, 1.32 * s, 1.2 * s, .04, color);
    box(x, 1.82, z + .1, 1.16 * s, 1.02 * s, .02, C.wine);
    sphere(x, 1.18, z + .09, .1, C.marigold, 5, 4);
  }
  /* --------------------------------------------------------------- people */
  function person(x, z, o = {}) {
    const s = o.s ?? 1;
    const base = o.base ?? 0;
    const face = o.face ?? 0;
    const cos = Math.cos(face), sin = Math.sin(face);
    const wx = (dx, dz) => x + (dx * cos + dz * sin) * s;
    const wz = (dx, dz) => z + (-dx * sin + dz * cos) * s;
    const gy = v => base + v * s;
    const skin = o.skin ?? C.skin;
    const hair = o.hair ?? C.hair;
    const top = o.top ?? C.silk;
    const bottom = o.bottom ?? C.wine;
    const accent = o.accent ?? C.gold;
    const female = Boolean(o.female);
    const armsUp = Boolean(o.armsUp);
    const seated = Boolean(o.seated);
    const drop = seated ? .34 : 0;

    if (!seated) for (const side of [-1, 1]) {
      box(wx(side * .105, .06), gy(.06), wz(side * .105, .06), .13 * s, .1 * s, .27 * s, o.shoe ?? C.stoneDark);
    }
    if (!seated) {
      if (female) {
        cylinder(wx(0, 0), gy(.5), wz(0, 0), .3 * s, .96 * s, bottom, 10);
        cylinder(wx(0, 0), gy(.075), wz(0, 0), .31 * s, .07 * s, accent, 10);
        box(wx(0, .305), gy(.48), wz(0, .305), .17 * s, .72 * s, .025 * s, accent);
      } else {
        cylinder(wx(0, 0), gy(.48), wz(0, 0), .24 * s, .9 * s, bottom, 10);
        cylinder(wx(0, 0), gy(.08), wz(0, 0), .25 * s, .06 * s, accent, 10);
      }
    } else {
      cylinder(wx(0, .08), gy(.33), wz(0, .08), .3 * s, .46 * s, bottom, 10);
      cylinder(wx(0, .08), gy(.12), wz(0, .08), .31 * s, .06 * s, accent, 10);
    }
    cylinder(wx(0, 0), gy(1.17 - drop), wz(0, 0), .225 * s, .58 * s, top, 10);
    cylinder(wx(0, 0), gy(.9 - drop), wz(0, 0), .235 * s, .06 * s, accent, 10);
    if (o.sash) box(wx(0, .205), gy(1.18 - drop), wz(0, .205), .34 * s, .12 * s, .03 * s, accent);

    for (const side of [-1, 1]) {
      const dx = side * .275, dz = o.armsForward ? .1 : 0;
      const center = (armsUp ? 1.29 : 1.02) - drop;
      const hand = (armsUp ? 1.57 : .74) - drop;
      cylinder(wx(dx, dz), gy(center), wz(dx, dz), .058 * s, .5 * s, (female || o.bareArms) ? skin : top, 6);
      sphere(wx(dx, dz), gy(hand), wz(dx, dz), .062 * s, skin, 5, 4);
      if (female) cylinder(wx(dx, dz), gy(.83 - drop), wz(dx, dz), .066 * s, .045 * s, accent, 6);
    }

    cylinder(wx(0, 0), gy(1.49 - drop), wz(0, 0), .062 * s, .15 * s, skin, 6);
    sphere(wx(0, 0), gy(1.66 - drop), wz(0, 0), .155 * s, skin, 8, 6);
    if (female) {
      sphere(wx(0, -.03), gy(1.705 - drop), wz(0, -.03), .17 * s, hair, 8, 5);
      sphere(wx(0, -.14), gy(1.56 - drop), wz(0, -.14), .11 * s, hair, 6, 4);
      cylinder(wx(0, -.17), gy(1.34 - drop), wz(0, -.17), .045 * s, .48 * s, hair, 6);
      box(wx(0, -.14), gy(1.62 - drop), wz(0, -.14), .36 * s, .34 * s, .025 * s, accent);
    } else {
      sphere(wx(0, -.02), gy(1.72 - drop), wz(0, -.02), .16 * s, hair, 8, 5);
      if (o.turban) {
        const tc = o.turbanColor ?? C.maroon;
        cylinder(wx(0, 0), gy(1.83 - drop), wz(0, 0), .17 * s, .11 * s, tc, 8);
        sphere(wx(0, 0), gy(1.9 - drop), wz(0, 0), .1 * s, tc, 6, 4);
        sphere(wx(0, .145), gy(1.86 - drop), wz(0, .145), .035 * s, accent, 5, 4);
      }
    }
    if (o.jewelry) {
      for (let k = -2; k <= 2; k++) sphere(wx(k * .045, .17), gy(1.43 - drop), wz(k * .045, .17), .018 * s, accent, 4, 3);
      for (const side of [-1, 1]) sphere(wx(side * .14, .02), gy(1.6 - drop), wz(side * .14, .02), .025 * s, accent, 4, 3);
      sphere(wx(0, .145), gy(1.78 - drop), wz(0, .145), .027 * s, accent, 4, 3);
    }
    if (o.garland) {
      for (let k = -3; k <= 3; k++) sphere(wx(k * .04, .19), gy(1.35 - drop), wz(k * .04, .19), .024 * s, C.jasmine, 4, 3);
    }
    if (o.headphones) {
      for (const side of [-1, 1]) sphere(wx(side * .16, 0), gy(1.68 - drop), wz(side * .16, 0), .055 * s, C.charcoal, 5, 4);
      box(wx(0, 0), gy(1.8 - drop), wz(0, 0), .3 * s, .035 * s, .035 * s, C.charcoal);
    }
  }

  // A caparisoned temple elephant, built low-poly and posed to greet the guests.
  function elephant(x, z, o = {}) {
    const s = o.s ?? 1, face = o.face ?? 0;
    const cos = Math.cos(face), sin = Math.sin(face);
    const wx = (dx, dz) => x + (dx * cos + dz * sin) * s;
    const wz = (dx, dz) => z + (-dx * sin + dz * cos) * s;
    const grey = C.elephant, dark = C.elephantDark;

    for (const [dx, dz] of [[-.62, -.78], [.62, -.78], [-.62, .82], [.62, .82]]) {
      cylinder(wx(dx, dz), .52 * s, wz(dx, dz), .25 * s, 1.04 * s, dark, 7);
      cylinder(wx(dx, dz), .07 * s, wz(dx, dz), .28 * s, .14 * s, C.cream, 8);
    }
    box(wx(0, 0), 1.62 * s, wz(0, 0), 1.36 * s, 1.42 * s, 2.3 * s, grey);
    sphere(wx(0, .88), 1.96 * s, wz(0, .88), .73 * s, grey, 8, 6);

    box(wx(0, 0), 2.32 * s, wz(0, 0), 1.46 * s, .18 * s, 1.7 * s, C.silk);
    box(wx(0, -.12), 2.28 * s, wz(0, -.12), 1.5 * s, .12 * s, .92 * s, C.gold);
    for (let k = -2; k <= 2; k++) sphere(wx(k * .24, .98), 2.04 * s, wz(k * .24, .98), .07 * s, k % 2 ? C.jasmine : C.marigold, 4, 3);

    const hz = 1.28;
    sphere(wx(0, hz), 1.98 * s, wz(0, hz), .75 * s, grey, 8, 6);
    sphere(wx(0, hz + .06), 2.33 * s, wz(0, hz + .06), .46 * s, grey, 7, 5);
    for (const side of [-1, 1]) {
      box(wx(side * .78, hz + .12), 2.05 * s, wz(side * .78, hz + .12), .1 * s, .92 * s, .76 * s, dark);
      box(wx(side * .82, hz + .14), 2.0 * s, wz(side * .82, hz + .14), .05 * s, .58 * s, .48 * s, C.rose);
      sphere(wx(side * .26, hz + .64), 2.16 * s, wz(side * .26, hz + .64), .055 * s, C.charcoal, 4, 3);
      const tusk = [[side * .23, 1.58, hz + .52], [side * .29, 1.4, hz + .78], [side * .31, 1.28, hz + 1.0]];
      tusk.forEach((p, i) => sphere(wx(p[0], p[2]), p[1] * s, wz(p[0], p[2]), (.078 - i * .014) * s, C.tusk, 5, 4));
    }
    const trunk = [[0, 1.72, hz + .6], [0, 1.56, hz + .84], [0, 1.32, hz + 1.02], [0, 1.04, hz + 1.1], [0, .82, hz + 1.02], [0, .66, hz + .86], [0, .63, hz + .68]];
    trunk.forEach((p, i) => sphere(wx(p[0], p[2]), p[1] * s, wz(p[0], p[2]), (.235 - i * .016) * s, i % 2 ? grey : dark, 6, 4));

    sphere(wx(0, hz + .3), 2.5 * s, wz(0, hz + .3), .14 * s, C.gold, 6, 4);
    garland(wx(-.62, hz + .2), 2.18 * s, wz(-.62, hz + .2), wx(.62, hz + .2), 2.18 * s, wz(.62, hz + .2), 12, .14, .07, C.marigold, C.jasmine);
    cylinder(wx(0, -1.2), 1.35 * s, wz(0, -1.2), .045 * s, .82 * s, dark, 5);
    sphere(wx(0, -1.58), .96 * s, wz(0, -1.58), .09 * s, C.charcoal, 5, 4);
  }

  /* -------------------------------------------------------------- structures */
  function gopuram(z = -10) {
    box(0, .45, z, 10.4, .9, 7.2, C.stoneDark);
    box(0, 1.05, z, 9.6, .4, 6.6, C.stoneLight);
    box(-3.6, 3.1, z + 3.1, 3.2, 4.3, .9, C.ivory);
    box(3.6, 3.1, z + 3.1, 3.2, 4.3, .9, C.ivory);
    box(0, 5.3, z + 3.1, 10.4, 1.3, .9, C.gold);
    box(0, 4.72, z + 3.1, 9.4, .2, 1.1, C.goldDark);
    for (const sx of [-1, 1]) {
      box(sx * 3.6, 2.0, z + 3.7, 1.1, 2.6, .14, C.maroon);
      box(sx * 3.6, 3.55, z + 3.7, 1.4, .22, .2, C.gold);
      box(sx * 5.0, 1.55, z + 3.4, .8, 2.4, .6, C.ivory);
    }
    for (let tier = 0; tier < 8; tier++) {
      const w = 9.2 - tier * .82, y = 6.25 + tier * 1.16, d = 6.6 - tier * .45;
      box(0, y, z, w, .92, d, tier % 2 ? C.ivory : C.stoneLight);
      box(0, y + .5, z, w + .42, .17, d + .3, C.gold);
      box(0, y - .5, z, w - .2, .08, d - .2, C.goldDark);
      for (let k = -2; k <= 2; k++) {
        box(k * (w / 6.1), y + .04, z + d / 2 + .08, .3, .5, .12, tier % 3 === 0 ? C.silk : C.maroon);
      }
      for (const sx of [-1, 1]) box(sx * (w / 2 + .1), y + .05, z, .18, .62, d * .7, C.goldDark);
    }
    box(0, 15.6, z, 1.7, .7, 1.7, C.gold);
    cylinder(0, 16.25, z, .55, .7, C.gold, 12);
    sphere(0, 16.95, z, .72, C.gold, 10, 8);
    cylinder(0, 17.55, z, .12, .42, C.gold, 8);
    for (const sx of [-1, 1]) {
      cylinder(sx * 2.4, 4.6, z + 3.6, .14, .22, C.gold, 8);
      sphere(sx * 2.4, 4.3, z + 3.6, .22, C.gold, 6, 5);
    }
    for (const sx of [-1, 1]) flowerBed(sx * 5.8, z + 4.6, 1.2);
  }
  function gateway(z) {
    for (const sx of [-1, 1]) {
      box(sx * 4.5, 2.5, z, 1.2, 5, 1.2, C.ivory);
      box(sx * 4.5, 5.1, z, 1.7, .35, 1.7, C.gold);
      box(sx * 4.5, .25, z, 1.6, .5, 1.6, C.stoneDark);
      for (let i = 0; i < 3; i++) box(sx * 4.5, .6 + i * 1.5, z, 1.3, .1, 1.3, C.goldDark);
      cylinder(sx * 4.5, 4.4, z, .58, .25, C.gold, 12);
      sphere(sx * 4.5, 3.98, z, .23, C.gold, 6, 4);
      flowerBed(sx * 5.7, z + 1.7, 1.3);
    }
    box(0, 4.72, z, 10.8, .55, 1.3, C.ivory);
    box(0, 5.05, z, 11.1, .18, 1.5, C.gold);
    garland(-4.2, 4.15, z + .72, 0, 3.75, z + .72, 12, .36, .1);
    garland(0, 3.75, z + .72, 4.2, 4.15, z + .72, 12, .36, .1);
    for (const sx of [-1, 1]) hangingLamp(sx * 2.2, 5.2, z + .4, .9);
    rangoli(0, z - 1.4, 1.15);
  }
  function hall() {
    for (let z = -17; z >= -39; z -= 4.4) {
      pillar(-4.9, z);
      pillar(4.9, z);
      box(0, 5.55, z, 10.8, .36, .7, C.stoneDark);
      box(0, 5.78, z, 11.2, .14, .9, C.gold);
      hangingLamp(0, 5.35, z, .95);
    }
    for (let z = -15.2; z > -39; z -= 4.4) {
      garland(-4.5, 4.55, z, -4.5, 4.55, z - 4.4, 11, .62, .1);
      garland(4.5, 4.55, z, 4.5, 4.55, z - 4.4, 11, .62, .1);
    }
    box(0, .02, -28, 1.2, .04, 26, C.goldDark);
  }
  function mandapam(z = -72) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pillar(sx * 3.15, z + sz * 3.5, 1.15);
    box(0, 6.18, z, 8.5, .5, 8.7, C.maroon);
    box(0, 6.48, z, 8.9, .18, 9.1, C.gold);
    box(0, 5.98, z, 8.0, .18, 8.2, C.saffron);
    for (const sx of [-1, 1]) {
      box(sx * 4.05, 5.3, z, 1.05, 1.15, 8.1, C.silk);
      box(sx * 4.05, 4.62, z, .95, .42, 8.1, C.maroon);
      garland(sx * 4.05, 5.0, z - 3.8, sx * 4.05, 5.0, z + 3.8, 15, .3, .09);
    }
    for (let i = 0; i < 5; i++) garland(-3.9 + i * 1.95, 6.05, z + 4.4, -3.9 + (i + 1) * 1.95, 6.05, z + 4.4, 8, .34, .09, C.marigold, C.jasmine);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kalasham(sx * 4.15, 6.6, z + sz * 4.2, .92);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * 2 / 5;
        sphere(sx * 3.15 + Math.cos(a) * .72, 5.82, z + sz * 3.5 + Math.sin(a) * .72, .17, k % 2 ? C.marigold : C.jasmine, 5, 4);
      }
    }
    box(0, .4, z, 2.2, .65, 2.2, C.stoneDark);
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI * 2 / 20;
      sphere(Math.cos(a) * 1.35, .13, z + Math.sin(a) * 1.35, .1, i % 2 ? C.marigold : C.jasmine, 4, 3);
    }
    box(0, .82, z, 1.7, .2, 1.7, C.brass);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + .45;
      box(Math.cos(a) * .42, 1.12, z + Math.sin(a) * .42, .17, .72, .17, C.bark);
    }
    sphere(0, 1.42, z, .5, C.flame, 7, 5);
    sphere(.2, 1.75, z - .16, .3, C.flameHot, 6, 4);
    sphere(-.22, 1.66, z + .2, .27, C.flame, 6, 4);
    flowerBed(-4.5, z + 4.4, 1.3, C.saffron);
    flowerBed(4.5, z + 4.4, 1.3, C.saffron);
  }
  function feast(z = -86) {
    box(0, .85, z, 7.4, 1.0, 5.2, C.wood);
    box(0, 1.42, z, 7.8, .16, 5.6, C.gold);
    // A table dressed in flowers rather than plated courses.
    for (const sz of [-1.75, 1.75]) {
      garland(-3.55, 1.57, z + sz, 3.55, 1.57, z + sz, 26, .06, .09);
    }
    garland(-3.55, 1.57, z, 0, 1.51, z, 20, .2, .1, C.marigold, C.saffron);
    garland(0, 1.51, z, 3.55, 1.57, z, 20, .2, .1, C.marigold, C.saffron);
    for (const bx of [-2.35, 0, 2.35]) {
      cylinder(bx, 1.62, z, .28, .2, C.brass, 10);
      for (let k = 0; k < 7; k++) {
        const a = k * Math.PI * 2 / 7;
        sphere(bx + Math.cos(a) * .21, 1.83 + (k % 2) * .06, z + Math.sin(a) * .21, .13, k % 2 ? C.jasmine : C.marigold, 5, 4);
      }
      sphere(bx, 1.94, z, .12, bx ? C.rose : C.silk, 5, 4);
    }
    for (const sx of [-3.7, 3.7]) for (const sz of [-1.7, 0, 1.7]) {
      cylinder(sx, .44, z + sz, .42, .14, C.wood, 9);
      cylinder(sx, .22, z + sz, .3, .34, C.stoneDark, 7);
    }
    box(-6.6, 1.0, z - 2.2, .9, 1.8, .9, C.stoneDark);
    box(6.6, 1.0, z + 2.2, .9, 1.8, .9, C.stoneDark);
    flowerBed(-6.4, z - 2.2, 1.4);
    flowerBed(6.4, z + 2.2, 1.4);
  }
  function shrine(z = -94) {
    box(0, 3.05, z - .55, 6.4, 6.3, .5, C.stoneDark);
    box(0, 3.05, z - .32, 5.7, 5.7, .22, C.wood);
    for (const sx of [-1, 1]) {
      box(sx * 3.05, 3.3, z, .3, 7.2, .55, C.goldDark);
      box(sx * 3.05, 6.75, z, .5, .3, .75, C.gold);
      kalasham(sx * 2.35, .0, z + .55, .52);
      kalasham(sx * 2.6, 6.9, z, .75);
    }
    box(0, 6.85, z - .2, 6.6, .34, .9, C.gold);
    for (let i = 0; i < 9; i++) sphere(-2.4 + i * .6, 6.4, z + .15, .12, i % 2 ? C.marigold : C.jasmine, 4, 3);
    garland(-2.9, 6.2, z + .3, 0, 5.9, z + .3, 10, .28, .08);
    garland(0, 5.9, z + .3, 2.9, 6.2, z + .3, 10, .28, .08);
  }
  function tank(z = -112) {
    box(0, -.06, z, 18, .1, 13.5, C.water);
    for (const sx of [-1, 1]) box(sx * 8.9, .16, z, .7, .55, 14.4, C.stoneDark);
    box(0, .16, z - 6.9, 18.2, .55, .7, C.stoneDark);
    // Water, ghat steps and lotuses; the sangeet crowd now gathers here instead of a lamp grid.
    for (let i = 0; i < 4; i++) {
      box(0, .04 + i * .16, z + 7.3 + i * .7, 11 - i * .6, .16, .8, C.stoneLight);
      box(0, .06 + i * .16, z - 7.3 - i * .7, 11 - i * .6, .16, .8, C.stoneLight);
    }
    for (let i = 0; i < 6; i++) {
      const a = i * 1.7;
      sphere(-4 + Math.cos(a) * 5.5, .06, z - 2 + Math.sin(a) * 3.4, .1, C.marigold, 4, 3);
    }
    // Lotuses and drifting petals keep the water alive.
    for (const lx of [-7.2, -4.5, 4.5, 7.2]) for (const lz of [z - 5, z + 5]) lotus(lx, lz, .85 + ((Math.abs(lx) + Math.abs(lz)) % 3) * .1);
    for (let i = 0; i < 22; i++) {
      const px = -8 + ((i * 3.7) % 16), pz = z - 5.6 + ((i * 5.3) % 11.2);
      sphere(px, .05, pz, .07, i % 3 ? C.marigold : C.rose, 4, 3);
    }
    for (const sx of [-1, 1]) { flowerBed(sx * 8.2, z + 5.8, 1.5); }
  }
  function djStage(x = 0, z = -124.4) {
    const deck = 1.08;
    box(x, .5, z, 14, 1, 7, C.charcoal);
    box(x, 1.03, z, 14.4, .1, 7.4, C.goldDark);
    box(x, 1.09, z + 3.55, 13.6, .07, .12, C.gold);
    for (let i = 0; i < 7; i++) box(x - 5.4 + i * 1.8, 1.08, z + 3.62, .8, .06, .1, i % 2 ? C.flame : C.rose);
    for (let i = 0; i < 2; i++) box(x, .26 + i * .3, z + 3.8 + i * .3, 5 - i * .8, .28, .6, C.stoneDark);

    // A glowing disco apron turns the finale into a sangeet; the old lamp posts
    // are gone so the seated crowd has a clear view of the stage.
    const danceFloor = [C.rose, C.cyan, C.violet, C.marigold, C.flameHot, C.jasmine, C.leafLight, C.gold];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) {
      box(x - 4.4 + c * 1.1, .06, z + 4.5 + r * 1.1, .86, .06, .86, danceFloor[(r * 9 + c) % danceFloor.length]);
    }

    box(x, 3.5, z - 2.95, 11.6, 4.9, .34, C.charcoal);
    box(x, 5.96, z - 2.7, 11.9, .2, .5, C.goldDark);
    const leds = [C.silk, C.gold, C.leafLight, C.flame, C.cyan, C.violet, C.rose, C.marigold];
    for (let row = 0; row < 4; row++) for (let col = 0; col < 7; col++) {
      box(x - 4.8 + col * 1.6, 1.85 + row * 1.08, z - 2.74, 1.4, .82, .06, leds[(row * 7 + col) % leds.length]);
    }

    box(x, 1.62, z + 1.75, 4.9, 1.12, 1.3, C.wood);
    box(x, 2.22, z + 1.75, 5.25, .13, 1.5, C.goldDark);
    for (const sx of [-1, 1]) {
      cylinder(x + sx * 1.2, 2.32, z + 1.7, .49, .1, C.charcoal, 12);
      cylinder(x + sx * 1.2, 2.39, z + 1.7, .37, .03, C.gold, 12);
      sphere(x + sx * 1.2, 2.43, z + 1.7, .045, C.flame, 5, 4);
    }
    box(x, 2.39, z + 1.68, .55, .14, .55, C.stoneDark);
    for (let i = 0; i < 3; i++) box(x - .2 + i * .2, 2.48, z + 1.68, .05, .06, .1, C.flameHot);

    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const sy = 1.8 + k * 1.08;
        box(x + sx * 4.75, sy, z + 1.15, 1.55, .98, 1.15, C.charcoal);
        cylinder(x + sx * 4.75, sy, z + 1.76, .35, .06, C.stoneDark, 10);
        cylinder(x + sx * 4.75, sy, z + 1.8, .18, .04, C.gold, 10);
      }
    }

    for (const sx of [-1, 1]) {
      cylinder(x + sx * 5.7, 4.55, z - .5, .09, 7, C.goldDark, 6);
      cylinder(x + sx * 5.7, 7.9, z - .5, .13, .16, C.gold, 6);
    }
    box(x, 8, z - .5, 11.7, .2, .2, C.goldDark);
    const beams = [C.flameHot, C.marigold, C.cyan, C.violet, C.jasmine];
    for (let i = 0; i < 5; i++) {
      const lx = x - 4.5 + i * 2.25;
      const lc = beams[i];
      cylinder(lx, 7.55, z - .38, .18, .26, C.charcoal, 8);
      sphere(lx, 7.33, z - .38, .17, lc, 6, 4);
      const spread = (i - 2) * .7;
      quad([lx - .09, 7.2, z - .3], [lx + .09, 7.2, z - .3], [lx + spread + .4, 1.1, z + 3], [lx + spread - .4, 1.1, z + 3], lc, true);
    }
    for (let i = 0; i < 9; i++) sphere(x - 5.6 + i * 1.4, 8.16, z - .5, .12, danceFloor[i % danceFloor.length], 5, 4);

    person(x, z + .55, {
      base: deck, s: .98, face: 0, top: C.charcoal, bottom: C.charcoal,
      accent: C.flame, armsUp: true, headphones: true, skin: C.skinDeep
    });
    // The dancers are rebuilt every frame in their own buffer so the stage never stands still.
    for (let i = 0; i < 30; i++) {
      const cx = x + Math.sin(i * 2.1) * 6.2;
      const cy = 1.8 + ((i * .37) % 1) * 4.8;
      const cz = z + 1.4 + Math.cos(i * 1.7) * 2.8;
      sphere(cx, cy, cz, .035 + (i % 3) * .012, i % 2 ? C.marigold : C.flameHot, 4, 3);
    }
    flowerBed(x - 6.4, z + 4.2, 1.4, C.rose);
    flowerBed(x + 6.4, z + 4.2, 1.4, C.marigold);
  }

  // A traditional sannai melam shares the sangeet stage: nadaswaram and thavil.
  function nadaswaramPlayer(x, z, s = .78, face = 0) {
    person(x, z, {
      base: 1.08, s, face, top: C.cream, bottom: C.ivory, accent: C.gold,
      sash: true, armsForward: true, turban: true, turbanColor: C.marigold, skin: C.skin
    });
    const y0 = 1.08 + 1.12 * s;
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      sphere(x, y0 - t * .2 * s, z + .18 + t * .82 * s, (.03 + t * .08) * s, C.brass, 5, 4);
    }
    sphere(x, y0 - .22 * s, z + 1.04 * s, .17 * s, C.gold, 6, 4);
    for (let i = 0; i < 3; i++) sphere(x, y0 + .12 * s, z + .18 + i * .05, .055 * s, C.goldDark, 4, 3);
  }
  function thavilPlayer(x, z, s = .8, face = 0) {
    person(x, z, {
      base: 1.08, s, face, top: C.cream, bottom: C.marigold, accent: C.gold,
      sash: true, seated: true, skin: C.skinDeep
    });
    cylinder(x, 1.08 + .52 * s, z + .52 * s, .35 * s, .56 * s, C.wood, 10);
    cylinder(x, 1.08 + .8 * s, z + .52 * s, .35 * s, .06 * s, C.cream, 12);
    cylinder(x, 1.08 + .24 * s, z + .52 * s, .35 * s, .06 * s, C.cream, 12);
    for (let k = -2; k <= 2; k++) sphere(x + k * .09 * s, 1.08 + .52 * s, z + .52 * s, .03 * s, C.gold, 4, 3);
  }
  function sannaiMelam(x, z) {
    box(x, .5, z, 3.6, 1.0, 3.2, C.wood);
    box(x, 1.03, z, 3.9, .1, 3.5, C.goldDark);
    garland(x - 1.7, 1.12, z + 1.58, x + 1.7, 1.12, z + 1.58, 16, .2, .09, C.marigold, C.jasmine);
    nadaswaramPlayer(x - .95, z - .18, .78, .06);
    nadaswaramPlayer(x + .12, z + .28, .78, -.05);
    thavilPlayer(x + 1.06, z - .12, .8, 0);
    flowerBed(x - 1.7, z + 1.95, .8, C.rose);
    flowerBed(x + 1.7, z + 1.95, .8, C.marigold);
  }

  function people() {
    person(-1.06, -70.2, {
      s: 1.02, face: .08, female: true, top: C.silk, bottom: C.maroon,
      accent: C.gold, jewelry: true, garland: true, sash: true
    });
    person(1.06, -70.2, {
      s: 1.05, face: -.08, top: C.cream, bottom: C.ivory, accent: C.gold,
      sash: true, turban: true, turbanColor: C.maroon, garland: true
    });
    person(-2.4, -71.5, { s: .92, face: .4, female: true, top: C.saffron, bottom: C.wine, accent: C.gold, jewelry: true });
    person(2.4, -71.5, { s: .95, face: -.4, top: C.ivory, bottom: C.ivory, accent: C.gold, sash: true });
    person(-2.35, -68.6, { s: .52, face: .35, top: C.cream, bottom: C.maroon, accent: C.gold, sash: true });

    person(-4.2, -23.6, { s: .92, face: Math.PI / 2, top: C.cream, bottom: C.ivory, accent: C.gold, sash: true });
    person(4.2, -25.2, { s: .9, face: -Math.PI / 2, female: true, top: C.rose, bottom: C.wine, jewelry: true });
    person(-4.2, -30.4, { s: .94, face: Math.PI / 2, top: C.marigold, bottom: C.cream, accent: C.gold });
    person(4.2, -32.2, { s: .88, face: -Math.PI / 2, female: true, top: C.cyan, bottom: C.maroon, jewelry: true });
    person(-4.2, -37.2, { s: .9, face: Math.PI / 2, female: true, top: C.leafLight, bottom: C.silk, jewelry: true });
    person(4.2, -38.4, { s: .93, face: -Math.PI / 2, top: C.silk, bottom: C.charcoal, accent: C.gold, sash: true });

    person(-4.6, -47.8, { s: .9, face: Math.PI / 2, female: true, top: C.marigold, bottom: C.wine, jewelry: true });
    person(-3.8, -50.6, { s: .86, face: Math.PI / 2, top: C.cream, bottom: C.ivory, sash: true });
    person(4.5, -49.4, { s: .92, face: -Math.PI / 2, female: true, top: C.rose, bottom: C.maroon, jewelry: true });
    person(4, -55.8, { s: .88, face: -Math.PI / 2, top: C.leafLight, bottom: C.cream });
    person(-4.3, -58.8, { s: .9, face: Math.PI / 2, female: true, top: C.cyan, bottom: C.silk, jewelry: true });
    person(3.5, -63.4, { s: .87, face: -Math.PI / 2, top: C.saffron, bottom: C.wine, sash: true });

    person(-4.55, -84.3, { s: .86, seated: true, face: Math.PI / 2, top: C.cream, bottom: C.ivory, sash: true });
    person(-4.55, -87.7, { s: .84, seated: true, face: Math.PI / 2, female: true, top: C.marigold, bottom: C.wine, jewelry: true });
    person(4.55, -84.3, { s: .86, seated: true, face: -Math.PI / 2, female: true, top: C.rose, bottom: C.maroon, jewelry: true });
    person(4.55, -87.7, { s: .84, seated: true, face: -Math.PI / 2, top: C.leafLight, bottom: C.cream });

    person(-3.4, -94.6, { s: .9, face: .35, female: true, top: C.saffron, bottom: C.silk, jewelry: true });
    person(3.6, -95.2, { s: .92, face: -.35, top: C.ivory, bottom: C.ivory, accent: C.gold, sash: true });
    person(-2.9, -109, { s: .88, face: .2, female: true, top: C.rose, bottom: C.wine, jewelry: true });
    person(3.1, -109.6, { s: .9, face: -.2, top: C.cream, bottom: C.charcoal, accent: C.gold, sash: true });

    // The sangeet audience takes the place of the old lamp grid: guests sit on
    // the near ghat steps and on the courtyard banks, all facing the dancers.
    const crowdTops = [C.marigold, C.cream, C.rose, C.cyan, C.saffron, C.leafLight, C.silk];
    const crowdBottoms = [C.wine, C.ivory, C.maroon, C.charcoal, C.leaf, C.silk];
    const seat = (gx, gz, base, k, face = Math.PI) => person(gx, gz, {
      base, s: .8 + (k % 3) * .035, seated: true, face,
      female: k % 2 === 0, armsUp: k % 5 === 0,
      top: crowdTops[k % crowdTops.length], bottom: crowdBottoms[k % crowdBottoms.length],
      accent: k % 3 === 0 ? C.jasmine : C.gold,
      jewelry: k % 2 === 0, sash: k % 4 === 1
    });

    // Foreground: backs of guests on the near ghat steps frame the view.
    [[0, -104.6, .12], [2.2, -104.6, .12], [4.2, -104.6, .12],
     [1, -103.3, .44], [3.4, -103.3, .44]].forEach(([gx, gz, gy], k) => seat(gx, gz, gy, k));

    // Banks beside the tank, two short rows each, angled toward the stage.
    for (const sx of [-1, 1]) for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      const k = row * 3 + col;
      seat(sx * (9.9 + col * 1.3), -113.2 - row * 2.5, 0, k + (sx < 0 ? 1 : 4), Math.PI + sx * .55);
    }

    // The front row sits on the far ghat steps, right at the dancers' feet.
    [[-4.4, -119.4, .12], [-2.2, -119.4, .12], [2.2, -119.4, .12], [4.4, -119.4, .12]]
      .forEach(([gx, gz, gy], k) => seat(gx, gz, gy, k + 2));

    // Friends clap from the stage wings, close to the dancers.
    for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) {
      person(sx * 6.35, -121.9 - k * 1.35, {
        base: 1.08, s: .82, seated: true, face: sx < 0 ? Math.PI / 2 : -Math.PI / 2,
        female: k % 2 === 0, armsUp: k === 0,
        top: crowdTops[(k + 3) % crowdTops.length], bottom: crowdBottoms[(k + 2) % crowdBottoms.length],
        accent: C.gold, jewelry: k % 2 === 0
      });
    }
  }

  /* --------------------------------------------------------------- the world */
  function buildWorld() {
    box(0, -.35, -50, 34, .7, 196, C.stoneDark);
    for (let z = 40; z > -145; z -= 3.2) box(0, .005, z, 10.4, .02, 3.18, C.stone);
    for (let z = 40; z > -145; z -= 12.8) box(0, .018, z + 6.4, 10.5, .03, .32, C.goldDark);
    box(-5.3, .03, -50, .18, .05, 190, C.goldDark);
    box(5.3, .03, -50, .18, .05, 190, C.goldDark);
    for (let i = 0; i < 3; i++) box(0, .06 + i * .13, 17 + i * .9, 13 - i * .7, .14, .9, C.stoneLight);
    for (let i = 0; i < 3; i++) box(0, .06 + i * .13, -42 - i * .9, 13 - i * .7, .14, .9, C.stoneLight);

    gopuram(-10);
    gateway(-13.8);
    hall();

    // Invitation card, framed in gold and wine silk.
    box(0, .55, -27.9, 4.6, 1.1, 1.4, C.stoneDark);
    box(0, 3.0, -27.85, 4.8, 3.55, .35, C.goldDark);
    box(0, 3.0, -27.62, 4.42, 3.2, .12, C.wine);
    cylinder(-2.15, 2.1, -27.6, .09, 2.3, C.gold, 8);
    cylinder(2.15, 2.1, -27.6, .09, 2.3, C.gold, 8);
    garland(-1.9, 4.5, -27.55, 1.9, 4.5, -27.55, 12, .35, .09);
    flowerBed(-2.6, -27.2, 1.1);
    flowerBed(2.6, -27.2, 1.1);

    // Two family scrolls beside the shrine.
    box(0, 3.05, -35.95, 5.8, 3.9, .3, C.stoneDark);
    box(0, 3.05, -35.72, 5.3, 3.5, .08, C.wine);
    for (const sx of [-1, 1]) {
      box(sx * 1.35, 3.05, -35.58, 1.6, 3.0, .1, sx < 0 ? C.silk : C.maroon);
      box(sx * 1.35, 4.6, -35.52, 1.9, .14, .18, C.gold);
      box(sx * 1.35, 1.5, -35.52, 1.9, .14, .18, C.gold);
      for (let i = 0; i < 3; i++) cylinder(sx * 1.35 - .45 + i * .45, 2.9, -35.46, .03, 2.2, C.goldDark, 5);
      garland(sx * 1.35 - .8, 4.55, -35.4, sx * 1.35 + .8, 4.55, -35.4, 9, .28, .08);
    }
    garland(-2.6, 4.7, -35.4, 0, 4.35, -35.4, 10, .3, .08);
    garland(0, 4.35, -35.4, 2.6, 4.7, -35.4, 10, .3, .08);

    // Courtyard muggulu, scattered petals and flower-lined edges.
    rangoli(0, -44.8, 1.45);
    for (let z = -43; z >= -80; z -= 4.8) {
      petals(-4.4, z, .8, z % 3 ? C.rose : C.marigold, 4);
      petals(4.4, z - 1.6, .8, z % 3 ? C.jasmine : C.saffron, 4);
      if (z < -60) { flowerBed(-6.2, z + 2.2, 1.15); flowerBed(6.2, z - 2.2, 1.15); }
    }
    floralArch(-45.6);
    floralArch(-79.2);

    // Only two grand plantain trees remain, flanking the gopuram with a pair of greeting elephants.
    banana(-8.4, -3.1, 2.05);
    banana(8.4, -3.1, 2.05);
    elephant(-4.5, -4.4, { face: .12 });
    elephant(4.5, -4.4, { face: -.12 });
    for (const sx of [-1, 1]) {
      floralColumn(sx * 10.4, -1.0, 1.1);
      flowerBed(sx * 6.9, -1.4, 1.35, sx < 0 ? C.rose : C.marigold);
    }
    garland(-4.4, 5.0, -6.24, 0, 4.42, -6.24, 15, .44, .1, C.marigold, C.jasmine);
    garland(0, 4.42, -6.24, 4.4, 5.0, -6.24, 15, .44, .1, C.marigold, C.jasmine);
    rangoli(0, -2.0, 1.25);

    // Flower-lined processional paths keep the courtyard lush without trees.
    for (let z = 2; z >= -100; z -= 8.4) {
      flowerBed(-6.5, z, 1.05, (Math.round(z) % 2) ? C.marigold : C.rose);
      flowerBed(6.5, z - 2.4, 1.0, (Math.round(z) % 2) ? C.jasmine : C.saffron);
      petals(-3.6, z - 1.2, .9, z % 3 ? C.rose : C.marigold, 4);
      petals(3.6, z - 3.0, .9, z % 3 ? C.jasmine : C.saffron, 4);
    }
    // Flower columns mark the gate, the courtyard arches and the final approach.
    for (const sx of [-1, 1]) {
      floralColumn(sx * 6.7, -45.6, .95);
      floralColumn(sx * 6.7, -79.2, .95);
      floralColumn(sx * 7.4, -118.4, 1.0);
    }

    // Strings of warm bulbs and marigold swags over the courtyard.
    for (let z = -47; z >= -79; z -= 8) {
      for (const sx of [-1, 1]) {
        cylinder(sx * 5.7, 2.2, z, .07, 4.4, C.goldDark, 5);
        sphere(sx * 5.7, 4.45, z, .12, C.gold, 5, 4);
      }
      garland(-5.7, 4.4, z, 0, 3.55, z, 12, .62, .085, C.jasmine, C.flameHot);
      garland(0, 3.55, z, 5.7, 4.4, z, 12, .62, .085, C.jasmine, C.flameHot);
      if (z > -79) {
        garland(-5.7, 4.2, z, -5.7, 4.2, z - 8, 18, 1.05, .1);
        garland(5.7, 4.2, z, 5.7, 4.2, z - 8, 18, 1.05, .1);
      }
    }

    // Photographs from the couple's story, hung in brass frames.
    photoFrame(-2.5, -53, C.silk, 1.1);
    photoFrame(.2, -54.2, C.marigold, 1.28);
    photoFrame(2.7, -53, C.leafLight, 1.05);

    mandapam(-72);
    feast(-86);
    shrine(-94);
    tank(-112);
    people();
    djStage(0, -124.4);

    // A traditional sannai melam joins the sangeet on a side dais.
    sannaiMelam(-9.7, -122.8);
    box(-7.4, .55, -122.8, 1.2, .9, 1.6, C.charcoal);
  }
  buildWorld();

  /* --------------------------------------------------------------- birds */
  // A heart-shaped flock wheels over the gopuram, flapping as a welcome.
  const BIRD_COUNT = 34, BIRD_VERTS = 12;
  const birdPositions = new Float32Array(BIRD_COUNT * BIRD_VERTS * 3);
  const birdNormals = new Float32Array(BIRD_COUNT * BIRD_VERTS * 3);
  const birdColors = new Float32Array(BIRD_COUNT * BIRD_VERTS * 3);
  const flock = [];
  for (let i = 0; i < BIRD_COUNT; i++) {
    const t = i / BIRD_COUNT * Math.PI * 2;
    flock.push({
      hx: 16 * Math.pow(Math.sin(t), 3),
      hy: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t),
      phase: i * 1.73,
      speed: .82 + (i % 4) * .05,
      warm: i % 6 === 0
    });
    const base = flock[i].warm ? C.gold : C.jasmine;
    const tip = flock[i].warm ? C.rose : (i % 3 === 0 ? C.rose : C.goldDark);
    const cols = [base, base, base, base, base, base, base, base, tip, base, base, tip];
    for (let v = 0; v < BIRD_VERTS; v++) {
      const o = (i * BIRD_VERTS + v) * 3;
      birdNormals[o] = 0; birdNormals[o + 1] = 0; birdNormals[o + 2] = 1;
      // Push the plumage past the warm key light so the flock reads against the sky.
      birdColors[o] = cols[v][0] * 1.55; birdColors[o + 1] = cols[v][1] * 1.5; birdColors[o + 2] = cols[v][2] * 1.4;
    }
  }
  const birdPosBuffer = gl.createBuffer();
  const birdNormalBuffer = gl.createBuffer();
  const birdColorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, birdPosBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, birdPositions.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, birdNormalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, birdNormals, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, birdColorBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, birdColors, gl.STATIC_DRAW);
  function updateBirds(time) {
    const k = .4, cx0 = 2.5, cy0 = 13.2, cz0 = 8;
    for (let i = 0; i < BIRD_COUNT; i++) {
      const b = flock[i];
      const drift = reduced ? 0 : 1;
      const cx = cx0 + b.hx * k + Math.sin(time * .8 + b.phase) * .18 * drift;
      const cy = cy0 + b.hy * k + Math.cos(time * .7 + b.phase) * .16 * drift;
      const cz = cz0 + Math.sin(time * .6 + b.phase * .7) * .5 * drift;
      const flap = reduced ? .12 : Math.sin(time * 7 * b.speed + b.phase) * .5;
      const F = [cx, cy + .02, cz + .34], Bk = [cx, cy + .02, cz - .36];
      const Lm = [cx - .12, cy + .05, cz], Rm = [cx + .12, cy + .05, cz];
      const Lw = [cx - .85, cy + flap, cz], Rw = [cx + .85, cy + flap * .85, cz];
      const verts = [F, Lm, Rm, Bk, Rm, Lm, F, Bk, Lw, F, Bk, Rw];
      const base = i * BIRD_VERTS * 3;
      for (let v = 0; v < BIRD_VERTS; v++) {
        const o = base + v * 3;
        birdPositions[o] = verts[v][0]; birdPositions[o + 1] = verts[v][1]; birdPositions[o + 2] = verts[v][2];
      }
    }
  }

  /* -------------------------------------------------------------- dancers */
  // The sangeet dancers are rebuilt in their own buffer every frame, so the
  // stage keeps moving instead of standing in a single frozen pose.
  const DANCER_CAP = 9000, DANCER_COUNT = 7;
  const dancerPositions = new Float32Array(DANCER_CAP * 3);
  const dancerNormals = new Float32Array(DANCER_CAP * 3);
  const dancerColors = new Float32Array(DANCER_CAP * 3);
  let dancerVerts = 0;

  function dPush(p, n, color) {
    if (dancerVerts >= DANCER_CAP) return;
    const o = dancerVerts * 3;
    dancerPositions[o] = p[0]; dancerPositions[o + 1] = p[1]; dancerPositions[o + 2] = p[2];
    dancerNormals[o] = n[0]; dancerNormals[o + 1] = n[1]; dancerNormals[o + 2] = n[2];
    dancerColors[o] = color[0]; dancerColors[o + 1] = color[1]; dancerColors[o + 2] = color[2];
    dancerVerts++;
  }
  function dQuadN(a, b, c, d, na, nb, nc, nd, color) {
    dPush(a, na, color); dPush(b, nb, color); dPush(c, nc, color);
    dPush(a, na, color); dPush(c, nc, color); dPush(d, nd, color);
  }
  function dSphere(x, y, z, r, color, seg = 6, rings = 4) {
    const pt = (p, az) => [x + r * Math.sin(p) * Math.cos(az), y + r * Math.cos(p), z + r * Math.sin(p) * Math.sin(az)];
    const nr = (p, az) => [Math.sin(p) * Math.cos(az), Math.cos(p), Math.sin(p) * Math.sin(az)];
    for (let i = 0; i < rings; i++) {
      const p0 = Math.PI * i / rings, p1 = Math.PI * (i + 1) / rings;
      for (let j = 0; j < seg; j++) {
        const a0 = j * Math.PI * 2 / seg, a1 = (j + 1) * Math.PI * 2 / seg;
        const A = pt(p0, a0), B = pt(p0, a1), D = pt(p1, a0), E = pt(p1, a1);
        dPush(A, nr(p0, a0), color); dPush(B, nr(p0, a1), color); dPush(E, nr(p1, a1), color);
        dPush(A, nr(p0, a0), color); dPush(E, nr(p1, a1), color); dPush(D, nr(p1, a0), color);
      }
    }
  }
  function dRod(a, b, r, color, sides = 5) {
    const axis = normalize([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    const ref = Math.abs(axis[1]) > .92 ? [1, 0, 0] : [0, 1, 0];
    const u = normalize(cross(axis, ref));
    const v = cross(axis, u);
    for (let i = 0; i < sides; i++) {
      const a0 = i * Math.PI * 2 / sides, a1 = (i + 1) * Math.PI * 2 / sides;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const n0 = [u[0] * c0 + v[0] * s0, u[1] * c0 + v[1] * s0, u[2] * c0 + v[2] * s0];
      const n1 = [u[0] * c1 + v[0] * s1, u[1] * c1 + v[1] * s1, u[2] * c1 + v[2] * s1];
      const p0 = [a[0] + n0[0] * r, a[1] + n0[1] * r, a[2] + n0[2] * r];
      const p1 = [a[0] + n1[0] * r, a[1] + n1[1] * r, a[2] + n1[2] * r];
      const p2 = [b[0] + n1[0] * r, b[1] + n1[1] * r, b[2] + n1[2] * r];
      const p3 = [b[0] + n0[0] * r, b[1] + n0[1] * r, b[2] + n0[2] * r];
      dQuadN(p0, p1, p2, p3, n0, n1, n1, n0, color);
    }
  }
  const dancerSpots = [[-4.7, .25], [-3.2, .65], [-1.6, .05], [0, .6], [1.6, .05], [3.2, .65], [4.7, .25]];
  const dancerTops = [C.silk, C.leafLight, C.rose, C.cyan, C.marigold, C.cream, C.saffron];
  const dancerBottoms = [C.maroon, C.wine, C.leaf, C.charcoal, C.maroon, C.silk, C.wine];
  function buildDancers(time) {
    if (reduced && dancerVerts) return;
    dancerVerts = 0;
    const beat = reduced ? 0 : time * 3.1;
    for (let i = 0; i < DANCER_COUNT; i++) {
      const phase = i * 1.27;
      const step = Math.sin(beat + phase);
      const bob = Math.abs(Math.sin(beat + phase)) * .085;
      const sway = Math.sin(beat * .5 + phase) * .24;
      const face = -.16 + Math.sin(beat * .32 + phase) * .48;
      const cosF = Math.cos(face), sinF = Math.sin(face);
      const scale = .92 + (i % 3) * .05;
      const x = dancerSpots[i][0] + (i % 3 === 0 ? sway : 0);
      const z = -122.15 + dancerSpots[i][1] * .55 + (i % 2 ? Math.cos(beat + phase) * .1 : 0);
      const base = 1.08 + bob;
      const wx = (dx, dz) => x + (dx * cosF + dz * sinF);
      const wz = (dx, dz) => z + (-dx * sinF + dz * cosF);
      const skin = i % 5 === 0 ? C.skinDeep : C.skin;
      const top = dancerTops[i % dancerTops.length];
      const bottom = dancerBottoms[i % dancerBottoms.length];
      const female = i % 2 === 0;
      const hipY = base + .64 * scale, shoulderY = base + 1.22 * scale, headY = base + 1.5 * scale;

      if (female) {
        dRod([wx(0, 0), hipY, wz(0, 0)], [wx(0, 0), base + .08, wz(0, 0)], .2 * scale, bottom, 6);
        dRod([wx(0, 0), hipY, wz(0, 0)], [wx(0, 0), hipY + .05, wz(0, 0)], .205 * scale, C.gold, 6);
      } else {
        for (const side of [-1, 1]) {
          const knee = [wx(side * .11, .04), base + .34 * scale, wz(side * .11, .04)];
          const footZ = .1 + (side > 0 ? step : -step) * .09;
          const foot = [wx(side * .15, footZ), base + .04, wz(side * .15, footZ)];
          dRod([wx(side * .1, 0), hipY, wz(side * .1, 0)], knee, .07 * scale, bottom, 5);
          dRod(knee, foot, .055 * scale, bottom, 5);
        }
      }
      dRod([wx(0, 0), hipY, wz(0, 0)], [wx(0, 0), shoulderY, wz(0, 0)], .175 * scale, top, 6);
      dRod([wx(0, 0), hipY + .02, wz(0, 0)], [wx(0, 0), hipY + .08, wz(0, 0)], .18 * scale, C.gold, 6);
      dRod([wx(0, 0), shoulderY - .02, wz(0, 0)], [wx(0, 0), headY - .08 * scale, wz(0, 0)], .07 * scale, skin, 5);

      for (const side of [-1, 1]) {
        const wave = Math.sin(beat * 1.12 + phase + (side > 0 ? 0 : Math.PI));
        const armUp = i % 3 === 0 || (i % 3 === 1 && side === 1);
        const shoulder = [wx(side * .22, 0), shoulderY - .03 * scale, wz(side * .22, 0)];
        let elbow, hand;
        if (armUp) {
          elbow = [shoulder[0] + side * .23 * scale, shoulder[1] + .25 * scale + wave * .05, shoulder[2] + .04 * scale];
          hand = [elbow[0] + side * .09 * scale, elbow[1] + .34 * scale + wave * .12, elbow[2] + .07 * scale];
        } else {
          elbow = [shoulder[0] + side * .3 * scale, shoulder[1] - .18 * scale + wave * .05, shoulder[2] + .17 * scale];
          hand = [elbow[0] + side * .22 * scale, elbow[1] - .06 * scale + wave * .2, elbow[2] + .2 * scale];
        }
        dRod(shoulder, elbow, .055 * scale, female ? skin : top, 5);
        dRod(elbow, hand, .048 * scale, skin, 5);
        dSphere(hand[0], hand[1], hand[2], .06 * scale, skin, 5, 3);
      }

      dSphere(wx(0, 0), headY, wz(0, 0), .145 * scale, skin, 6, 4);
      dSphere(wx(0, -.04), headY + .05 * scale, wz(0, -.04), .148 * scale, C.hair, 6, 3);
      if (female) dSphere(wx(0, -.15), headY - .06 * scale, wz(0, -.15), .1 * scale, C.hair, 5, 3);
    }
  }
  const dancerPosBuffer = gl.createBuffer();
  const dancerNormalBuffer = gl.createBuffer();
  const dancerColorBuffer = gl.createBuffer();
  for (const buffer of [dancerPosBuffer, dancerNormalBuffer, dancerColorBuffer]) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, DANCER_CAP * 3 * 4, gl.DYNAMIC_DRAW);
  }

  /* ------------------------------------------------------------ text panels */
  const panels = [];
  function panelTexture(w, h, draw) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    draw(ctx, w, h);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  function addPanel(tex, cx, cy, cz, w, h) {
    const hw = w / 2, hh = h / 2;
    const verts = new Float32Array([
      cx - hw, cy - hh, cz, 0, 0, cx + hw, cy - hh, cz, 1, 0, cx + hw, cy + hh, cz, 1, 1,
      cx - hw, cy - hh, cz, 0, 0, cx + hw, cy + hh, cz, 1, 1, cx - hw, cy + hh, cz, 0, 1
    ]);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    panels.push({ tex, buffer, count: 6 });
  }
  function cornerFlourish(ctx, x, y, sx, sy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy);
    ctx.strokeStyle = 'rgba(231,185,101,.85)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI / 2); ctx.stroke();
    ctx.fillStyle = 'rgba(239,160,70,.9)'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  const inviteTex = panelTexture(900, 640, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#61192b'); g.addColorStop(.55, '#390c17'); g.addColorStop(1, '#21050c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const rg = ctx.createRadialGradient(w * .5, h * .32, 20, w * .5, h * .32, w * .7);
    rg.addColorStop(0, 'rgba(255,196,110,.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8bb67'; ctx.lineWidth = 6; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(232,187,103,.4)'; ctx.lineWidth = 1.5; ctx.strokeRect(34, 34, w - 68, h - 68);
    cornerFlourish(ctx, 46, 46, 1, 1); cornerFlourish(ctx, w - 46, 46, -1, 1);
    cornerFlourish(ctx, 46, h - 46, 1, -1); cornerFlourish(ctx, w - 46, h - 46, -1, -1);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9c47d'; ctx.font = '600 18px Arial'; ctx.letterSpacing = '5px';
    ctx.fillText('AN ANDHRA WEDDING INVITATION', w / 2, 94); ctx.letterSpacing = '0px';
    ctx.strokeStyle = 'rgba(232,187,103,.45)'; ctx.beginPath(); ctx.moveTo(w / 2 - 150, 112); ctx.lineTo(w / 2 + 150, 112); ctx.stroke();
    ctx.fillStyle = '#fdf4e3'; ctx.font = '600 80px Georgia'; ctx.fillText('VIKRAM', w / 2, 226);
    ctx.fillStyle = '#e8b95f'; ctx.font = 'italic 52px Georgia'; ctx.fillText('&', w / 2, 288);
    ctx.fillStyle = '#fdf4e3'; ctx.font = '600 80px Georgia'; ctx.fillText('NILA', w / 2, 366);
    ctx.fillStyle = '#e9d5b7'; ctx.font = '23px Georgia'; ctx.fillText('invite you to celebrate their wedding', w / 2, 436);
    ctx.fillStyle = '#f1c877'; ctx.font = '600 31px Georgia'; ctx.fillText('12 · FEBRUARY · 2027', w / 2, 494);
    ctx.fillStyle = '#d8c1a1'; ctx.font = '17px Arial'; ctx.letterSpacing = '2px';
    ctx.fillText('KALYANA MANDAPAM  ·  VIJAYAWADA', w / 2, 534); ctx.letterSpacing = '0px';
    ctx.fillStyle = '#c9a97a'; ctx.font = 'italic 18px Georgia';
    ctx.fillText('with the blessings of our families', w / 2, 588);
  });
  const replyTex = panelTexture(820, 660, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#4a1120'); g.addColorStop(.6, '#2a0710'); g.addColorStop(1, '#1c050b');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#e8bb67'; ctx.lineWidth = 5; ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(232,187,103,.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e9c47d'; ctx.font = '600 17px Arial'; ctx.letterSpacing = '4px';
    ctx.fillText('YOUR REPLY', w / 2, 88); ctx.letterSpacing = '0px';
    ctx.fillStyle = '#fdf4e3'; ctx.font = '600 44px Georgia'; ctx.fillText('Vikram & Nila', w / 2, 162);
    ctx.fillStyle = '#e5d0b0'; ctx.font = '19px Georgia'; ctx.fillText('12 February 2027  ·  Vijayawada', w / 2, 204);
    ctx.strokeStyle = 'rgba(232,187,103,.4)'; ctx.beginPath(); ctx.moveTo(w / 2 - 120, 232); ctx.lineTo(w / 2 + 120, 232); ctx.stroke();
    ctx.fillStyle = '#e9d5b7'; ctx.font = '22px Georgia'; ctx.fillText('Will you join us?', w / 2, 288);
    ctx.fillStyle = '#ecbe6c'; ctx.fillRect(78, 324, 300, 68);
    ctx.fillStyle = '#2a0a12'; ctx.font = '600 19px Arial'; ctx.fillText('Joyfully attend', 228, 365);
    ctx.strokeStyle = '#c99a52'; ctx.lineWidth = 2; ctx.strokeRect(438, 324, 300, 68);
    ctx.fillStyle = '#f1e2c7'; ctx.font = '20px Arial'; ctx.fillText('Regretfully miss', 588, 365);
    ctx.fillStyle = '#d8b878'; ctx.font = '15px Arial'; ctx.letterSpacing = '3px';
    ctx.fillText('A DEEPAM FOR EVERY GUEST', w / 2, 452); ctx.letterSpacing = '0px';
    for (let i = 0; i < 7; i++) {
      const x = 160 + i * 84;
      ctx.fillStyle = '#7c2f1c'; ctx.beginPath(); ctx.ellipse(x, 500, 24, 11, 0, 0, Math.PI * 2); ctx.fill();
      if (i < 3) { ctx.fillStyle = '#ffdba0'; ctx.beginPath(); ctx.ellipse(x, 480, 7, 17, 0, 0, Math.PI * 2); ctx.fill(); }
    }
    ctx.fillStyle = '#d9c1a2'; ctx.font = '18px Georgia'; ctx.fillText('Kindly reply by 10 January 2027', w / 2, 562);
    ctx.fillStyle = '#c9a97a'; ctx.font = 'italic 17px Georgia'; ctx.fillText('With love, from Andhra Pradesh', w / 2, 606);
  });
  addPanel(inviteTex, 0, 2.98, -27.5, 3.95, 2.8);
  addPanel(replyTex, 0, 3.02, -94.15, 4.55, 3.65);

  /* ----------------------------------------------------------- GPU hand-off */
  const positionBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);
  const normalBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, normalBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);
  const colorBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors), gl.STATIC_DRAW);
  const loc = {
    position: gl.getAttribLocation(program, 'aPosition'),
    normal: gl.getAttribLocation(program, 'aNormal'),
    color: gl.getAttribLocation(program, 'aColor'),
    projection: gl.getUniformLocation(program, 'uProjection'),
    view: gl.getUniformLocation(program, 'uView'),
    ambient: gl.getUniformLocation(program, 'uAmbient'),
    keyColor: gl.getUniformLocation(program, 'uKeyColor'),
    sunDir: gl.getUniformLocation(program, 'uSunDir'),
    fogColor: gl.getUniformLocation(program, 'uFogColor'),
    flash: gl.getUniformLocation(program, 'uFlash'),
    eye: gl.getUniformLocation(program, 'uEye'),
    lightPos: gl.getUniformLocation(program, 'uLightPos[0]'),
    lightColor: gl.getUniformLocation(program, 'uLightColor[0]')
  };
  function attrib(buffer, location) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, 3, gl.FLOAT, false, 0, 0);
  }
  attrib(positionBuffer, loc.position);
  attrib(normalBuffer, loc.normal);
  attrib(colorBuffer, loc.color);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.CULL_FACE);
  gl.clearColor(0, 0, 0, 0);
  const textLoc = {
    position: gl.getAttribLocation(textProgram, 'aPosition'),
    uv: gl.getAttribLocation(textProgram, 'aUv'),
    projection: gl.getUniformLocation(textProgram, 'uProjection'),
    view: gl.getUniformLocation(textProgram, 'uView'),
    texture: gl.getUniformLocation(textProgram, 'uTexture')
  };

  /* -------------------------------------------------------------- the camera */
  const path = [
    { eye: [15, 13, 33], look: [-1, 8, -4], fov: 52, roll: -2 },       // 0 · invitation
    { eye: [5.5, 4.4, 14], look: [-1.5, 9.5, -8], fov: 56, roll: 2.5 }, // 1 · gopuram
    { eye: [0.6, 2.25, -3.5], look: [0.4, 1.0, -15.5], fov: 52, roll: 1.5 }, // 2 · threshold
    { eye: [-0.4, 2.7, -16], look: [3.4, 2.8, -29], fov: 47, roll: 1.8 }, // 3 · pillar hall
    { eye: [1.0, 2.5, -21.5], look: [-1.2, 2.55, -27], fov: 43, roll: 0 },  // 4 · invitation
    { eye: [3.8, 2.7, -30.5], look: [-2.0, 2.45, -35], fov: 46, roll: -2 }, // 5 · families
    { eye: [-4.6, 2.9, -44.5], look: [2.8, 2.3, -52], fov: 52, roll: 1.2 }, // 6 · story
    { eye: [.4, 2.1, -65.5], look: [0, 1.1, -72.5], fov: 46, roll: 0 },     // 7 · muhurtham
    { eye: [5.8, 3.2, -76.5], look: [-1.2, 2.0, -86], fov: 50, roll: -2.2 },// 8 · celebrations
    { eye: [7.5, 15, -56], look: [0, .5, -88], fov: 54, roll: 3 },          // 9 · venue crane
    { eye: [0, 6.4, -79.5], look: [0, 1.4, -86.5], fov: 44, roll: 0 },      // 10 · feast
    { eye: [4.6, 2.8, -88], look: [0, 2.9, -94.2], fov: 47, roll: -1.2 },   // 11 · reply
    { eye: [7.8, 6.4, -98.5], look: [0, 1.4, -115], fov: 55, roll: 1.2 },    // 12 · blessings
    { eye: [4.4, 7.4, -97.6], look: [-.6, 1.6, -119], fov: 60, roll: -1.2 }  // 13 · finale
  ];
  const themes = [
    'radial-gradient(120% 90% at 78% 6%, #ffd39a 0%, #ef9a63 16%, #a34554 43%, #3a1733 74%, #120814 100%)',
    'radial-gradient(105% 85% at 72% 8%, #f7c084 0%, #ce7455 22%, #6b2c44 56%, #1b0b1e 100%)',
    'radial-gradient(95% 78% at 70% 10%, #e7a074 0%, #98485b 26%, #3c1e44 62%, #0d0714 100%)',
    'radial-gradient(90% 76% at 71% 12%, #6b8fa6 0%, #34496b 24%, #221a36 58%, #07070e 100%)'
  ];
  const lightData = [
    { p: [0, 3.2, -24], c: [1.0, .62, .26], k: 1.05 },
    { p: [-5.1, 1.4, -49], c: [1.0, .52, .18], k: .85 },
    { p: [5.1, 1.4, -59], c: [1.0, .52, .18], k: .85 },
    { p: [0, 1.5, -72], c: [1.0, .44, .12], k: 1.3 },
    { p: [0, 1.5, -86], c: [1.0, .56, .22], k: .9 },
    { p: [0, 2.9, -94], c: [1.0, .60, .24], k: 1.0 },
    { p: [0, 1.6, -108], c: [1.0, .56, .22], k: 1.25 },
    { p: [0, 6.6, -124.2], c: [1.0, .3, .72], k: 0 },
    { p: [0, 1.5, -121.4], c: [.35, .72, 1.0], k: 0 }
  ];
  const lightPos = new Float32Array(27);
  const lightCol = new Float32Array(27);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let progress = 0, smoothed = 0, lastTime = 0, lastTheme = -1, flash = 0, nightValue = -1;
  let pointerX = 0, pointerY = 0, targetX = 0, targetY = 0;
  window.addEventListener('pointermove', event => {
    targetX = event.clientX / window.innerWidth - .5;
    targetY = event.clientY / window.innerHeight - .5;
  }, { passive: true });
  window.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; });

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  function perspective(fov, aspect, near, far) {
    const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  }
  function normalize(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function subtract(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function viewMatrix(eye, center, roll = 0) {
    const z = normalize(subtract(eye, center));
    const x0 = normalize(cross([0, 1, 0], z));
    const y0 = cross(z, x0);
    const c = Math.cos(roll), s = Math.sin(roll);
    const x = [x0[0] * c + y0[0] * s, x0[1] * c + y0[1] * s, x0[2] * c + y0[2] * s];
    const y = [y0[0] * c - x0[0] * s, y0[1] * c - x0[1] * s, y0[2] * c - x0[2] * s];
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -x[0] * eye[0] - x[1] * eye[1] - x[2] * eye[2],
      -y[0] * eye[0] - y[1] * eye[1] - y[2] * eye[2],
      -z[0] * eye[0] - z[1] * eye[1] - z[2] * eye[2], 1
    ]);
  }
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  function frame(now) {
    const delta = Math.min(.05, (now - lastTime) / 1000 || .016);
    lastTime = now;
    const time = now * .001;
    const ease = reduced ? 12 : 5.2;
    smoothed += (progress - smoothed) * (1 - Math.exp(-delta * ease));
    pointerX += (targetX - pointerX) * (1 - Math.exp(-delta * 3));
    pointerY += (targetY - pointerY) * (1 - Math.exp(-delta * 3));

    const idx = Math.min(path.length - 2, Math.floor(smoothed));
    const t = smoothed - idx, e = t * t * (3 - 2 * t), a = path[idx], b = path[idx + 1];
    const eye = mix3(a.eye, b.eye, e);
    const look = mix3(a.look, b.look, e);
    const fov = (a.fov + (b.fov - a.fov) * e) * Math.PI / 180;
    let roll = (a.roll + (b.roll - a.roll) * e) * Math.PI / 180;
    if (!reduced) {
      const swayX = Math.sin(time * .21) * .22, swayY = Math.cos(time * .17) * .1;
      eye[0] += swayX + pointerX * 1.1; eye[1] += swayY - pointerY * .5;
      look[0] += swayX * .35 + pointerX * .5; look[1] += swayY * .4 - pointerY * .25;
      roll += Math.sin(time * .13) * .004;
    }

    const ratio = Math.min(window.devicePixelRatio || 1, 1.75);
    const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
    const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height; }

    const night = clamp((smoothed - 5.4) / 5.8, 0, 1);
    const theme = smoothed < 2.2 ? 0 : smoothed < 6.4 ? 1 : smoothed < 9.6 ? 2 : 3;
    if (theme !== lastTheme) {
      canvas.parentElement.style.background = themes[theme];
      lastTheme = theme;
    }
    if (Math.abs(night - nightValue) > .01) {
      nightValue = night;
      document.documentElement.style.setProperty('--night', night.toFixed(3));
    }

    gl.viewport(0, 0, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const ambient = mix3([.38, .31, .27], [.16, .19, .28], night);
    const key = mix3([.62, .38, .20], [.14, .20, .36], night);
    const fog = mix3([.30, .19, .22], [.045, .062, .12], night);
    flash = Math.max(0, flash - delta * 2.4);
    const flashValue = flash * (0.7 + 0.3 * Math.sin(now * .06));

    for (let i = 0; i < lightData.length; i++) {
      const light = lightData[i];
      const flicker = .8 + .14 * Math.sin(time * 3.1 + i * 1.7) + .06 * Math.sin(time * 7.7 + i * 3.1);
      lightPos[i * 3] = light.p[0];
      lightPos[i * 3 + 1] = light.p[1];
      lightPos[i * 3 + 2] = light.p[2];
      lightCol[i * 3] = light.c[0] * light.k * flicker;
      lightCol[i * 3 + 1] = light.c[1] * light.k * flicker;
      lightCol[i * 3 + 2] = light.c[2] * light.k * flicker;
    }

    const djGlow = clamp((smoothed - 11.2) / 1.8, 0, 1);
    if (djGlow > 0) {
      const pulse = .72 + .28 * Math.sin(time * 6.4);
      const hue = .5 + .5 * Math.sin(time * .75);
      const danceLights = [
        mix3([1, .2, .62], [.24, .7, 1], hue),
        mix3([1, .68, .18], [.7, .3, 1], 1 - hue)
      ];
      for (let k = 0; k < 2; k++) {
        const i = 7 + k, c = danceLights[k];
        lightPos[i * 3] = lightData[i].p[0] + Math.sin(time * 1.7 + k * 2) * .6;
        lightPos[i * 3 + 1] = lightData[i].p[1] + Math.sin(time * 1.1 + k) * .3;
        lightPos[i * 3 + 2] = lightData[i].p[2];
        lightCol[i * 3] = c[0] * djGlow * 1.7 * pulse;
        lightCol[i * 3 + 1] = c[1] * djGlow * 1.7 * pulse;
        lightCol[i * 3 + 2] = c[2] * djGlow * 1.7 * pulse;
      }
    }

    // Tall phone screens get a wider vertical field so the gopuram and stage stay framed.
    const aspect = width / height;
    const projFov = aspect < .9 ? Math.min(fov * 1.45, 76 * Math.PI / 180) : fov;
    const projection = perspective(projFov, aspect, .1, 220);
    const view = viewMatrix(eye, look, roll);
    gl.useProgram(program);
    attrib(positionBuffer, loc.position);
    attrib(normalBuffer, loc.normal);
    attrib(colorBuffer, loc.color);
    gl.uniform3fv(loc.ambient, ambient);
    gl.uniform3fv(loc.keyColor, key);
    gl.uniform3fv(loc.sunDir, normalize([.35, .58, .55]));
    gl.uniform3fv(loc.fogColor, fog);
    gl.uniform3fv(loc.flash, [flashValue * .55, flashValue * .6, flashValue * .85]);
    gl.uniform3fv(loc.eye, eye);
    gl.uniform3fv(loc.lightPos, lightPos);
    gl.uniform3fv(loc.lightColor, lightCol);
    gl.uniformMatrix4fv(loc.projection, false, projection);
    gl.uniformMatrix4fv(loc.view, false, view);
    gl.drawArrays(gl.TRIANGLES, 0, positions.length / 3);

    // The heart-shaped flock is rebuilt every frame, so it gets its own draw call.
    updateBirds(time);
    gl.bindBuffer(gl.ARRAY_BUFFER, birdPosBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, birdPositions, gl.DYNAMIC_DRAW);
    attrib(birdPosBuffer, loc.position);
    attrib(birdNormalBuffer, loc.normal);
    attrib(birdColorBuffer, loc.color);
    gl.drawArrays(gl.TRIANGLES, 0, BIRD_COUNT * BIRD_VERTS);

    // The sangeet dancers are rebuilt every frame so the stage keeps moving.
    buildDancers(time);
    if (dancerVerts) {
      gl.bindBuffer(gl.ARRAY_BUFFER, dancerPosBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, dancerPositions.subarray(0, dancerVerts * 3), gl.DYNAMIC_DRAW);
      attrib(dancerPosBuffer, loc.position);
      gl.bindBuffer(gl.ARRAY_BUFFER, dancerNormalBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, dancerNormals.subarray(0, dancerVerts * 3), gl.DYNAMIC_DRAW);
      attrib(dancerNormalBuffer, loc.normal);
      gl.bindBuffer(gl.ARRAY_BUFFER, dancerColorBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, dancerColors.subarray(0, dancerVerts * 3), gl.DYNAMIC_DRAW);
      attrib(dancerColorBuffer, loc.color);
      gl.drawArrays(gl.TRIANGLES, 0, dancerVerts);
    }

    gl.useProgram(textProgram);
    gl.uniformMatrix4fv(textLoc.projection, false, projection);
    gl.uniformMatrix4fv(textLoc.view, false, view);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(textLoc.texture, 0);
    for (const panel of panels) {
      gl.bindBuffer(gl.ARRAY_BUFFER, panel.buffer);
      gl.enableVertexAttribArray(textLoc.position);
      gl.vertexAttribPointer(textLoc.position, 3, gl.FLOAT, false, 20, 0);
      gl.enableVertexAttribArray(textLoc.uv);
      gl.vertexAttribPointer(textLoc.uv, 2, gl.FLOAT, false, 20, 12);
      gl.bindTexture(gl.TEXTURE_2D, panel.tex);
      gl.drawArrays(gl.TRIANGLES, 0, panel.count);
    }
    requestAnimationFrame(frame);
  }

  window.templeJourneyScene = {
    setProgress(value) { progress = clamp(value, 0, path.length - 1); },
    flash(power = 1) { flash = Math.max(flash, clamp(power, 0, 1.4)); }
  };
  requestAnimationFrame(frame);
})();
