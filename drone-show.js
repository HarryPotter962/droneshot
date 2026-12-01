(() => {
  "use strict";

  const canvas = document.getElementById("show");
  const ctx = canvas.getContext("2d");
  const fileInput = document.getElementById("fileInput");
  const controls = document.getElementById("controls");
  const welcome = document.getElementById("welcome");
  const welcomeName = document.getElementById("welcomeName");
  const choosePhoto = document.getElementById("choosePhoto");
  const soundIcon = document.getElementById("soundIcon");

  let W = 0, H = 0, DPR = 1;
  let skyline = document.createElement("canvas");
  let skyctx = skyline.getContext("2d");
  let photoSrc = "";
  let portrait = null;
  let drones = [];
  let nameDots = [];
  let startTime = performance.now();
  let live = true;
  let soundOn = false;
  let audio = null;
  let noiseBuffer = null;
  let fireworks = [];
  let rockets = [];
  let lastRocket = 0;
  let hideTimer = null;
  let saveLock = false;

  const params = new URLSearchParams(location.search);
  const storedName = localStorage.getItem("droneShowName");
  const savedName = storedName === "NIKITA" ? null : storedName;
  let nameText = params.has("name") ? params.get("name") : (savedName !== null && savedName !== undefined ? savedName : "Nikita ❤️");

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smoothstep = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const smootherstep = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
  const mix = (a, b, x) => a + (b - a) * x;

  function setNameValue(value) {
    nameText = (value || "").toUpperCase().replace(/\s+/g, " ").slice(0, 24);
    localStorage.setItem("droneShowName", nameText);
  }

  function setIcon(on) {
    soundIcon.innerHTML = on
      ? '<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>'
      : '<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>';
  }

  function initAudio() {
    if (audio) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio = new AC();
    const master = audio.createGain();
    master.gain.value = 0.7;
    const compressor = audio.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.ratio.value = 6;
    master.connect(compressor).connect(audio.destination);
    audio.master = master;
    const length = Math.floor(audio.sampleRate * 2);
    noiseBuffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1);
  }
  function panNode(x) {
    const pan = audio && audio.createStereoPanner ? audio.createStereoPanner() : null;
    if (pan) { pan.pan.value = clamp((x / W) * 2 - 1, -1, 1); pan.connect(audio.master); return pan; }
    return audio.master;
  }
  function playLaunch(x, y, flight) {
    if (!soundOn || !audio) return;
    initAudio();
    if (audio.state === "suspended") audio.resume();
    const now = audio.currentTime;
    const dest = panNode(x);
    if (Math.random() < 0.55) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(rnd(1000, 700), now);
      osc.frequency.exponentialRampToValueAtTime(rnd(2700, 1800), now + flight);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + flight);
      osc.connect(gain).connect(dest);
      osc.start(now); osc.stop(now + flight);
    }
    const src = audio.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = audio.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(2500, now);
    filter.frequency.exponentialRampToValueAtTime(5000, now + flight);
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + flight);
    src.connect(filter).connect(gain).connect(dest);
    src.start(now); src.stop(now + flight);
  }
  function playBurst(x, y, willow) {
    if (!soundOn || !audio) return;
    initAudio();
    if (audio.state === "suspended") audio.resume();
    const now = audio.currentTime;
    const delay = 0.04 + rnd(0.22, 0.04) * (1 - x / W);
    const start = now + delay;
    const volume = 1 - clamp((x / W - 0.5) * 0.2, 0, 0.35);
    const dest = panNode(x);

    const thump = audio.createOscillator();
    const thumpGain = audio.createGain();
    thump.frequency.setValueAtTime(95, start);
    thump.frequency.exponentialRampToValueAtTime(38, start + 0.45);
    thumpGain.gain.setValueAtTime(0.28 * volume, start);
    thumpGain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
    thump.connect(thumpGain).connect(dest); thump.start(start); thump.stop(start + 0.46);

    const rumble = audio.createBufferSource();
    rumble.buffer = noiseBuffer;
    const low = audio.createBiquadFilter();
    low.type = "lowpass";
    low.frequency.setValueAtTime(1200, start);
    low.frequency.exponentialRampToValueAtTime(160, start + rnd(2, 1.2));
    const rgain = audio.createGain();
    rgain.gain.setValueAtTime(0.18 * volume, start);
    rgain.gain.exponentialRampToValueAtTime(0.001, start + rnd(2, 1.2));
    rumble.connect(low).connect(rgain).connect(dest);
    rumble.start(start); rumble.stop(start + 2);

    const crack = audio.createBufferSource();
    crack.buffer = noiseBuffer;
    const high = audio.createBiquadFilter();
    high.type = "highpass"; high.frequency.value = 3500;
    const cgain = audio.createGain();
    cgain.gain.setValueAtTime(0.22 * volume, start);
    cgain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
    crack.connect(high).connect(cgain).connect(dest);
    crack.start(start); crack.stop(start + 0.12);

    if (willow || Math.random() < 0.35) {
      const count = Math.floor(rnd(56, 26));
      for (let i = 0; i < count; i++) {
        const t = start + 0.8 + rnd(willow ? 1.4 : 1.1);
        const dur = rnd(0.032, 0.012);
        const pop = audio.createBufferSource();
        pop.buffer = noiseBuffer;
        const hp = audio.createBiquadFilter();
        hp.type = "highpass"; hp.frequency.value = rnd(6000, 3000);
        const g = audio.createGain();
        g.gain.setValueAtTime(rnd(0.055, 0.025) * volume, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        pop.connect(hp).connect(g).connect(dest);
        pop.start(t); pop.stop(t + dur);
      }
    }
  }

  function rebuildSkyline() {
    skyline.width = Math.max(1, Math.floor(W * DPR));
    skyline.height = Math.max(1, Math.floor(H * DPR));
    skyctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    skyctx.clearRect(0, 0, W, H);
    const horizon = H * 0.965;

    const glow = skyctx.createLinearGradient(0, H * 0.80, 0, horizon);
    glow.addColorStop(0, "rgba(70,35,90,0)");
    glow.addColorStop(1, "rgba(90,45,80,0.45)");
    skyctx.fillStyle = glow;
    skyctx.fillRect(0, H * 0.80, W, horizon - H * 0.80);

    const scale = clamp(W / 1100, 0.45, 1);
    let rng = 90210;
    const rand = () => { rng = (rng * 1664525 + 1013904223) >>> 0; return rng / 4294967296; };
    let x = 0;
    while (x < W) {
      const bw = (18 + rand() * 55) * scale;
      const bh = H * (0.03 + rand() * rand() * (W > H ? 0.10 : 0.07));
      skyctx.fillStyle = "#030306";
      skyctx.fillRect(x, horizon - bh, bw, bh);
      if (rand() < 0.12) {
        skyctx.fillRect(x + bw * 0.65, horizon - bh - H * 0.025, 2, H * 0.025);
      }
      for (let wy = horizon - bh + 7; wy < horizon - 5; wy += 7) {
        for (let wx = x + 4; wx < x + bw - 3; wx += 6) {
          if (rand() < 0.06) {
            skyctx.fillStyle = `rgba(255,${190 + rand() * 50},120,${0.25 + rand() * 0.35})`;
            skyctx.fillRect(wx, wy, 2, 2);
          }
        }
      }
      x += bw;
    }
    skyctx.fillStyle = "#000";
    skyctx.fillRect(0, horizon, W, H - horizon);
  }

  function resize() {
    W = window.innerWidth;
    H = window.innerHeight;
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    rebuildSkyline();
    if (portrait) rebuildPortrait();
  }

  function distanceRGB(a, b) {
    const dr = a[0]-b[0], dg = a[1]-b[1], db = a[2]-b[2];
    return Math.sqrt(dr*dr + dg*dg + db*db);
  }

  function kmeans(samples, k, iterations) {
    const centers = [];
    for (let i = 0; i < k; i++) centers.push(samples[Math.floor(i * samples.length / k)].slice());
    const labels = new Uint8Array(samples.length);
    for (let it = 0; it < iterations; it++) {
      for (let i = 0; i < samples.length; i++) {
        let best = 0, bd = 1e9;
        for (let c = 0; c < k; c++) {
          const d = distanceRGB(samples[i], centers[c]);
          if (d < bd) { bd = d; best = c; }
        }
        labels[i] = best;
      }
      const sums = Array.from({length:k}, () => [0,0,0,0]);
      for (let i = 0; i < samples.length; i++) {
        const c = labels[i], s = sums[c], p = samples[i];
        s[0]+=p[0]; s[1]+=p[1]; s[2]+=p[2]; s[3]++;
      }
      for (let c = 0; c < k; c++) if (sums[c][3]) {
        centers[c][0]=sums[c][0]/sums[c][3];
        centers[c][1]=sums[c][1]/sums[c][3];
        centers[c][2]=sums[c][2]/sums[c][3];
      }
    }
    const counts = new Uint32Array(k);
    for (let i=0;i<labels.length;i++) counts[labels[i]]++;
    return {centers, counts};
  }

  function percentile(values, p) {
    if (!values.length) return 0;
    const a = values.slice().sort((x,y)=>x-y);
    return a[Math.floor(clamp(p,0,1)*(a.length-1))];
  }

  function processImage(img) {
    const targetW = 360;
    const targetH = Math.round(targetW * img.naturalHeight / img.naturalWidth);
    const small = document.createElement("canvas");
    small.width = targetW; small.height = targetH;
    const sc = small.getContext("2d", {willReadFrequently:true});
    sc.drawImage(img, 0, 0, targetW, targetH);
    let data = sc.getImageData(0,0,targetW,targetH);
    let result = separateAndFindFace(data, targetW, targetH);
    if (result.faceH < targetH * 0.24 && result.faceW < targetW * 0.26) {
      const cx = result.faceCx, cy = result.faceCy;
      const fw = result.faceW, fh = result.faceH;
      const cw = Math.max(1, Math.round(fw * 3.6));
      const ch = Math.max(1, Math.round(fh * 3.3));
      let sx = Math.round(cx - cw/2);
      let sy = Math.round(cy - fh*0.75);
      sx = clamp(sx,0,Math.max(0,targetW-cw));
      sy = clamp(sy,0,Math.max(0,targetH-ch));
      const crop = document.createElement("canvas");
      crop.width=cw; crop.height=ch;
      crop.getContext("2d").drawImage(small,sx,sy,cw,ch,0,0,cw,ch);
      data=crop.getContext("2d").getImageData(0,0,cw,ch);
      result=separateAndFindFace(data,cw,ch);
      return finalizePhoto(data,cw,ch,result);
    }
    return finalizePhoto(data,targetW,targetH,result);
  }

  function separateAndFindFace(image, W0, H0) {
    const {data}=image;
    const samples=[];
    for(let y=0;y<Math.min(3,H0);y++) for(let x=0;x<W0;x++) samples.push([data[(y*W0+x)*4],data[(y*W0+x)*4+1],data[(y*W0+x)*4+2]]);
    for(let x=0;x<3;x++) for(let y=0;y<Math.ceil(H0*.62);y++) samples.push([data[(y*W0+x)*4],data[(y*W0+x)*4+1],data[(y*W0+x)*4+2]]);
    for(let x=W0-3;x<W0;x++) for(let y=0;y<Math.ceil(H0*.62);y++) samples.push([data[(y*W0+x)*4],data[(y*W0+x)*4+1],data[(y*W0+x)*4+2]]);
    const km=kmeans(samples,4,10);
    const liveCounts=km.counts.filter(n=>n/samples.length>=.10);
    const liveCenters=km.centers.filter((_,i)=>km.counts[i]/samples.length>=.10);
    const centers=liveCenters.length?liveCenters:km.centers;
    const dist=[];
    for(let i=0;i<W0*H0;i++) {
      const p=[data[i*4],data[i*4+1],data[i*4+2]];
      let bd=1e9; for(const c of centers) bd=Math.min(bd,distanceRGB(p,c));
      dist[i]=bd;
    }
    const spread=percentile(dist,.85);
    const tol=clamp(spread*1.6+16,24,72);
    let oval=passMask(dist,data,W0,H0,tol,.50,.42,.13,.18);
    let finalOval=passMask(dist,data,W0,H0,tol,.50,.42,.13*1.2,.18*1.2);
    let finalMask=finalOval.mask;
    let subjectCount=0; for(const v of finalMask) if(v) subjectCount++;
    if(subjectCount<W0*H0*.05||subjectCount>W0*H0*.92) {
      finalMask=new Uint8Array(W0*H0);
      for(let y=0;y<H0;y++) for(let x=0;x<W0;x++) {
        const dx=(x-W0*.50)/(W0*.42),dy=(y-H0*.46)/(H0*.48);
        if(dx*dx+dy*dy<=1) finalMask[y*W0+x]=1;
      }
      subjectCount=W0*H0*.0; for(const v of finalMask) if(v) subjectCount++;
    }

    let meanRange=0;
    for(let i=0;i<W0*H0;i+=20) meanRange+=Math.max(data[i*4],data[i*4+1],data[i*4+2])-Math.min(data[i*4],data[i*4+1],data[i*4+2]);
    meanRange/=Math.max(1,Math.ceil(W0*H0/20));
    const brightness=[]; const skinPixels=[];
    for(let i=0;i<W0*H0;i++) {
      if(!finalMask[i]) continue;
      const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
      const Y=.299*r+.587*g+.114*b, Cb=128-.1687*r-.3313*g+.5*b, Cr=128+.5*r-.4187*g-.0813*b;
      const L=(r*0.299+g*0.587+b*.114)/255;
      brightness.push(L);
      if(meanRange>=16 && Y>30 && Cr>136&&Cr<178&&Cb>80&&Cb<132&&r>b) skinPixels.push(i);
    }
    let pixels;
    if(meanRange>=16) {
      const skinBright=[]; for(const i of skinPixels) skinBright.push((data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114)/255);
      const cutoff=.55*percentile(skinBright,.90);
      pixels=skinPixels.filter(i=>((data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114)/255)>cutoff);
    } else {
      const vals=[]; for(let i=0;i<W0*H0;i++) if(finalMask[i]&&i/W0<H0*.70) vals.push((data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114)/255);
      const cutoff=percentile(vals,.62);
      pixels=[];
      for(let i=0;i<W0*H0;i++) if(finalMask[i]&&i/W0<H0*.70&&((data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114)/255)>cutoff) pixels.push(i);
    }
    const blobs=connectedBlobs(pixels,W0,H0,Math.max(30,W0*H0*.0004));
    let subjectTop=H0,subjectBottom=0;
    for(let i=0;i<W0*H0;i++) if(finalMask[i]) {subjectTop=Math.min(subjectTop,Math.floor(i/W0));subjectBottom=Math.max(subjectBottom,Math.floor(i/W0));}
    const ySpan=Math.max(1,subjectBottom-subjectTop);
    let best=null,bestScore=-1;
    for(const b of blobs) {
      const w=b.maxX-b.minX+1,h=b.maxY-b.minY+1,aspect=h/w,shape=(aspect>=.7&&aspect<=3)?1:.35;
      const fill=b.area/(w*h),fillScore=fill>.4?1:fill>.25?.6:.3;
      let edge=.12;if(!b.edge) edge=1;
      let size=(b.area/(W0*H0))>0.25?.1:1;
      const cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2;
      const centrality=1-Math.min(1,Math.abs(cx-W0*.5)/(W0*.5));
      const closeness=1-clamp((cy-subjectTop)/ySpan,0,1);
      const score=Math.sqrt(b.area)*shape*fillScore*edge*size*centrality*(.6+.4*closeness);
      if(score>bestScore){bestScore=score;best=b;}
    }
    let faceCx=W0*.5,faceCy=H0*.35,faceW=W0*.28,faceH=H0*.36;
    if(best) {
      const topRows=[];
      const cutH=Math.max(1,Math.round((best.maxY-best.minY+1)*.45));
      for(let yy=best.minY;yy<=Math.min(best.maxY,best.minY+cutH);yy++) {
        let count=0; for(let xx=best.minX;xx<=best.maxX;xx++) if(pixels.includes(yy*W0+xx)) count++;
        topRows.push(count);
      }
      const widths=topRows.filter(v=>v>0);
      faceW=percentile(widths,.70)||Math.max(10,(best.maxX-best.minX+1)*.7);
      faceH=faceW*1.32;
      faceCx=(best.minX+best.maxX)/2;
      const faceTop=best.minY-.08*faceW;
      faceW*=1.18;
      faceH*=1.16;
      faceCy=faceTop+faceH*.50;
    }
    // Use the bright central skin cluster as a direct face guide. This avoids
    // choosing the person's hair, shoulder, or a colored wall as the face.
    const faceCandidates=skinPixels.filter(i=>{
      const x=i%W0,y=(i/W0)|0;
      return x>W0*.12&&x<W0*.88&&y>H0*.04&&y<H0*.62;
    });
    if(faceCandidates.length>100){
      const xs=faceCandidates.map(i=>i%W0).sort((a,b)=>a-b);
      const ys=faceCandidates.map(i=>(i/W0)|0).sort((a,b)=>a-b);
      const x10=xs[Math.floor(xs.length*.10)],x90=xs[Math.floor(xs.length*.90)];
      const y10=ys[Math.floor(ys.length*.10)],y90=ys[Math.floor(ys.length*.90)];
      const skinCx=(x10+x90)*.5;
      const skinTop=y10;
      const skinWidth=Math.max(W0*.18,(x90-x10)*1.18);
      if(skinWidth<W0*.78){
        faceCx=skinCx;
        faceW=skinWidth;
        faceCy=skinTop+(y90-y10)*.62;
        faceH=Math.max(skinWidth*1.32,(y90-y10)*1.18);
      }
    }
    return {mask:finalMask,faceCx,faceCy,faceW,faceH,subjectTop,subjectBottom};
  }

  function passMask(dist,data,W0,H0,tol,cx,cy,rx,ry) {
    const mask=new Uint8Array(W0*H0);
    for(let i=0;i<W0*H0;i++) mask[i]=1;
    const queue=new Int32Array(W0*H0);
    let head=0,tail=0;
    const visit=(x,y)=>{
      if(x<0||y<0||x>=W0||y>=H0)return;
      const i=y*W0+x;
      if(!mask[i]) return;
      const dx=(x-W0*cx)/(W0*rx),dy=(y-H0*cy)/(H0*ry);
      if(dx*dx+dy*dy<=1)return;
      if(data[i*4+3]<128||dist[i]<tol) {
        mask[i]=0; queue[tail++]=i;
      }
    };
    for(let x=0;x<W0;x++){visit(x,0);visit(x,H0-1);}
    for(let y=0;y<H0;y++){visit(0,y);visit(W0-1,y);}
    while(head<tail){
      const i=queue[head++],x=i%W0,y=(i/W0)|0;
      visit(x+1,y);visit(x-1,y);visit(x,y+1);visit(x,y-1);
    }
    const seen=new Uint8Array(W0*H0), components=[];
    for(let i=0;i<W0*H0;i++){
      if(!mask[i]||seen[i])continue;
      const stack=[i]; seen[i]=1; let size=0,minX=W0,minY=H0,maxX=0,maxY=0;
      for(let s=0;s<stack.length;s++){
        const p=stack[s],x=p%W0,y=(p/W0)|0;size++;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        const ns=[p+1,p-1,p+W0,p-W0];
        for(const n of ns){if(n>=0&&n<W0*H0&&!seen[n]&&mask[n]){seen[n]=1;stack.push(n);}}
      }
      components.push({size,pixels:stack,minX,minY,maxX,maxY});
    }
    components.sort((a,b)=>b.size-a.size);
    const keep=new Uint8Array(W0*H0);
    if(components[0]) for(const i of components[0].pixels) keep[i]=1;
    return {mask:keep};
  }

  function connectedBlobs(pixels,W0,H0,minSize) {
    const set=new Uint8Array(W0*H0); for(const p of pixels)set[p]=1;
    const seen=new Uint8Array(W0*H0),blobs=[];
    for(let i=0;i<W0*H0;i++){
      if(!set[i]||seen[i])continue;
      const stack=[i];seen[i]=1;let area=0,minX=W0,maxX=0,minY=H0,maxY=0,edge=false;
      for(let s=0;s<stack.length;s++){
        const p=stack[s],x=p%W0,y=(p/W0)|0;area++;
        minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);
        if(x===0||y===0||x===W0-1||y===H0-1)edge=true;
        const ns=[p+1,p-1,p+W0,p-W0];
        for(const n of ns){if(n>=0&&n<W0*H0&&!seen[n]&&set[n]){seen[n]=1;stack.push(n);}}
      }
      if(area>=minSize)blobs.push({area,minX,maxX,minY,maxY,edge});
    }
    return blobs;
  }

  function finalizePhoto(image,W0,H0,result) {
    const {data}=image;
    const vals=[];
    for(let i=0;i<W0*H0;i++) if(result.mask[i]) vals.push((data[i*4]*.299+data[i*4+1]*.587+data[i*4+2]*.114)/255);
    const p2=percentile(vals,.02),p985=percentile(vals,.985);
    let faceVals=[];
    for(let y=0;y<H0;y++)for(let x=0;x<W0;x++){
      const dx=(x-result.faceCx)/(result.faceW*.53),dy=(y-result.faceCy)/(result.faceH*.53);
      if(dx*dx+dy*dy<=1) faceVals.push((data[(y*W0+x)*4]*.299+data[(y*W0+x)*4+1]*.587+data[(y*W0+x)*4+2]*.114)/255);
    }
    const face60=percentile(faceVals,.60)||.5;
    let gamma=Math.log(.66)/Math.log(clamp((face60-p2)/(p985-p2||1),.001,1));
    if(!isFinite(gamma))gamma=1;
    for(let i=0;i<W0*H0;i++){
      if(!result.mask[i])continue;
      const r=data[i*4],g=data[i*4+1],b=data[i*4+2];
      let L=(r*.299+g*.587+b*.114)/255;
      let stretch=clamp((L-p2)/(p985-p2||1),0,1);
      let newL=Math.pow(stretch,gamma);
      const oldL=Math.max(.001,L),scale=newL/oldL;
      data[i*4]=clamp(r*scale,0,255);data[i*4+1]=clamp(g*scale,0,255);data[i*4+2]=clamp(b*scale,0,255);
    }
    let faceAvg=[0,0,0],n=0;
    for(let y=0;y<H0;y++)for(let x=0;x<W0;x++){
      const dx=(x-result.faceCx)/(result.faceW*.53),dy=(y-result.faceCy)/(result.faceH*.53);
      if(dx*dx+dy*dy<=1){const i=(y*W0+x)*4;faceAvg[0]+=data[i];faceAvg[1]+=data[i+1];faceAvg[2]+=data[i+2];n++;}
    }
    if(n){faceAvg=faceAvg.map(v=>v/n);}
    let faceBright=[];
    for(let y=0;y<H0;y++)for(let x=0;x<W0;x++){
      const dx=(x-result.faceCx)/(result.faceW*.53),dy=(y-result.faceCy)/(result.faceH*.53);
      if(dx*dx+dy*dy<=1){const i=(y*W0+x)*4;faceBright.push((data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255);}
    }
    const faceL=Math.max(.3,percentile(faceBright,.55)||.5);
    const skin=new Uint8Array(W0*H0);
    for(let i=0;i<W0*H0;i++)if(result.mask[i]){
      const p=[data[i*4],data[i*4+1],data[i*4+2]];
      const L=(p[0]*.299+p[1]*.587+p[2]*.114)/255;
      if(distanceRGB(p,faceAvg)<62&&L>.6*faceL)skin[i]=1;
    }
    const out=document.createElement("canvas");out.width=W0;out.height=H0;
    out.getContext("2d").putImageData(image,0,0);
    return {canvas:out,image:data,width:W0,height:H0,mask:result.mask,skin,faceCx:result.faceCx,faceCy:result.faceCy,
      faceW:result.faceW,faceH:result.faceH,faceL,subjectTop:result.subjectTop,subjectBottom:result.subjectBottom};
  }

  function rebuildPortrait() {
    const AW=portrait.width,AH=portrait.height;
    const name=nameText;
    const textH=name?Math.min(H*.06,W*.1):0;
    const gap=name?H*.02:0;
    const horizon=H*.965;
    const room=horizon-H*(W>H?.14:.11);
    const scale=Math.min(W*.9/AW,(room-textH-gap)/AH);
    portrait.scale=scale;
    const portraitHeight=AH*scale;
    const spare=room-portraitHeight-gap-textH;
    const top=W>H?spare-H*.04:clamp(spare*.45,H*.025,H*.6);
    portrait.left=W*.5-AW*scale*.5;
    portrait.top=Math.max(H*.025,top);
    portrait.textH=textH;portrait.gap=gap;
    portrait.blockCX=W*.5;
    portrait.blockCY=portrait.top+portraitHeight*.47;
    portrait.blockWidth=AW*scale;
    portrait.blockHeight=portraitHeight+gap+textH;
    buildDrones();
  }

  function buildDrones() {
    const p=portrait, AW=p.width, AH=p.height, scale=p.scale;
    let bestCount=0;
    for(let i=0;i<AW*AH;i++) if(p.mask[i]&&p.skin[i]&&((i%AW-p.faceCx)*(i%AW-p.faceCx)/(p.faceW*p.faceW)+(Math.floor(i/AW)-p.faceCy)*(Math.floor(i/AW)-p.faceCy)/(p.faceH*p.faceH)<=1))bestCount++;
    const skinArea=Math.max(1000,bestCount);
    const portraitWidth=AW*scale;
    const sp=Math.max(5,Math.sqrt(skinArea*scale*scale/(2400*.62*clamp(portraitWidth/900,.6,1))));
    p.sp=sp;
    const rad=Math.max(1,Math.round(sp/scale*.4));
    const arr=[], hash=new Map();
    const cell=sp*.62;
    const key=(x,y)=>`${Math.floor(x/cell)},${Math.floor(y/cell)}`;
    const tooClose=(x,y,d)=>{
      const ix=Math.floor(x/cell),iy=Math.floor(y/cell);
      for(let yy=iy-2;yy<=iy+2;yy++)for(let xx=ix-2;xx<=ix+2;xx++){
        const bucket=hash.get(`${xx},${yy}`);if(!bucket)continue;
        for(const j of bucket){const q=arr[j],dx=q.sx-x,dy=q.sy-y;if(dx*dx+dy*dy<d*d)return true;}
      }return false;
    };
    const add=(x,y,c,kind)=>{
      const distance=kind==="sil"?sp*.92:(kind==="line"?sp*.98:sp*.62);
      if(x<0||y<0||x>=AW||y>=AH||tooClose(x,y,distance))return;
      const j=arr.length;arr.push({sx:x,sy:y,c:c.slice(),kind});
      const k=key(x,y);if(!hash.has(k))hash.set(k,[]);hash.get(k).push(j);
    };

    // Trace the real outer silhouette, but sample slightly inside it.
    for(let y=1;y<AH-1;y++){
      for(let x=1;x<AW-1;x++){
        const i=y*AW+x;if(!p.mask[i])continue;
        if(p.mask[i-1]&&p.mask[i+1]&&p.mask[i-AW]&&p.mask[i+AW])continue;
        const c=samplePatch(p.image,p.width,p.height,x-2.2*rad,y-2.2*rad,rad);
        add(x,y,tint(c,false,p.faceL), "sil");
      }
    }
    // Clean hexagonal face and skin grid.
    for(let y=0,row=0;y<AH;y+=sp*.866,row++){
      for(let x=(row%2?sp*.5:0);x<AW;x+=sp){
        const ix=Math.round(x),iy=Math.round(y),i=iy*AW+ix;
        if(i<0||i>=AW*AH||!p.mask[i])continue;
        const inFace=((ix-p.faceCx)*(ix-p.faceCx)/(p.faceW*p.faceW)+(iy-p.faceCy)*(iy-p.faceCy)/(p.faceH*p.faceH)<=1);
        const patch=patchSkin(p,ix,iy,rad);
        if(!inFace&&!patch.skin)continue;
        if(inFace) {
          const darkRatio=patchDarkRatio(p.image,p.width,p.height,ix,iy,rad,p.faceL);
          const local=localAverage(p.image,p.width,p.height,ix,iy,17);
          const lip=patchLip(p.image,p.width,p.height,ix,iy,rad);
          const L=patchL(p.image,p.width,p.height,ix,iy,rad);
          if((darkRatio>.30||L<.8*local)&&!lip||L<p.faceL*.6)continue;
        }
        const c=samplePatch(p.image,p.width,p.height,ix,iy,rad);
        add(ix,iy,tint(c,true,p.faceL),"skin");
      }
    }
    // Hair and clothes become line-art by strongest gradients.
    const grad=[];
    const L=(x,y)=>{
      if(x<0||y<0||x>=AW||y>=AH)return 0;
      const i=(y*AW+x)*4;return p.image[i]*.299+p.image[i+1]*.587+p.image[i+2]*.114;
    };
    for(let y=1;y<AH-1;y++)for(let x=1;x<AW-1;x++){
      const i=y*AW+x;if(!p.mask[i])continue;
      const inFace=((x-p.faceCx)*(x-p.faceCx)/(p.faceW*p.faceW)+(y-p.faceCy)*(y-p.faceCy)/(p.faceH*p.faceH)<=1);
      if(p.skin[i]||inFace)continue;
      let gx=L(x+1,y-1)+2*L(x+1,y)+L(x+1,y+1)-L(x-1,y-1)-2*L(x-1,y)-L(x-1,y+1);
      let gy=L(x-1,y+1)+2*L(x,y+1)+L(x+1,y+1)-L(x-1,y-1)-2*L(x,y-1)-L(x+1,y-1);
      grad.push({x,y,v:Math.sqrt(gx*gx+gy*gy)});
    }
    grad.sort((a,b)=>b.v-a.v);
    const cut=Math.max(1,Math.floor(grad.length*.38));
    for(let j=0;j<cut;j++){
      const g=grad[j];if(!g)continue;
      const c=samplePatch(p.image,p.width,p.height,g.x,g.y,rad);
      add(g.x,g.y,tint(c,false,p.faceL),"line");
    }

    drones=arr.map(d=>{
      const tx=p.left+d.sx*scale,ty=p.top+d.sy*scale;
      const stagger=rnd(.22,0);
      return {d,tx,ty,stagger,globe:null,launchX:0,launchY:0,eye:false,darkEye:false,side:d.sy<p.faceCy?0:d.sx<p.faceCx?-1:1,
        baseAlpha:(.12+.88*smoothstep((AH*.985-d.sy)/(AH*.2)))};
    });
    assignGlobe();
  }

  function tint(c,face,faceL) {
    let r=c[0]*1.35+30,g=c[1]*1.35+20,b=c[2]*1.35+25;
    const mean=(r+g+b)/3;
    r=Math.max(0,(r-mean)*1.45+mean);
    g=Math.max(0,(g-mean)*1.45+mean);
    b=Math.max(0,(b-mean)*1.45+mean);
    const max=Math.max(r,g,b)||1;
    r=r*255/max;g=g*255/max;b=b*255/max;
    if(face){
      const L=(r*.299+g*.587+b*.114)/255;
      const v=Math.min(1,.5+.7*Math.pow(clamp(L,0,1),.9));
      r*=v;g*=v;b*=v;
    }else{
      r=r*.62+255*.30;g=g*.62+255*.30;b=b*.62+255*.30;
    }
    return [clamp(r,0,255),clamp(g,0,255),clamp(b,0,255)];
  }
  function patchSkin(p,x,y,r) {
    let total=0,skin=0;
    for(let yy=Math.round(y-r);yy<=Math.round(y+r);yy++)for(let xx=Math.round(x-r);xx<=Math.round(x+r);xx++){
      if(xx>=0&&yy>=0&&xx<p.width&&yy<p.height){total++;if(p.skin[yy*p.width+xx])skin++;}
    }return {skin:total?skin/total>.5:false};
  }
  function patchL(data,W0,H0,x,y,r) {
    let sum=0,n=0;for(let yy=Math.round(y-r);yy<=Math.round(y+r);yy++)for(let xx=Math.round(x-r);xx<=Math.round(x+r);xx++){
      if(xx>=0&&yy>=0&&xx<W0&&yy<H0){const i=(yy*W0+xx)*4;sum+=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;n++;}
    }return n?sum/n:0;
  }
  function patchDarkRatio(data,W0,H0,x,y,r,faceL) {
    let dark=0,total=0;for(let yy=Math.round(y-r);yy<=Math.round(y+r);yy++)for(let xx=Math.round(x-r);xx<=Math.round(x+r);xx++){
      if(xx>=0&&yy>=0&&xx<W0&&yy<H0){const i=(yy*W0+xx)*4,L=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;total++;if(L<faceL*.38)dark++;}
    }return total?dark/total:0;
  }
  function localAverage(data,W0,H0,x,y,size) {
    let sum=0,n=0,r=Math.floor(size/2);for(let yy=Math.max(0,y-r);yy<=Math.min(H0-1,y+r);yy++)for(let xx=Math.max(0,x-r);xx<=Math.min(W0-1,x+r);xx++){
      const i=(yy*W0+xx)*4;sum+=(data[i]*.299+data[i+1]*.587+data[i+2]*.114)/255;n++;
    }return n?sum/n:1;
  }
  function patchLip(data,W0,H0,x,y,r) {
    let sat=0;for(let yy=Math.round(y-r);yy<=Math.round(y+r);yy++)for(let xx=Math.round(x-r);xx<=Math.round(x+r);xx++){
      if(xx>=0&&yy>=0&&xx<W0&&yy<H0){const i=(yy*W0+xx)*4;const R=data[i],G=data[i+1],B=data[i+2],max=Math.max(R,G,B),min=Math.min(R,G,B),s=max?((max-min)/max):0;sat=Math.max(sat,s);}
    }return sat>.3;
  }
  function samplePatch(data,W0,H0,x,y,r) {
    let R=0,G=0,B=0,n=0;
    for(let yy=Math.round(y-r);yy<=Math.round(y+r);yy++)for(let xx=Math.round(x-r);xx<=Math.round(x+r);xx++){
      if(xx>=0&&yy>=0&&xx<W0&&yy<H0){const i=(yy*W0+xx)*4;R+=data[i];G+=data[i+1];B+=data[i+2];n++;}
    }return n?[R/n,G/n,B/n]:[255,255,255];
  }

  function assignGlobe() {
    const N=drones.length;if(!N)return;
    const bands=Math.max(1,Math.round(Math.sqrt(N)/1.4));
    const picture=drones.slice().sort((a,b)=>a.ty-b.ty);
    const per=Math.ceil(N/bands);
    const sphere=drones.map((_,i)=>{
      const y=(i/(N-1||1))*2-1;
      const rr=Math.sqrt(Math.max(0,1-y*y));
      const theta=2.399963229728653*Math.max(0,i);
      return {y,rr,theta};
    }).sort((a,b)=>b.y-a.y);
    const pictureBands=[],sphereBands=[];
    for(let b=0;b<bands;b++){pictureBands[b]=picture.slice(b*per,(b+1)*per).sort((a,b)=>a.tx-b.tx);sphereBands[b]=sphere.slice(b*per,(b+1)*per).sort((a,b)=>Math.cos(a.theta)-Math.cos(b.theta));}
    let sphereIndex=0;
    for(let b=0;b<bands;b++){
      const pb=pictureBands[b],sb=sphereBands[b];
      for(let i=0;i<pb.length;i++){
        const sp=sb[i];if(!sp)continue;
        const theta=sp.theta;
        pb[i].globe={x:sp.rr*Math.cos(theta),y:sp.y,z:sp.rr*Math.sin(theta)};
      }
    }
    for(let i=0;i<N;i++)if(!drones[i].globe){
      const y=(i/(N-1||1))*2-1,theta=2.399963229728653*i,rr=Math.sqrt(Math.max(0,1-y*y));
      drones[i].globe={x:rr*Math.cos(theta),y,z:rr*Math.sin(theta)};
    }
  }

  const glyphs={
    "O":[[[1,0],[3,0],[4,1],[4,5],[3,6],[1,6],[0,5],[0,1],[1,0]]],
    "P":[[[0,6],[0,0],[3,0],[4,1],[4,2],[3,3],[0,3]]],
    "A":[[[0,6],[2,0],[4,6]],[[.7,4],[3.3,4]]],"B":[[[0,6],[0,0],[3,0],[4,1],[4,2],[3,3],[0,3]],[[3,3],[4,4],[4,5],[3,6],[0,6]]],
    "C":[[[4,1],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5]]],"D":[[[0,0],[0,6],[2.5,6],[4,4.5],[4,1.5],[2.5,0],[0,0]]],
    "E":[[[4,0],[0,0],[0,6],[4,6]],[[0,3],[3,3]]],"F":[[[4,0],[0,0],[0,6]],[[0,3],[3,3]]],
    "G":[[[4,1],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5],[4,3.5],[2.5,3.5]]],
    "H":[[[0,0],[0,6]],[[4,0],[4,6]],[[0,3],[4,3]]],"I":[[[1,0],[3,0]],[[2,0],[2,6]],[[1,6],[3,6]]],
    "J":[[[4,0],[4,5],[3,6],[1,6],[0,5]]],"K":[[[0,0],[0,6]],[[4,0],[0,3.5]],[[1.3,2.6],[4,6]]],
    "L":[[[0,0],[0,6],[4,6]]],"M":[[[0,6],[0,0],[2,3],[4,0],[4,6]]],"N":[[[0,6],[0,0],[4,6],[4,0]]],
    "Q":[[[1,0],[3,0],[4,1],[4,5],[3,6],[1,6],[0,5],[0,1],[1,0]],[[2.5,4.5],[4,6]]],"R":[[[0,6],[0,0],[3,0],[4,1],[4,2],[3,3],[0,3]],[[2,3],[4,6]]],
    "S":[[[4,1],[3,0],[1,0],[0,1],[0,2],[1,3],[3,3],[4,4],[4,5],[3,6],[1,6],[0,5]]],
    "T":[[[0,0],[4,0]],[[2,0],[2,6]]],"U":[[[0,0],[0,5],[1,6],[3,6],[4,5],[4,0]]],
    "V":[[[0,0],[2,6],[4,0]]],"W":[[[0,0],[1,6],[2,3],[3,6],[4,0]]],"X":[[[0,0],[4,6]],[[4,0],[0,6]]],
    "Y":[[[0,0],[2,3],[4,0]],[[2,3],[2,6]]],"Z":[[[0,0],[4,0],[0,6],[4,6]]],
    "0":[[[1,0],[3,0],[4,1],[4,5],[3,6],[1,6],[0,5],[0,1],[1,0]]],"1":[[[1,1],[2,0],[2,6]],[[1,6],[3,6]]],
    "2":[[[0,1],[1,0],[3,0],[4,1],[4,2],[0,6],[4,6]]],"3":[[[0,1],[1,0],[3,0],[4,1],[4,2],[3,3],[1.5,3]],[[3,3],[4,4],[4,5],[3,6],[1,6],[0,5]]],
    "4":[[[3,6],[3,0],[0,4],[4,4]]],"5":[[[4,0],[0,0],[0,3],[3,3],[4,4],[4,5],[3,6],[0,6]]],
    "6":[[[4,.5],[3,0],[1,0],[0,1],[0,5],[1,6],[3,6],[4,5],[4,4],[3,3],[0,3]]],
    "7":[[[0,0],[4,0],[1.5,6]]],"8":[[[1,3],[0,2],[0,1],[1,0],[3,0],[4,1],[4,2],[3,3],[1,3],[0,4],[0,5],[1,6],[3,6],[4,5],[4,4],[3,3]]],
    "9":[[[4,3],[1,3],[0,2],[0,1],[1,0],[3,0],[4,1],[4,5],[3,6],[1,6]]],
    "-":[[[1,3],[3,3]]],"!":[[[2,0],[2,4.2]],[[2,6],[2,6]]],".":[[[2,6],[2,6]]],
    "♥":[[[2,6],[0,3],[0,1],[1,0],[2,1],[3,0],[4,1],[4,3],[2,6]]]
  };

  function buildNameDots() {
    nameDots=[];
    if(!nameText||!portrait)return;
    const text=nameText.toUpperCase();
    const unit=portrait.textH/6;
    const maxWidth=W*.82;
    let scale=Math.min(unit,maxWidth/(text.length*5.6-1.6));
    const width=text.length*5.6*scale;
    let sx=W*.5-width*.5;
    const sy=portrait.top+portrait.height*portrait.scale+portrait.gap;
    const step=.78*scale;
    for(let ci=0;ci<text.length;ci++){
      const ch=text[ci],glyph=glyphs[ch];
      if(!glyph){sx+=5.6*scale;continue;}
      for(const line of glyph){
        for(let i=0;i<line.length-1;i++){
          const ax=sx+line[i][0]*scale,ay=sy+line[i][1]*scale;
          const bx=sx+line[i+1][0]*scale,by=sy+line[i+1][1]*scale;
          const dx=bx-ax,dy=by-ay,len=Math.sqrt(dx*dx+dy*dy);
          for(let p=0;p<=len;p+=step){
            const t=len?p/len:0,x=ax+dx*t,y=ay+dy*t;
            if(!nameDots.some(q=>{const dxq=q.x-x,dyq=q.y-y;return dxq*dxq+dyq*dyq<(.7*step)*(.7*step);}))nameDots.push({x,y});
          }
        }
      }
      sx+=5.6*scale;
    }
  }

  function addRocket() {
    if(!portrait)return;
    let x,y,tries=0;
    const short=Math.min(W,H),pad=short*.10;
    const px=portrait.left,py=portrait.top,pw=portrait.width*portrait.scale,ph=portrait.height*portrait.scale+portrait.textH+portrait.gap;
    do {
      x=rnd(W*.96,W*.04);y=rnd(H*.80,H*.08);
      tries++;
    } while(tries<30&&(x>px-pad&&x<px+pw+pad&&y>py-pad&&y<py+ph+pad));
    const sx=rnd(W*.96,W*.04),sy=H*.965;
    const flight=rnd(1.5,.9),start=performance.now()/1000;
    rockets.push({x,sx,sy,targetX:x,targetY:y,start,flight,burst:false,sound:false});
    playLaunch(x,y,flight);
  }
  function launchFireworks(t) {
    if(t<6||t>20)return;
    const wall=performance.now()/1000;
    if(wall-lastRocket>rnd(2.2,.9)){
      lastRocket=wall;addRocket();
      if(Math.random()<.35)addRocket();
    }
  }
  function createBurst(x,y) {
    const palette=[[0,30],[45,55],[120,160],[190,210],[280,320],[330,350]];
    const hpair=palette[Math.floor(Math.random()*palette.length)];
    const h=rnd(hpair[1],hpair[0]);
    const willow=Math.random()<.18,count=Math.floor(rnd(190,110));
    const sparks=[];
    for(let i=0;i<count;i++){
      let angle,spd;
      if(i%100<30*.100*1000){} // intentionally no-op; ring logic below
      if(i<count*.30){angle=(i/(count*.30))*Math.PI*2;spd=Math.min(W,H)*rnd(.32,.20);}
      else{angle=Math.random()*Math.PI*2;spd=Math.min(W,H)*rnd(.32,.20);}
      const life=willow?rnd(3.6,2.6):rnd(2.2,1.3);
      sparks.push({x,y,vx:Math.cos(angle)*spd,vy:Math.sin(angle)*spd,life,max:life,drag:willow?1.6:1.1,
        willow:willow,h:h+rnd(8,-8)});
    }
    fireworks.push({x,y,sparks,flash:0.6});
    playBurst(x,y,willow);
  }

  function drawFireworks(dt,nowReal) {
    ctx.save();
    ctx.globalCompositeOperation="lighter";
    for(let i=rockets.length-1;i>=0;i--){
      const r=rockets[i],elapsed=(nowReal-r.start);
      if(elapsed>=r.flight&&!r.burst){r.burst=true;createBurst(r.targetX,r.targetY);}
      if(!r.burst){
        const q=smoothstep(elapsed/r.flight);
        const x=mix(r.sx,r.targetX,q),y=mix(r.sy,r.targetY,q);
        ctx.strokeStyle="rgba(255,220,180,.8)";
        ctx.lineWidth=1.5;
        ctx.beginPath();ctx.moveTo(x,y+10*(1-q));ctx.lineTo(x,y);ctx.stroke();
      }else if(elapsed>r.flight+.1)rockets.splice(i,1);
    }
    for(let fi=fireworks.length-1;fi>=0;fi--){
      const f=fireworks[fi];
      if(f.flash>0){
        f.flash-=dt;
        ctx.save();ctx.globalAlpha=.22*Math.max(0,f.flash/.6);
        const g=ctx.createRadialGradient(f.x,f.y,0,f.x,f.y,Math.min(W,H)*.32);
        g.addColorStop(0,"rgba(255,255,220,1)");g.addColorStop(.15,"rgba(255,220,180,.8)");g.addColorStop(1,"rgba(255,180,100,0)");
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(f.x,f.y,Math.min(W,H)*.32,0,Math.PI*2);ctx.fill();ctx.restore();
      }
      for(let i=f.sparks.length-1;i>=0;i--){
        const s=f.sparks[i];if(s.life<=0){f.sparks.splice(i,1);continue;}
        s.life-=dt;
        s.vx*=Math.exp(-s.drag*dt);s.vy*=Math.exp(-s.drag*dt);s.vy+=H*.09*dt;
        s.x+=s.vx*dt;s.y+=s.vy*dt;
        const lifeLeft=1-s.life/s.max;
        let alpha=Math.pow(1-s.life/s.max,1.5);
        if(s.life/s.max<.4)alpha*=.6+.4*Math.sin(40*s.life);
        ctx.globalAlpha=clamp(alpha,0,1);
        ctx.strokeStyle=s.willow?"rgb(255,200,120)":`hsl(${s.h},100%,64%)`;
        ctx.lineWidth=1.8;ctx.lineCap="round";
        ctx.beginPath();ctx.moveTo(s.x-s.vx*.07,s.y-s.vy*.07);ctx.lineTo(s.x,s.y);ctx.stroke();
      }
      if(f.sparks.length===0&&f.flash<=0)fireworks.splice(fi,1);
    }
    ctx.restore();
  }

  function drawScene(t,saveFrame=false) {
    ctx.setTransform(DPR,0,0,DPR,0,0);
    ctx.clearRect(0,0,W,H);
    const sky=ctx.createLinearGradient(0,0,0,H*.965);
    sky.addColorStop(0,"#010207");sky.addColorStop(1,"#0a0b1a");
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);

    const dt=1/60;
    drawFireworks(dt,performance.now()/1000);
    ctx.drawImage(skyline,0,0,skyline.width/DPR,skyline.height/DPR);

    if(!portrait||drones.length===0)return;
    const blockCX=portrait.blockCX,blockCY=portrait.blockCY;
    const radius=.4*Math.min(portrait.blockWidth,portrait.blockHeight);
    const rot=2*Math.PI*(smootherstep((t-1.5)/6.5)+smootherstep((t-19.6)/6.5));
    const breathe=saveFrame?1:1+.007*Math.sin(2*Math.PI*t/4.8);
    const lift=saveFrame?0:-.003*portrait.height*portrait.scale;
    buildNameDots();

    ctx.save();
    ctx.globalCompositeOperation="source-over";
    ctx.lineCap="round";
    for(const dr of drones){
      let x,y,a=1;
      if(t<1.2){
        const s=smoothstep(clamp((t-dr.stagger*2.5)/.5,0,1));
        x=drLaunchX(dr),y=H*.975+drLaunchRow(dr)*H*.0016;
        a=.5*s;
      }else if(t<4){
        const q=smootherstep(clamp(((t-1.2)/2.8-dr.stagger)/(1-dr.stagger),0,1));
        const gx=blockCX+dr.globe.x*radius*Math.cos(rot)-dr.globe.z*radius*Math.sin(rot);
        const angle=rot,cz=dr.globe.z*Math.cos(angle)-dr.globe.x*Math.sin(angle),sx=dr.globe.x*Math.cos(angle)+dr.globe.z*Math.sin(angle);
        const px=blockCX+sx*radius*1.25,py=blockCY+(dr.globe.y*radius)*1.25;
        x=mix(drLaunchX(dr),px,q);y=mix(H*.975+drLaunchRow(dr)*H*.0016,py,q);a=.5+.5*q;
      }else if(t<4.8){
        const sx=dr.globe.x*Math.cos(rot)+dr.globe.z*Math.sin(rot);
        const cz=-dr.globe.x*Math.sin(rot)+dr.globe.z*Math.cos(rot);
        x=blockCX+sx*radius*1.25;y=blockCY+dr.globe.y*radius*1.25;a=.35+.65*(cz+1)/2;
      }else if(t<8.3){
        const q=smootherstep(clamp((t-4.8)/3.5,0,1));
        const sx=dr.globe.x*Math.cos(rot)+dr.globe.z*Math.sin(rot),cz=-dr.globe.x*Math.sin(rot)+dr.globe.z*Math.cos(rot);
        const gx=blockCX+sx*radius*1.25,gy=blockCY+dr.globe.y*radius*1.25;
        x=mix(gx,dr.tx,q);y=mix(gy,dr.ty,q);a=mix(.35+.65*(cz+1)/2,1,q);
      }else if(t<19.3){
        x=portrait.left+(dr.d.sx*portrait.scale);y=portrait.top+(dr.d.sy*portrait.scale);
        x=(x-portrait.left)*breathe+portrait.left;y=(y-portrait.top)*breathe+portrait.top-lift;
        if(dr.d.kind==="line"){
          const p=portrait;let w=clamp(dr.d.sy/p.height,0,1);
          const outside=clamp(Math.abs(dr.d.sx-p.faceCx)/(p.faceW*.8),0,1);
          w*=outside;
          x+=w*(3.4*Math.sin(1.1*t-dr.d.sy*.011)+Math.sin(2.3*t+dr.d.sy*.03))+w*dr.side*1.1*Math.sin(.55*t-dr.d.sy*.0055);
          y+=w*.6*Math.sin(1.1*t-dr.d.sy*.011+1.3);
        }
        a=dr.baseAlpha;
      }else if(t<22.8){
        const q=smootherstep(clamp((t-19.3)/3.5,0,1));
        const sx=dr.globe.x*Math.cos(rot)+dr.globe.z*Math.sin(rot),cz=-dr.globe.x*Math.sin(rot)+dr.globe.z*Math.cos(rot);
        const gx=blockCX+sx*radius*1.25,gy=blockCY+dr.globe.y*radius*1.25;
        x=mix(dr.tx,gx,q);y=mix(dr.ty,gy,q);a=mix(1,.35+.65*(cz+1)/2,q);
      }else{
        const q=smootherstep(clamp((t-22.8)/3.4,0,1));
        x=mix(drLaunchXForGlobe(dr,rot,blockCX,blockCY,radius),drLaunchX(dr),q);
        y=mix(drLaunchGlobeY(dr,rot,blockCY,radius),H*.975+drLaunchRow(dr)*H*.0016,q);
        a=.5*(1-smoothstep(clamp((t-26)/1,0,1)));
      }
      if(saveFrame&&t===14){x=(portrait.left+dr.d.sx*portrait.scale);y=(portrait.top+dr.d.sy*portrait.scale);}
      let color=dr.d.c;
      ctx.globalAlpha=clamp(a,0,1);
      ctx.fillStyle=`rgb(${color[0]|0},${color[1]|0},${color[2]|0})`;
      const R=Math.max(1.4,portrait.sp*.2);
      ctx.beginPath();ctx.arc(x,y,R,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=`rgb(${mix(color[0],255,.7)|0},${mix(color[1],255,.7)|0},${mix(color[2],255,.7)|0})`;
      ctx.beginPath();ctx.arc(x,y,R*.58,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
    drawNameDots();
  }

  function drLaunchIndex(dr){return drones.indexOf(dr);}
  function drLaunchX(dr){const i=drLaunchIndex(dr),N=Math.max(1,drones.length),cols=Math.ceil(Math.sqrt(N)),col=i%cols;return W*(.06+col/cols*.88);}
  function drLaunchRow(dr){return Math.floor(drLaunchIndex(dr)/Math.ceil(Math.sqrt(drones.length)));}
  function drLaunchXForGlobe(dr,rot,cx,cy,r){const sx=dr.globe.x*Math.cos(rot)+dr.globe.z*Math.sin(rot);return cx+sx*r*1.25;}
  function drLaunchGlobeY(dr,rot,cy,r){return cy+dr.globe.y*r*1.25;}

  function drawNameDots(){
    ctx.save();
    ctx.fillStyle="rgb(255,196,140)";
    for(const d of nameDots){
      ctx.globalAlpha=1;
      ctx.beginPath();ctx.arc(d.x,d.y,Math.max(1.4,portrait.sp*.2),0,Math.PI*2);ctx.fill();
      ctx.fillStyle="rgb(255,196,140)";
    }
    ctx.restore();
  }

  let lastFrame=performance.now()/1000,loopT=0;
  function animate(real) {
    const now=real/1000;
    const dt=Math.min(.05,now-lastFrame);lastFrame=now;
    loopT=((now-(startTime/1000))%27+27)%27;
    launchFireworks(loopT);
    drawScene(loopT,false);
    requestAnimationFrame(animate);
  }

  function loadImage(src) {
    photoSrc=src;
    const img=new Image();
    img.onload=()=>{
      try{
        portrait=processImage(img);
        welcome.hidden=true;
        rebuildPortrait();
        startTime=performance.now();
      }catch(e){console.error("Photo processing failed",e);showWelcome();}
    };
    img.onerror=()=>showWelcome();
    img.src=src;
  }
  function showWelcome(){
    welcome.hidden=false;
    portrait=null;drones=[];
  }

  function saveImage(){
    if(!portrait||saveLock)return;
    saveLock=true;
    const oldFireworks=fireworks,oldRockets=rockets;
    fireworks=[];rockets=[];
    const px=portrait.left,py=portrait.top,pw=portrait.width*portrait.scale,ph=portrait.height*portrait.scale;
    const cx=px+pw*.5,cy=py+ph*.5,short=Math.min(W,H),ring=Math.max(short*.12,Math.min(pw,ph)*.72);
    for(let i=0;i<6;i++){const a=i/6*Math.PI*2,x=cx+Math.cos(a)*ring,y=cy+Math.sin(a)*ring*.75;createBurst(x,y);}
    drawScene(14,true);
    for(let i=0;i<33;i++){drawFireworks(1/60,performance.now()/1000+.55);}
    const link=document.createElement("a");
    const safe=(nameText||"portrait").replace(/[<>:"/\\|?*]+/g,"").trim().replace(/\s+/g,"-")||"portrait";
    link.download=safe+"-drone-show.png";
    link.href=canvas.toDataURL("image/png");
    link.click();
    fireworks=oldFireworks;rockets=oldRockets;
    saveLock=false;
  }

  function applyPhotoFile(file){
    if(!file||!file.type.startsWith("image/"))return;
    const reader=new FileReader();
    reader.onload=()=>loadImage(reader.result);
    reader.readAsDataURL(file);
  }
  choosePhoto.onclick=()=>fileInput.click();
  fileInput.onchange=e=>applyPhotoFile(e.target.files[0]);
  welcomeName.onchange=()=>{setNameValue(welcomeName.value);if(portrait)rebuildPortrait();}
  document.addEventListener("dragover",e=>e.preventDefault());
  document.addEventListener("drop",e=>{e.preventDefault();applyPhotoFile(e.dataTransfer.files[0]);});

  function reveal(){startTime=performance.now()-4800;}
  function replay(){startTime=performance.now();fireworks=[];rockets=[];}
  function toggleSound(){
    initAudio();
    soundOn=!soundOn;
    localStorage.setItem("droneShowSound",soundOn?"1":"0");
    setIcon(soundOn);
    if(soundOn&&audio&&audio.state==="suspended")audio.resume();
  }
  controls.addEventListener("click",e=>{
    const button=e.target.closest("button");if(!button)return;
    switch(button.dataset.action){
      case "photo":fileInput.click();break;
      case "name":{const v=prompt("Name to write in drones:",nameText);if(v!==null){setNameValue(v);rebuildPortrait();}}break;
      case "replay":replay();break;
      case "save":saveImage();break;
      case "sound":toggleSound();break;
    }
  });
  canvas.addEventListener("click",e=>{
    reveal();
    if(soundOn&&audio&&audio.state==="suspended")audio.resume();
  });
  window.addEventListener("keydown",e=>{
    if(e.target===welcomeName)return;
    switch(e.key.toLowerCase()){case "u":fileInput.click();break;case "n":{const v=prompt("Name to write in drones:",nameText);if(v!==null){setNameValue(v);rebuildPortrait();}}break;case "r":replay();break;case "s":saveImage();break;case "m":toggleSound();break;}
  });

  function showControls(){
    controls.classList.remove("hidden");
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>controls.classList.add("hidden"),2800);
  }
  ["mousemove","touchstart","touchmove"].forEach(ev=>window.addEventListener(ev,showControls,{passive:true}));
  showControls();
  window.addEventListener("resize",resize);

  const qPhoto=params.get("photo");
  const initial=qPhoto||(window.PHOTO_SRC&&window.PHOTO_SRC.indexOf("base64")>=0?window.PHOTO_SRC:"");
  setNameValue(nameText);
  soundOn=localStorage.getItem("droneShowSound")==="1";
  setIcon(soundOn);
  resize();
  if(initial)loadImage(initial);else showWelcome();
  requestAnimationFrame(animate);
})();
