const POEMA = `
lo que resta
De día las manos no son mías.
A las ocho pertenecen.
Tú querías hacer.
Te dieron un horario.
El arte esa sed que no eligió al sediento.
Toda la semana hago la semana.
Por eso creo.
Ella soñó con la forma exacta.
Alguien firmó su tiempo por ella.
Duele no ser barro mientras se labura.
En este lado del mundo aprender a crear
significa robarle diez minutos al turno.
Significa.
Yo que vengo de manos sin nombre
pinto para saber que estuve.
El mercado no sabe tu nombre artístico.
Sabe el número de horas.
Solo el número.
Qué es hacer arte cuando el cuerpo fue comprado a las ocho.
la obra incompleta.
el talento está.
falta el martes.
Toda la semana vendo la semana.
Palabra por palabra escribo lo que sobra.
`;

const N        = 750;
const REP_R    = 160;
const REP_F    = 5;
const SPRING_K = 0.018;
const DAMPING  = 0.94;
const FONT_MIN = 7;
const FONT_MAX = 21;

let particles = [];
let handPose, video;
let hands = [];
let figBuffer;
let currentScale = 1.0;
let scaleVel = 0;
const words = POEMA.trim().split(/\s+/).filter(w => w.length > 0);

function preload() {
  handPose = ml5.handPose({ maxHands: 2 });
}

function setup() {
  pixelDensity(1);
  createCanvas(windowWidth, windowHeight);
  textFont('monospace');
  video = createCapture(VIDEO);
  video.size(320, 240);
  video.hide();
  handPose.detectStart(video, (r) => { hands = r; });
  buildFigure();
}

function buildFigure() {
  figBuffer = createGraphics(width, height);
  drawSilhouette(figBuffer);
  figBuffer.loadPixels();
  let positions = sampleFromBuffer(figBuffer, N);
  particles = positions.map((pos, i) => ({
    word:  words[i % words.length],
    baseX: pos.x,
    baseY: pos.y,
    homeX: pos.x,
    homeY: pos.y,
    x:     pos.x,
    y:     pos.y,
    vx:    0,
    vy:    0,
    size:  map(pos.br, 25, 255, FONT_MIN, FONT_MAX),
    alpha: map(pos.br, 25, 255, 80, 252),
  }));
}

function drawSilhouette(g) {
  g.background(0);
  g.noStroke();

  const u  = min(g.width, g.height) * 0.22;
  const cx = g.width  / 2;
  const cy = g.height / 2 + u * 0.10;

  // --- sombra en el suelo ---
  g.fill(28);
  g.ellipse(cx, cy + u * 0.80, u * 1.60, u * 0.14);

  // --- piernas: forma base completa ---
  // masa principal de las piernas cruzadas
  g.fill(158);
  g.beginShape();
    g.vertex(cx - u * 0.40, cy - u * 0.05);
    g.bezierVertex(
      cx - u * 0.18, cy - u * 0.12,
      cx + u * 0.18, cy - u * 0.12,
      cx + u * 0.40, cy - u * 0.05
    );
    g.bezierVertex(
      cx + u * 0.58, cy + u * 0.08,
      cx + u * 0.85, cy + u * 0.38,
      cx + u * 0.84, cy + u * 0.58
    );
    g.bezierVertex(
      cx + u * 0.55, cy + u * 0.70,
      cx + u * 0.18, cy + u * 0.72,
      cx,            cy + u * 0.72
    );
    g.bezierVertex(
      cx - u * 0.18, cy + u * 0.72,
      cx - u * 0.55, cy + u * 0.70,
      cx - u * 0.84, cy + u * 0.58
    );
    g.bezierVertex(
      cx - u * 0.85, cy + u * 0.38,
      cx - u * 0.58, cy + u * 0.08,
      cx - u * 0.40, cy - u * 0.05
    );
  g.endShape(CLOSE);

  // superficie superior del regazo (iluminada desde arriba)
  g.fill(198);
  g.ellipse(cx, cy + u * 0.10, u * 0.82, u * 0.20);

  // rodilla izquierda
  g.fill(185);
  g.ellipse(cx - u * 0.76, cy + u * 0.32, u * 0.34, u * 0.24);
  g.fill(210);
  g.ellipse(cx - u * 0.78, cy + u * 0.26, u * 0.18, u * 0.12);

  // rodilla derecha
  g.fill(165);
  g.ellipse(cx + u * 0.76, cy + u * 0.32, u * 0.34, u * 0.24);
  g.fill(188);
  g.ellipse(cx + u * 0.74, cy + u * 0.26, u * 0.16, u * 0.11);

  // sombra del cruce central
  g.fill(0, 0, 0, 88);
  g.ellipse(cx, cy + u * 0.24, u * 0.40, u * 0.18);

  // pie izquierdo (asoma a la derecha)
  g.fill(148);
  g.beginShape();
    g.vertex(cx + u * 0.84, cy + u * 0.50);
    g.bezierVertex(
      cx + u * 0.96, cy + u * 0.54,
      cx + u * 0.98, cy + u * 0.66,
      cx + u * 0.88, cy + u * 0.72
    );
    g.bezierVertex(
      cx + u * 0.76, cy + u * 0.76,
      cx + u * 0.62, cy + u * 0.72,
      cx + u * 0.60, cy + u * 0.62
    );
    g.bezierVertex(
      cx + u * 0.58, cy + u * 0.54,
      cx + u * 0.68, cy + u * 0.48,
      cx + u * 0.84, cy + u * 0.50
    );
  g.endShape(CLOSE);

  // pie derecho (asoma a la izquierda)
  g.fill(162);
  g.beginShape();
    g.vertex(cx - u * 0.84, cy + u * 0.50);
    g.bezierVertex(
      cx - u * 0.96, cy + u * 0.54,
      cx - u * 0.98, cy + u * 0.66,
      cx - u * 0.88, cy + u * 0.72
    );
    g.bezierVertex(
      cx - u * 0.76, cy + u * 0.76,
      cx - u * 0.62, cy + u * 0.72,
      cx - u * 0.60, cy + u * 0.62
    );
    g.bezierVertex(
      cx - u * 0.58, cy + u * 0.54,
      cx - u * 0.68, cy + u * 0.48,
      cx - u * 0.84, cy + u * 0.50
    );
  g.endShape(CLOSE);

  // --- torso ---
  g.fill(218);
  g.beginShape();
    g.vertex(cx, cy - u * 1.02);
    g.bezierVertex(
      cx - u * 0.14, cy - u * 1.00,
      cx - u * 0.46, cy - u * 0.94,
      cx - u * 0.52, cy - u * 0.82
    );
    g.bezierVertex(
      cx - u * 0.58, cy - u * 0.66,
      cx - u * 0.52, cy - u * 0.28,
      cx - u * 0.44, cy - u * 0.06
    );
    g.bezierVertex(
      cx - u * 0.30, cy - u * 0.02,
      cx - u * 0.14, cy + u * 0.00,
      cx,            cy + u * 0.00
    );
    g.bezierVertex(
      cx + u * 0.14, cy + u * 0.00,
      cx + u * 0.30, cy - u * 0.02,
      cx + u * 0.44, cy - u * 0.06
    );
    g.bezierVertex(
      cx + u * 0.52, cy - u * 0.28,
      cx + u * 0.58, cy - u * 0.66,
      cx + u * 0.52, cy - u * 0.82
    );
    g.bezierVertex(
      cx + u * 0.46, cy - u * 0.94,
      cx + u * 0.14, cy - u * 1.00,
      cx,            cy - u * 1.02
    );
  g.endShape(CLOSE);

  // sombra lateral torso derecho
  g.fill(0, 0, 0, 50);
  g.beginShape();
    g.vertex(cx + u * 0.20, cy - u * 0.90);
    g.bezierVertex(
      cx + u * 0.40, cy - u * 0.82,
      cx + u * 0.52, cy - u * 0.50,
      cx + u * 0.46, cy - u * 0.08
    );
    g.vertex(cx + u * 0.26, cy - u * 0.05);
    g.bezierVertex(
      cx + u * 0.32, cy - u * 0.48,
      cx + u * 0.22, cy - u * 0.78,
      cx + u * 0.20, cy - u * 0.90
    );
  g.endShape(CLOSE);

  // --- brazo izquierdo ---
  g.fill(210);
  g.beginShape();
    g.vertex(cx - u * 0.52, cy - u * 0.80);
    g.bezierVertex(
      cx - u * 0.62, cy - u * 0.62,
      cx - u * 0.70, cy - u * 0.22,
      cx - u * 0.68, cy + u * 0.08
    );
    g.bezierVertex(
      cx - u * 0.66, cy + u * 0.26,
      cx - u * 0.58, cy + u * 0.40,
      cx - u * 0.48, cy + u * 0.44
    );
    g.bezierVertex(
      cx - u * 0.36, cy + u * 0.48,
      cx - u * 0.28, cy + u * 0.42,
      cx - u * 0.26, cy + u * 0.30
    );
    g.bezierVertex(
      cx - u * 0.24, cy + u * 0.14,
      cx - u * 0.32, cy - u * 0.04,
      cx - u * 0.38, cy - u * 0.08
    );
    g.bezierVertex(
      cx - u * 0.40, cy - u * 0.60,
      cx - u * 0.42, cy - u * 0.74,
      cx - u * 0.52, cy - u * 0.80
    );
  g.endShape(CLOSE);

  // --- brazo derecho ---
  g.fill(174);
  g.beginShape();
    g.vertex(cx + u * 0.52, cy - u * 0.80);
    g.bezierVertex(
      cx + u * 0.62, cy - u * 0.62,
      cx + u * 0.70, cy - u * 0.22,
      cx + u * 0.68, cy + u * 0.08
    );
    g.bezierVertex(
      cx + u * 0.66, cy + u * 0.26,
      cx + u * 0.58, cy + u * 0.40,
      cx + u * 0.48, cy + u * 0.44
    );
    g.bezierVertex(
      cx + u * 0.36, cy + u * 0.48,
      cx + u * 0.28, cy + u * 0.42,
      cx + u * 0.26, cy + u * 0.30
    );
    g.bezierVertex(
      cx + u * 0.24, cy + u * 0.14,
      cx + u * 0.32, cy - u * 0.04,
      cx + u * 0.38, cy - u * 0.08
    );
    g.bezierVertex(
      cx + u * 0.40, cy - u * 0.60,
      cx + u * 0.42, cy - u * 0.74,
      cx + u * 0.52, cy - u * 0.80
    );
  g.endShape(CLOSE);

  // manos sobre rodillas
  g.fill(205);
  g.ellipse(cx - u * 0.44, cy + u * 0.46, u * 0.22, u * 0.14);
  g.fill(168);
  g.ellipse(cx + u * 0.44, cy + u * 0.46, u * 0.22, u * 0.14);

  // --- cuello ---
  g.fill(206);
  g.beginShape();
    g.vertex(cx - u * 0.08, cy - u * 1.02);
    g.vertex(cx + u * 0.08, cy - u * 1.02);
    g.vertex(cx + u * 0.09, cy - u * 1.22);
    g.vertex(cx - u * 0.09, cy - u * 1.22);
  g.endShape(CLOSE);

  // --- cabeza ---
  // cara
  g.fill(224);
  g.ellipse(cx, cy - u * 1.58, u * 0.58, u * 0.70);

  // sombra lateral cara
  g.fill(0, 0, 0, 52);
  g.ellipse(cx + u * 0.10, cy - u * 1.58, u * 0.30, u * 0.68);

  // cabello: masa oscura superior
  g.fill(36);
  g.arc(cx, cy - u * 1.76, u * 0.70, u * 0.60, PI + 0.12, TWO_PI - 0.12);

  // mechón lateral izquierdo
  g.beginShape();
    g.vertex(cx - u * 0.22, cy - u * 1.92);
    g.bezierVertex(
      cx - u * 0.34, cy - u * 1.75,
      cx - u * 0.34, cy - u * 1.45,
      cx - u * 0.26, cy - u * 1.26
    );
    g.vertex(cx - u * 0.18, cy - u * 1.26);
    g.bezierVertex(
      cx - u * 0.24, cy - u * 1.46,
      cx - u * 0.22, cy - u * 1.72,
      cx - u * 0.14, cy - u * 1.92
    );
  g.endShape(CLOSE);

  // sombra bajo el mentón
  g.fill(0, 0, 0, 44);
  g.ellipse(cx, cy - u * 1.14, u * 0.28, u * 0.09);
}

function sampleFromBuffer(g, n) {
  let candidates = [];
  const step = 4;
  for (let x = 0; x < g.width; x += step) {
    for (let y = 0; y < g.height; y += step) {
      let idx = (y * g.width + x) * 4;
      let br  = g.pixels[idx];
      if (br > 22) candidates.push({ x, y, br });
    }
  }
  return shuffle(candidates).slice(0, n);
}

function vid2canvas(vx, vy) {
  return {
    x: map(vx, 0, video.width,  width,  0),
    y: map(vy, 0, video.height, 0,      height)
  };
}

function draw() {
  background(0);

  let targetScale = 1.0;
  if (hands.length >= 2) {
    let p1 = vid2canvas(hands[0].keypoints[9].x, hands[0].keypoints[9].y);
    let p2 = vid2canvas(hands[1].keypoints[9].x, hands[1].keypoints[9].y);
    let d  = dist(p1.x, p1.y, p2.x, p2.y);
    targetScale = map(d, 80, width * 0.65, 0.4, 1.9, true);
  }

  scaleVel += (targetScale - currentScale) * 0.008;
  scaleVel *= 0.88;
  currentScale += scaleVel;

  let fcx = width  / 2;
  let fcy = height / 2;
  for (let p of particles) {
    p.homeX = fcx + (p.baseX - fcx) * currentScale;
    p.homeY = fcy + (p.baseY - fcy) * currentScale;
  }

  let repulsors = [];
  for (let hand of hands) {
    for (let kp of hand.keypoints) {
      repulsors.push(vid2canvas(kp.x, kp.y));
    }
  }

  noStroke();
  textAlign(CENTER, CENTER);

  for (let p of particles) {
    p.vx += (p.homeX - p.x) * SPRING_K;
    p.vy += (p.homeY - p.y) * SPRING_K;

    for (let r of repulsors) {
      let dx = p.x - r.x;
      let dy = p.y - r.y;
      let d2 = dx * dx + dy * dy;
      if (d2 < REP_R * REP_R && d2 > 0.5) {
        let d   = sqrt(d2);
        let mag = ((REP_R - d) / REP_R) * REP_F;
        p.vx += (dx / d) * mag;
        p.vy += (dy / d) * mag;
      }
    }

    p.vx *= DAMPING;
    p.vy *= DAMPING;
    p.x  += p.vx;
    p.y  += p.vy;

    let d2home = dist(p.x, p.y, p.homeX, p.homeY);
    let fade   = constrain(map(d2home, 0, 90, 1.0, 0.35), 0.35, 1.0);

    fill(255, p.alpha * fade);
    textSize(p.size);
    text(p.word, p.x, p.y);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  buildFigure();
}