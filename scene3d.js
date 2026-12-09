(() => {
  const canvas = document.querySelector('#worldCanvas');
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, powerPreference: 'high-performance' });
  if (!gl) {
    document.body.classList.add('no-webgl');
    return;
  }

  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec3 aColor;
    uniform mat4 uProjection;
    uniform mat4 uView;
    varying vec3 vNormal;
    varying vec3 vColor;
    void main() {
      vNormal = mat3(uView) * aNormal;
      vColor = aColor;
      gl_Position = uProjection * uView * vec4(aPosition, 1.0);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    uniform vec3 uAmbient;
    varying vec3 vNormal;
    varying vec3 vColor;
    void main() {
      vec3 n = normalize(vNormal);
      vec3 sun = normalize(vec3(-0.35, 0.82, 0.42));
      float diffuse = max(dot(n, sun), 0.0);
      float light = 0.38 + diffuse * 0.72;
      gl_FragColor = vec4(vColor * (uAmbient + light), 1.0);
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
  const textVertex=`attribute vec3 aPosition;attribute vec2 aUv;uniform mat4 uProjection;uniform mat4 uView;varying vec2 vUv;void main(){vUv=aUv;gl_Position=uProjection*uView*vec4(aPosition,1.0);}`;
  const textFragment=`precision mediump float;uniform sampler2D uTexture;varying vec2 vUv;void main(){gl_FragColor=texture2D(uTexture,vUv);}`;
  const textProgram=gl.createProgram();gl.attachShader(textProgram,compile(gl.VERTEX_SHADER,textVertex));gl.attachShader(textProgram,compile(gl.FRAGMENT_SHADER,textFragment));gl.linkProgram(textProgram);
  if(!gl.getProgramParameter(textProgram,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(textProgram));

  const positions = [], normals = [], colors = [];
  const C = {
    stone: [.38,.30,.22], lightStone: [.62,.48,.31], darkStone: [.19,.15,.12], gold: [.8,.54,.2],
    floor: [.32,.27,.22], tile: [.52,.43,.32], wood: [.25,.10,.07], silk: [.48,.07,.12],
    leaf: [.13,.32,.16], green: [.20,.40,.18], water: [.035,.12,.18], flame: [1,.55,.13], ivory: [.82,.74,.57]
  };
  const pushVertex = (p, n, color) => { positions.push(...p); normals.push(...n); colors.push(...color); };
  function face(a,b,c,d,n,color) { pushVertex(a,n,color);pushVertex(b,n,color);pushVertex(c,n,color);pushVertex(a,n,color);pushVertex(c,n,color);pushVertex(d,n,color); }
  function box(x,y,z,sx,sy,sz,color) {
    const x0=x-sx/2,x1=x+sx/2,y0=y-sy/2,y1=y+sy/2,z0=z-sz/2,z1=z+sz/2;
    face([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1],color);
    face([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1],color);
    face([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],[-1,0,0],color);
    face([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[1,0,0],color);
    face([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],[0,1,0],color);
    face([x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[0,-1,0],color);
  }
  function cylinder(x,y,z,r,h,color,sides=12) {
    const bottom=y-h/2,top=y+h/2;
    for(let i=0;i<sides;i++){
      const a=i*Math.PI*2/sides,b=(i+1)*Math.PI*2/sides;
      const p0=[x+Math.cos(a)*r,bottom,z+Math.sin(a)*r],p1=[x+Math.cos(b)*r,bottom,z+Math.sin(b)*r];
      const p2=[p1[0],top,p1[2]],p3=[p0[0],top,p0[2]];
      const n0=[Math.cos(a),0,Math.sin(a)],n1=[Math.cos(b),0,Math.sin(b)];
      pushVertex(p0,n0,color);pushVertex(p1,n1,color);pushVertex(p2,n1,color);pushVertex(p0,n0,color);pushVertex(p2,n1,color);pushVertex(p3,n0,color);
      pushVertex([x,bottom,z],[0,-1,0],color);pushVertex(p1,[0,-1,0],color);pushVertex(p0,[0,-1,0],color);
      pushVertex([x,top,z],[0,1,0],color);pushVertex(p3,[0,1,0],color);pushVertex(p2,[0,1,0],color);
    }
  }
  function sphere(x,y,z,r,color) {
    const v=[[0,1,0],[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,-1,0]];
    const tris=[[0,1,2],[0,2,3],[0,3,4],[0,4,1],[5,2,1],[5,3,2],[5,4,3],[5,1,4]];
    for(const t of tris){for(const i of t){const n=v[i];pushVertex([x+n[0]*r,y+n[1]*r,z+n[2]*r],n,color)}}
  }
  function triangle(a,b,c,color){
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;const norm=n.map(x=>x/l);
    pushVertex(a,norm,color);pushVertex(b,norm,color);pushVertex(c,norm,color);
  }
  function palm(x,z,height=7){
    cylinder(x,.7,z,.34,1.4,C.darkStone,8);
    for(let i=0;i<5;i++){const y=1.4+i*height/5; cylinder(x,y,z,.25-i*.035,height/5+.08,[.22-i*.02,.16+i*.006,.09],8)}
    const top=1.4+height;
    for(let i=0;i<9;i++){const a=i*Math.PI*2/9,dx=Math.cos(a),dz=Math.sin(a),len=3.4+(i%3)*.45;
      triangle([x,top,z],[x+dx*len*.55,top+1.25,z+dz*len*.55],[x+dx*len,top-.6,z+dz*len],i%2?C.green:C.leaf);
      triangle([x,top,z],[x-dz*.35,top+.28,z+dx*.35],[x+dx*len*.55,top+1.25,z+dz*len*.55],C.leaf);
    }
  }
  function lamp(x,z){
    box(x,.12,z,.65,.24,.65,C.darkStone);cylinder(x,.34,z,.16,.26,C.gold,10);cylinder(x,.77,z,.09,.72,C.gold,10);
    box(x,.48,z,.55,.12,.48,C.gold);cylinder(x,1.25,z,.25,.12,C.gold,12);sphere(x,1.48,z,.16,C.flame);
  }
  function pillar(x,z){
    box(x,.3,z,1.55,.6,1.55,C.darkStone);box(x,.68,z,1.24,.24,1.24,C.lightStone);
    cylinder(x,2.45,z,.46,3.35,C.stone,16);
    for(let y=1.15;y<4.05;y+=.43)cylinder(x,y,z,.52,.12,C.lightStone,16);
    box(x,4.27,z,1.34,.32,1.34,C.gold);box(x,4.55,z,1.65,.24,1.65,C.stone);box(x,4.77,z,1.82,.2,1.82,C.lightStone);
    for(let k=-1;k<=1;k++)box(x+k*.43,3.05,z+.48,.12,1.2,.09,C.gold);
  }
  function gopuram(){
    const z=-8;box(0,.45,z,7,.9,5,C.darkStone);box(0,1.0,z,8,.22,5.7,C.gold);
    for(let tier=0;tier<9;tier++){
      const width=7.3-tier*.66,y=1.55+tier*1.18;
      box(0,y,z,width,.86,4.4-tier*.36,tier%2?C.stone:C.lightStone);
      box(0,y+.48,z,width+.36,.16,4.7-tier*.36,C.gold);
      for(let col=-2;col<=2;col++){
        const x=col*(width/5.7);box(x,y+.04,z+2.23-tier*.18,.24,.5,.22,tier%2?C.silk:C.gold);
      }
    }
    box(0,12.7,z,1.2,.9,1.2,C.gold);sphere(0,13.35,z,.42,C.gold);
    box(-2.25,2.15,z+2.55,.85,2.8,.18,C.wood);box(2.25,2.15,z+2.55,.85,2.8,.18,C.wood);
  }
  function buildWorld(){
    box(0,-.24,-45,18,.45,155,C.floor);
    for(let z=10;z>-122;z-=2.4)box(0,.01,z,17.6,.025,.035,C.tile);
    for(let x=-8;x<=8;x+=2)box(x,.012,-48,.035,.03,148,C.tile);
    // Temple tower, arrival arch, long pillared hall, and stone roof beams.
    gopuram();
    for(let z=-13;z>=-39;z-=4.3){pillar(-4.6,z);pillar(4.6,z);box(0,5.0,z,9.4,.32,.8,C.darkStone);box(0,5.18,z,9.8,.13,1.0,C.lightStone)}
    for(let z=-11;z>=-37;z-=8.6){box(-7,2.5,z,2.5,5,.5,C.stone);box(7,2.5,z,2.5,5,.5,C.stone)}
    // Temple courtyard, wedding frames, palms, and rows of oil lamps.
    for(const z of [-43,-54,-65,-76]){palm(-6.1,z,6.4);palm(6.1,z-3,6.8)}
    for(let z=-43;z>=-76;z-=4.8){lamp(-5.1,z);lamp(5.1,z)}
    for(let i=0;i<4;i++){const z=-46-i*2.2;box(-1.7+i*1.1,2.4,z,.9,1.65,.18,C.gold);box(-1.7+i*1.1,2.4,z+.12,.7,1.42,.08,i%2?C.silk:C.wood)}
    // Palm-leaf invitation and family scrolls sit within the hall.
    box(0,2.5,-25,3.4,2.3,.28,C.wood);box(0,2.5,-24.82,3.05,1.95,.05,C.gold);
    box(-1.15,2.45,-33,1.35,2.25,.22,C.silk);box(1.15,2.45,-33,1.35,2.25,.22,C.silk);
    // Feast table, banana leaf, and shrine board are scene objects.
    box(0,.9,-84,7,1.1,5,C.wood);box(0,1.48,-84,7.2,.16,5.2,C.gold);box(0,1.58,-84,6.7,.06,4.8,C.leaf);
    for(let i=0;i<9;i++)sphere(-2.5+i*.62,1.75+(i%2)*.12,-84+(i%3-1)*.8,.22,i%3?C.gold:C.flame);
    box(0,3.0,-94,6.4,6.7,.4,C.darkStone);box(0,3.0,-93.75,5.9,6.25,.1,C.wood);
    box(-3.1,3,-94,.24,7,.6,C.gold);box(3.1,3,-94,.24,7,.6,C.gold);
    for(const x of [-3.5,3.5]){lamp(x,-93.7);box(x,3,-97,.6,6.4,.8,C.stone)}
    // Temple tank and the closing wave of lamps.
    box(0,-.025,-111,14,.08,14,C.water);
    for(let i=0;i<18;i++){const x=-6+i*(12/17);lamp(x,-105);lamp(x,-117)}
    for(let i=0;i<8;i++){lamp(-7,-108-i*1.2);lamp(7,-108-i*1.2)}
    // Paper lanterns float over the opening approach.
    for(let i=0;i<15;i++){const x=((i*37)%15)-7,z=10-(i%5)*3.5,y=7+(i%4)*1.5;sphere(x,y,z,.24+(i%3)*.08,C.flame)}
    // Small stone doorway and bells at the threshold.
    box(-3.25,2.4,-12,1,4.8,.8,C.lightStone);box(3.25,2.4,-12,1,4.8,.8,C.lightStone);box(0,4.8,-12,7.5,.65,.9,C.gold);
    for(const x of [-2.4,2.4]){cylinder(x,4.0,-12,.12,.2,C.gold,10);sphere(x,3.72,-12,.2,C.gold)}
  }
  buildWorld();
  const positionBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(positions),gl.STATIC_DRAW);
  const normalBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,normalBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(normals),gl.STATIC_DRAW);
  const colorBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,colorBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(colors),gl.STATIC_DRAW);
  const loc={position:gl.getAttribLocation(program,'aPosition'),normal:gl.getAttribLocation(program,'aNormal'),color:gl.getAttribLocation(program,'aColor'),projection:gl.getUniformLocation(program,'uProjection'),view:gl.getUniformLocation(program,'uView'),ambient:gl.getUniformLocation(program,'uAmbient')};
  function attrib(buffer,location){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,0,0)}
  attrib(positionBuffer,loc.position);attrib(normalBuffer,loc.normal);attrib(colorBuffer,loc.color);
  gl.enable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.clearColor(0,0,0,0);

  const plaque=document.createElement('canvas');plaque.width=768;plaque.height=820;const pctx=plaque.getContext('2d');
  const stone=pctx.createLinearGradient(0,0,768,820);stone.addColorStop(0,'#4b372b');stone.addColorStop(.5,'#211b18');stone.addColorStop(1,'#39251e');pctx.fillStyle=stone;pctx.fillRect(0,0,768,820);
  pctx.strokeStyle='#d6ad6e';pctx.lineWidth=9;pctx.strokeRect(20,20,728,780);pctx.strokeStyle='#896b43';pctx.lineWidth=2;pctx.strokeRect(38,38,692,744);
  pctx.textAlign='center';pctx.fillStyle='#e9d7b3';pctx.font='62px Georgia';pctx.fillText('Your Reply',384,130);
  pctx.fillStyle='#c4a16a';pctx.font='24px Arial';pctx.letterSpacing='5px';pctx.fillText('WITH LOVE, VIKRAM & NILA',384,178);pctx.letterSpacing='0px';
  pctx.fillStyle='#d7bd8a';pctx.font='30px Georgia';pctx.fillText('Your name',384,280);
  pctx.fillStyle='#cda966';pctx.fillRect(112,314,544,3);
  pctx.fillStyle='#d7b46f';pctx.fillRect(95,370,270,74);pctx.fillStyle='#211a15';pctx.font='bold 24px Arial';pctx.fillText('Joyfully attend',230,417);
  pctx.strokeStyle='#b18c59';pctx.lineWidth=2;pctx.strokeRect(390,370,280,74);pctx.fillStyle='#e4d5ba';pctx.font='23px Arial';pctx.fillText('Regretfully miss',530,417);
  pctx.fillStyle='#caa666';pctx.font='25px Georgia';pctx.fillText('A LAMP FOR EACH GUEST',384,510);
  for(let i=0;i<8;i++){const x=118+i*76;pctx.fillStyle='#9a4a26';pctx.beginPath();pctx.ellipse(x,570,23,12,0,0,Math.PI*2);pctx.fill();if(i<2){pctx.fillStyle='#ffe0a0';pctx.beginPath();pctx.ellipse(x,550,7,18,0,0,Math.PI*2);pctx.fill()}}
  pctx.fillStyle='#cfb37e';pctx.font='24px Georgia';pctx.fillText('Celebrations to attend',384,645);pctx.fillText('At the feast  ·  Vegetarian  ·  Vegan',384,706);pctx.fillStyle='#f1e2c5';pctx.font='bold 24px Arial';pctx.fillText('Hold to seal your reply',384,764);
  const plaqueTexture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,plaqueTexture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,plaque);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  const plaqueVertices=new Float32Array([-2.88,.05,-93.67,0,0, 2.88,.05,-93.67,1,0, 2.88,5.95,-93.67,1,1, -2.88,.05,-93.67,0,0, 2.88,5.95,-93.67,1,1, -2.88,5.95,-93.67,0,1]);
  const plaqueBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,plaqueBuffer);gl.bufferData(gl.ARRAY_BUFFER,plaqueVertices,gl.STATIC_DRAW);
  const textLoc={position:gl.getAttribLocation(textProgram,'aPosition'),uv:gl.getAttribLocation(textProgram,'aUv'),projection:gl.getUniformLocation(textProgram,'uProjection'),view:gl.getUniformLocation(textProgram,'uView'),texture:gl.getUniformLocation(textProgram,'uTexture')};

  const path=[
    {eye:[0,8,17],look:[0,5.5,-7]}, {eye:[0,5,7],look:[0,3.2,-8]}, {eye:[0,2.8,-5],look:[0,.9,-16]},
    {eye:[0,2.5,-15],look:[0,1.0,-31]}, {eye:[0,2.4,-25],look:[0,.9,-35]}, {eye:[0,2.5,-34],look:[0,1.0,-43]},
    {eye:[-1,3.1,-43],look:[0,1.0,-56]}, {eye:[0,2.7,-53],look:[0,.9,-65]}, {eye:[0,3,-64],look:[0,1.0,-75]},
    {eye:[1.5,3.6,-73],look:[0,1.0,-82]}, {eye:[0,8.7,-82],look:[0,0,-84]}, {eye:[0,3.2,-90],look:[0,.9,-95]},
    {eye:[0,2.6,-101],look:[0,.7,-111]}, {eye:[0,3,-110],look:[0,.9,-121]}
  ];
  let progress=0,smoothed=0,lastTime=0,lastTheme=-1;
  function perspective(fov,aspect,near,far){const f=1/Math.tan(fov/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0])}
  function normalize(a){const l=Math.hypot(a[0],a[1],a[2])||1;return a.map(x=>x/l)}
  function subtract(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
  function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
  function viewMatrix(eye,center){const z=normalize(subtract(eye,center)),x=normalize(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-x[0]*eye[0]-x[1]*eye[1]-x[2]*eye[2],-y[0]*eye[0]-y[1]*eye[1]-y[2]*eye[2],-z[0]*eye[0]-z[1]*eye[1]-z[2]*eye[2],1])}
  function frame(now){
    const delta=Math.min(.05,(now-lastTime)/1000||.016);lastTime=now;smoothed+=(progress-smoothed)*(1-Math.exp(-delta*4.2));
    const idx=Math.min(path.length-2,Math.floor(smoothed)),t=smoothed-idx,e=t*t*(3-2*t),a=path[idx],b=path[idx+1];
    const mix=(x,y)=>x.map((v,i)=>v+(y[i]-v)*e),eye=mix(a.eye,b.eye),look=mix(a.look,b.look);
    const ratio=Math.min(window.devicePixelRatio||1,1.5),width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    gl.viewport(0,0,width,height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const night=Math.max(0,Math.min(1,(smoothed-6.2)/4.8)),ambient=[.42-night*.19,.36-night*.18,.29-night*.1];
    const theme=smoothed<1.5?0:smoothed<6.2?1:smoothed<8.4?2:3;
    if(theme!==lastTheme){canvas.parentElement.style.background=['linear-gradient(180deg,#1c416a 0%,#bc8651 67%,#43372c 100%)','linear-gradient(180deg,#5884a5 0%,#c4a06c 67%,#45372b 100%)','linear-gradient(180deg,#392f58 0%,#9b5749 67%,#211a1a 100%)','linear-gradient(180deg,#061129 0%,#20202d 61%,#07090d 100%)'][theme];lastTheme=theme}
    const projection=perspective(48*Math.PI/180,width/height,.1,180),view=viewMatrix(eye,look);
    gl.useProgram(program);attrib(positionBuffer,loc.position);attrib(normalBuffer,loc.normal);attrib(colorBuffer,loc.color);
    gl.uniform3fv(loc.ambient,ambient);gl.uniformMatrix4fv(loc.projection,false,projection);gl.uniformMatrix4fv(loc.view,false,view);
    gl.drawArrays(gl.TRIANGLES,0,positions.length/3);
    gl.useProgram(textProgram);gl.bindBuffer(gl.ARRAY_BUFFER,plaqueBuffer);gl.enableVertexAttribArray(textLoc.position);gl.vertexAttribPointer(textLoc.position,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(textLoc.uv);gl.vertexAttribPointer(textLoc.uv,2,gl.FLOAT,false,20,12);gl.uniformMatrix4fv(textLoc.projection,false,projection);gl.uniformMatrix4fv(textLoc.view,false,view);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,plaqueTexture);gl.uniform1i(textLoc.texture,0);gl.drawArrays(gl.TRIANGLES,0,6);gl.useProgram(program);
    requestAnimationFrame(frame);
  }
  window.templeJourneyScene={setProgress(value){progress=Math.max(0,Math.min(path.length-1,value))}};
  requestAnimationFrame(frame);
})();
