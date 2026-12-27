// Pixel art elaborado (48x56) desenhado em código, com poses próprias:
// parado, andar 4 quadros, atacar, pular e rolar enrolado (não gira a arte).
(function () {
  const W = 48, H = 56;
  const cache = new Map();

  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
    return `rgb(${c(n >> 16)},${c((n >> 8) & 255)},${c(n & 255)})`;
  }

  function makeCanvas() {
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    return c;
  }

  function draw(entity, isEnemy, pose, frame) {
    const key = [isEnemy ? entity.type : entity.classId, entity.factionId || "",
      pose, frame, entity.hurtTimer > 0 ? "hurt" : ""].join("|");
    if (cache.has(key)) return cache.get(key);

    const canvas = makeCanvas();
    const x = canvas.getContext("2d");
    const skin = { human:"#e8b48c", orc:"#7fae5a", monkey:"#b08968", elf:"#f2d5b8",
      dwarf:"#e0a878", draconian:"#c06a7a" }[entity.factionId] || "#7fae5a";
    const cloth = { knight:"#315a9e", archer:"#3f7a3a", healer:"#e8e2d0",
      mage:"#5b3a8c", rogue:"#334155" }[entity.classId] || entity.color || "#6b4a2f";
    const hurt = entity.hurtTimer > 0;
    const P = {
      out:"#17131f", skin: hurt ? "#fff" : skin, skinD: shade(skin, .72),
      cloth: hurt ? "#fff" : cloth, clothD: shade(cloth, .62), clothL: shade(cloth, 1.28),
      armor: hurt ? "#fff" : "#aeb9c9", armorD:"#6d7a8c", armorL:"#e6edf7",
      gold:"#e8b84b", brown:"#6b4a2f", brownD:"#46301d", white:"#f4f1e6",
      red:"#b83a3a", purple:"#b07fe8", green:"#78c850",
    };
    const R = (a,b,w,h,c) => { x.fillStyle=c; x.fillRect(a,b,w,h); };
    const E = (a,b,rx,ry,c) => { x.fillStyle=c; x.beginPath(); x.ellipse(a,b,rx,ry,0,0,Math.PI*2); x.fill(); };
    const L = (a,b,c2,d,w,col) => { x.strokeStyle=col; x.lineWidth=w; x.lineCap="round";
      x.beginPath(); x.moveTo(a,b); x.lineTo(c2,d); x.stroke(); };
    const OUT = (a,b,w,h) => { x.strokeStyle=P.out; x.lineWidth=1.6; x.strokeRect(a,b,w,h); };

    const walk = pose === "walk" ? [0,1,0,-1][frame] : 0;
    const bob = pose === "walk" ? [0,-1.4,0,-1.4][frame] : pose === "idle" ? Math.sin(frame)*0.5 : 0;
    const atk = pose === "attack" ? frame : 0; // 0..1

    // ---------- ROLAR: corpo enrolado, membros giram em volta do centro ----------
    if (pose === "roll") {
      const t = frame; // 0..1 progresso
      const cx = 24, cy = 38;
      // capa arrastando atrás
      E(cx-13, cy+6, 12, 6, P.clothD);
      E(cx-16, cy+9, 8, 4, P.cloth);
      // tronco enrolado (arco de segmentos)
      for (let i=0;i<7;i++) {
        const a = t*Math.PI*2 + i*0.62;
        E(cx+Math.cos(a)*9, cy+Math.sin(a)*8, 7.5, 6.5, i%2 ? P.cloth : P.clothL);
      }
      E(cx, cy, 10, 9, P.cloth);
      E(cx-3, cy-3, 6, 5, P.clothL);
      // cabeça encolhida girando junto
      const ha = t*Math.PI*2 - 0.7;
      const hx = cx+Math.cos(ha)*11, hy = cy+Math.sin(ha)*10;
      E(hx, hy, 6, 5.5, P.skin);
      E(hx, hy-3, 6, 3.5, entity.classId==="mage" ? P.cloth : P.brown);
      // pernas dobradas e braços segurando
      const la = t*Math.PI*2 + 2.2;
      L(cx, cy, cx+Math.cos(la)*14, cy+Math.sin(la)*12, 5, P.brown);
      L(cx, cy, cx+Math.cos(la+0.8)*13, cy+Math.sin(la+0.8)*11, 5, P.skinD);
      E(cx+Math.cos(la)*15, cy+Math.sin(la)*13, 3.4, 2.6, P.brownD);
      // arma colada no corpo
      L(cx+4, cy-6, cx+15, cy-13, 2.4, P.armorL);
      cache.set(key, canvas);
      return canvas;
    }

    // ---------- LOBO ----------
    if (entity.type === "wolf") {
      const lp = pose === "walk" ? walk*3 : 0;
      E(25, 34+bob, 16, 8, "#7d8798"); E(25, 31+bob, 15, 6, "#98a3b5");
      E(10, 29+bob, 7, 6, "#8b96a8"); // cabeça
      R(2, 31+bob, 8, 4, "#6d7889"); R(2, 34+bob, 4, 2, P.out); // focinho
      R(7, 20+bob, 3, 6, "#6d7889"); R(12, 20+bob, 3, 6, "#7d8798"); // orelhas
      R(8, 28+bob, 2, 2, P.gold); // olho
      L(39, 30+bob, 47, 24+bob+walk, 4, "#6d7889"); // cauda
      for (const [lx, ph] of [[15,lp],[21,-lp],[31,-lp],[37,lp]]) {
        L(lx, 40, lx+ph, 52, 4.4, "#6d7889");
        R(lx+ph-2, 51, 6, 3, "#525c6b");
      }
      cache.set(key, canvas);
      return canvas;
    }

    const bulk = entity.type === "boss" ? 1.32 : entity.type === "orc" || entity.type === "shieldOrc" ? 1.18
      : entity.factionId === "dwarf" ? 0.92 : 1;
    const cx = 24;
    const hipY = 38 + bob;
    const shoulderY = 22 + bob;
    const headY = 13 + bob;

    // capa
    if (!isEnemy || entity.type === "shaman") {
      x.fillStyle = P.clothD;
      x.beginPath();
      x.moveTo(cx-9*bulk, shoulderY);
      x.quadraticCurveTo(cx-14*bulk, hipY+8, cx-7, 53);
      x.lineTo(cx+8, 53);
      x.quadraticCurveTo(cx+13*bulk, hipY+8, cx+9*bulk, shoulderY);
      x.closePath(); x.fill();
      x.fillStyle = P.cloth;
      x.beginPath();
      x.moveTo(cx-7*bulk, shoulderY+2);
      x.quadraticCurveTo(cx-10*bulk, hipY+8, cx-5, 51);
      x.lineTo(cx+6, 51);
      x.quadraticCurveTo(cx+10*bulk, hipY+8, cx+7*bulk, shoulderY+2);
      x.closePath(); x.fill();
    }
    // cauda
    if (entity.factionId === "monkey" || entity.factionId === "draconian") {
      x.strokeStyle = entity.factionId === "monkey" ? "#8a6a4a" : "#7a4a8c";
      x.lineWidth = 3.4; x.lineCap = "round";
      x.beginPath(); x.moveTo(cx-8, hipY);
      x.quadraticCurveTo(cx-19, hipY+4, cx-17, hipY-9+walk*2); x.stroke();
    }

    // pernas com passada / pulo encolhido
    const jump = pose === "jump";
    const legSwing = jump ? 4 : walk*5;
    for (const side of [-1,1]) {
      const hipX = cx + side*4.4*bulk;
      const footX = hipX + (side<0 ? legSwing : -legSwing);
      const footY = jump ? 49 : 53 - Math.max(0, (side<0?walk:-walk))*2.4;
      const kneeX = (hipX+footX)/2 + side*1.6;
      L(hipX, hipY, kneeX, (hipY+footY)/2, 6*bulk, P.brownD);
      L(kneeX, (hipY+footY)/2, footX, footY-2, 5*bulk, P.brown);
      R(footX-3, footY-3, 7, 3.4, entity.classId==="knight" ? P.armorD : P.brownD);
      R(footX-3, footY-3, 7, 1.2, P.armorL);
    }

    // tronco com placas/sombreamento
    const torsoW = 15*bulk;
    R(cx-torsoW/2, shoulderY, torsoW, hipY-shoulderY+3, P.cloth);
    R(cx-torsoW/2, shoulderY, torsoW*0.34, hipY-shoulderY+3, P.clothL);
    R(cx+torsoW*0.18, shoulderY, torsoW*0.32, hipY-shoulderY+3, P.clothD);
    OUT(cx-torsoW/2, shoulderY, torsoW, hipY-shoulderY+3);
    if (entity.classId === "knight" || entity.type === "boss" || entity.type === "shieldOrc") {
      R(cx-torsoW/2+1, shoulderY+1, torsoW-2, 9, P.armor);
      R(cx-torsoW/2+1, shoulderY+1, 4, 9, P.armorL);
      R(cx+torsoW/2-5, shoulderY+1, 4, 9, P.armorD);
      R(cx-1, shoulderY+2, 2, 7, P.gold);
      R(cx-torsoW/2+1, shoulderY+11, torsoW-2, 2, P.armorD);
    }
    if (entity.classId === "healer") { R(cx-1.4, shoulderY+2, 2.8, 11, P.gold); R(cx-4, shoulderY+5, 8, 2.4, P.gold); }
    if (entity.classId === "mage") { R(cx-2, shoulderY+3, 4, 4, P.purple); }
    // cinto e fivela
    R(cx-torsoW/2, hipY-2, torsoW, 3.4, P.brownD);
    R(cx-2.4, hipY-2, 4.8, 3.4, P.gold);
    // saia/túnica
    x.fillStyle = P.clothD;
    x.beginPath();
    x.moveTo(cx-torsoW/2, hipY+1); x.lineTo(cx+torsoW/2, hipY+1);
    x.lineTo(cx+torsoW/2-2, hipY+7); x.lineTo(cx-torsoW/2+2, hipY+7);
    x.closePath(); x.fill();

    // braços segmentados (balançam opostos às pernas; ataque levanta)
    for (const side of [-1,1]) {
      const sx = cx + side*(torsoW/2+1.5);
      const swing = jump ? -6 : (side<0 ? -walk : walk)*3.4;
      const raise = atk && side>0 ? -13*atk : 0;
      const hx = sx + side*3 + swing*0.4 + atk*(side>0?5:0);
      const hy = shoulderY + 13 + swing + raise;
      E(sx, shoulderY+2.4, 4.6*bulk, 4.2, entity.classId==="knight" ? P.armor : P.clothD);
      E(sx-1, shoulderY+1, 2.4, 2, P.armorL);
      L(sx, shoulderY+4, hx, hy, 5*bulk, P.skinD);
      E(hx, hy, 3, 2.8, P.skin);
    }

    // cabeça
    const headR = entity.type === "goblin" || entity.type === "goblinArcher" ? 7.4 : 6.8*bulk;
    if (entity.factionId === "elf" || entity.type?.startsWith("goblin")) {
      x.fillStyle = P.skin;
      for (const side of [-1,1]) {
        x.beginPath();
        x.moveTo(cx+side*headR*0.7, headY-2);
        x.lineTo(cx+side*(headR+7), headY-6);
        x.lineTo(cx+side*headR*0.8, headY+2);
        x.closePath(); x.fill();
      }
    }
    E(cx, headY, headR, headR*0.94, P.skin);
    E(cx-headR*0.34, headY-headR*0.3, headR*0.42, headR*0.34, shade(skin,1.14));
    // olhos/sobrancelha/boca
    R(cx-3.6, headY-0.6, 2, 2.4, P.out); R(cx+1.8, headY-0.6, 2, 2.4, P.out);
    R(cx-4, headY-2.6, 3, 1.1, P.out); R(cx+1.4, headY-2.6, 3, 1.1, P.out);
    R(cx-1.6, headY+3.4, 3.4, 1.1, shade(skin,.55));
    if (entity.factionId === "orc" || isEnemy) { // presas
      R(cx-3.4, headY+2.4, 1.6, 3, P.white); R(cx+2, headY+2.4, 1.6, 3, P.white);
    }
    if (entity.factionId === "dwarf") { // barba cheia
      E(cx, headY+5.4, 6.4, 6.8, "#a85f32"); E(cx-2, headY+3.4, 3.4, 4.6, "#c47a42");
      R(cx-1, headY+6, 2, 6, "#8a4d26");
    }
    if (entity.factionId === "draconian" || entity.type === "boss") { // chifres
      x.strokeStyle = "#e8dcc0"; x.lineWidth = 3; x.lineCap="round";
      for (const side of [-1,1]) {
        x.beginPath(); x.moveTo(cx+side*4.6, headY-5);
        x.quadraticCurveTo(cx+side*10, headY-10, cx+side*8, headY-14); x.stroke();
      }
    }
    // cabelo / capuz / chapéu / elmo / máscara
    if (entity.classId === "mage") {
      x.fillStyle = P.cloth;
      x.beginPath(); x.moveTo(cx-9, headY-4); x.lineTo(cx+2.4, headY-17); x.lineTo(cx+9, headY-4);
      x.closePath(); x.fill();
      E(cx, headY-4.4, 10.4, 2.8, P.clothD);
      R(cx+1, headY-13, 2.2, 2.2, P.gold);
    } else if (entity.classId === "rogue" || entity.classId === "archer" || entity.type?.startsWith("goblin")) {
      x.fillStyle = P.clothD;
      x.beginPath(); x.arc(cx, headY-1.4, headR+1.8, Math.PI, Math.PI*2); x.fill();
      R(cx-headR-1.8, headY-2.4, 3.4, 8, P.clothD); R(cx+headR-1.6, headY-2.4, 3.4, 8, P.clothD);
    } else if (entity.classId === "knight" || entity.type === "shieldOrc") {
      x.fillStyle = P.armor;
      x.beginPath(); x.arc(cx, headY-1.8, headR+1.2, Math.PI, Math.PI*2); x.fill();
      R(cx-headR-1.2, headY-3, (headR+1.2)*2, 2.2, P.armorD);
      R(cx-1, headY-headR-4.6, 2, 5, P.red);
    } else if (entity.type === "shaman") {
      E(cx, headY-1, headR+1, headR, P.white);
      R(cx-4, headY-2.4, 2.6, 3.4, P.out); R(cx+1.6, headY-2.4, 2.6, 3.4, P.out);
      R(cx-2.4, headY+3.6, 1.4, 3.4, P.white); R(cx+1.2, headY+3.6, 1.4, 3.4, P.white);
      for (const side of [-1,1]) L(cx+side*6, headY-6, cx+side*10, headY-12, 2.4, P.red);
    } else if (entity.classId === "healer") {
      x.fillStyle = P.white;
      x.beginPath(); x.arc(cx, headY-1.6, headR+2, Math.PI, Math.PI*2); x.fill();
      R(cx-headR-2, headY-2.6, 3.6, 11, P.white); R(cx+headR-1.6, headY-2.6, 3.6, 11, P.white);
      R(cx-1.2, headY-headR-3.4, 2.4, 3, P.gold);
    } else {
      E(cx, headY-headR*0.52, headR*0.96, headR*0.52, entity.factionId==="elf" ? "#d8dee8" : P.brown);
    }

    // arma por classe/tipo, com pose de ataque
    const handX = cx + torsoW/2 + 4 + atk*5;
    const handY = shoulderY + 13 - atk*13;
    if (entity.classId === "knight" || entity.type === "orc" || entity.type === "goblin") {
      const tipX = handX + 9 + atk*5, tipY = handY - 12 + atk*17;
      L(handX, handY, tipX, tipY, 3, P.armorL);
      L(handX, handY, tipX, tipY, 1.2, P.white);
      L(handX-3, handY+2, handX+3, handY-2, 2.4, P.gold);
      if (entity.classId === "knight") { // escudo com emblema
        R(cx-torsoW/2-8, shoulderY+5, 9, 15, "#315a9e");
        R(cx-torsoW/2-8, shoulderY+5, 9, 2.4, P.armorL);
        E(cx-torsoW/2-3.5, shoulderY+12.4, 2.6, 3.4, P.gold);
        OUT(cx-torsoW/2-8, shoulderY+5, 9, 15);
      }
    } else if (entity.classId === "archer" || entity.type === "goblinArcher") {
      x.strokeStyle = P.brown; x.lineWidth = 2.6;
      x.beginPath(); x.arc(handX+2, handY-3, 11, -1.25, 1.25); x.stroke();
      L(handX+5.4, handY-13.4, handX+5.4, handY+7.4, 1, P.white);
      if (atk) L(handX-6, handY-3, handX+13, handY-3, 1.8, P.brownD);
      R(cx-torsoW/2-4, shoulderY-4, 4.4, 9, P.brownD); // aljava
      L(cx-torsoW/2-3, shoulderY-4, cx-torsoW/2-5, shoulderY-9, 1.6, P.white);
      L(cx-torsoW/2-1, shoulderY-4, cx-torsoW/2-2, shoulderY-10, 1.6, P.white);
    } else if (entity.classId === "rogue") {
      for (const side of [-1,1]) {
        const hx2 = cx + side*(torsoW/2+4);
        L(hx2, shoulderY+13, hx2+side*(6+atk*4), shoulderY+7+atk*8, 2.6, P.armorL);
      }
    } else if (entity.classId === "healer" || entity.classId === "mage" || entity.type === "shaman") {
      L(handX, handY+13, handX+2, handY-15, 2.8, P.brown);
      const orb = entity.classId === "mage" ? P.purple : entity.type === "shaman" ? "#57c8e8" : P.gold;
      E(handX+2.4, handY-17.4, 4.2, 4.2, orb);
      E(handX+1.2, handY-18.6, 1.7, 1.7, P.white);
      if (atk) { E(handX+2.4, handY-17.4, 7, 7, "rgba(255,220,120,0.35)"); }
    } else if (entity.type === "shieldOrc") {
      R(cx+7, shoulderY+1, 15, 27, "#5a4632");
      R(cx+7, shoulderY+1, 15, 3, P.armorD);
      R(cx+13, shoulderY+6, 3, 16, P.red);
      OUT(cx+7, shoulderY+1, 15, 27);
    } else if (entity.type === "boss") {
      L(handX, handY+8, handX+5, handY-16, 3.4, P.brownD);
      x.fillStyle = P.armor;
      x.beginPath();
      x.moveTo(handX+5, handY-17); x.quadraticCurveTo(handX+17, handY-13, handX+15, handY-2);
      x.quadraticCurveTo(handX+9, handY-6, handX+5, handY-4);
      x.closePath(); x.fill();
      R(handX+11, handY-11, 2.4, 5, P.red);
    }
    if (atk > 0.2) { // arco do golpe
      x.strokeStyle = "rgba(255,255,255,0.85)"; x.lineWidth = 2.2;
      x.beginPath(); x.arc(cx+8, shoulderY+8, 17, -1.1+atk*1.4, -0.2+atk*1.4); x.stroke();
    }

    cache.set(key, canvas);
    return canvas;
  }

  window.drawDetailedSprite = function (ctx, entity, isEnemy, r, scale, dirX, moving) {
    let pose = "idle", frame = Math.floor(performance.now() / 700) % 2;
    if (entity.rollTimer > 0) { pose = "roll"; frame = Math.round((0.34 - entity.rollTimer) / 0.34 * 20) / 20; }
    else if ((entity.z || 0) > 4) pose = "jump";
    else if (entity.attackAnim > 0) { pose = "attack"; frame = Math.round((0.24 - entity.attackAnim) / 0.24 * 10) / 10; }
    else if (moving) { pose = "walk"; frame = Math.floor(performance.now() / 115 + entity.x * 0.05) % 4; }
    const sprite = draw(entity, isEnemy, pose, frame);
    const height = r * (entity.type === "boss" ? 3.9 : entity.type === "wolf" ? 3.1 : 4.15) * scale;
    const width = height * W / H;
    ctx.save();
    ctx.translate(entity.x, entity.y - (entity.z || 0) + r * 0.94);
    ctx.scale(dirX < -0.18 ? -1 : 1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, -width/2, -height, width, height);
    ctx.restore();
    return true;
  };
})();
