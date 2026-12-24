/**
 * La tomate est entièrement calculée : aucune image, aucun modèle à charger.
 * Chaque pièce (corps, sépales, tige) est une grille (u, v) que le vertex shader
 * place dans l'espace, ce qui permet de passer d'une variété à l'autre en douceur.
 */
export const SEPALS = 6

const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
const float PI = 3.14159265;
const int SEPALS = ${SEPALS};
uniform vec4 uShape;   // hauteur, creux du sommet, profondeur des côtes, nombre de côtes
uniform vec4 uPlant;   // longueur des sépales, largeur, longueur de tige, courbure de tige
uniform float uRot;    // 0 saine → 1 pourrie

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

// Surface du fruit : th = angle depuis le sommet, ph = angle autour de l'axe.
vec3 surf(float th, float ph) {
  float wob = .32 * sin(ph * 2. + 1.) + .18 * sin(ph * 3. + 4.);
  float c = sin(ph * uShape.w * .5 + wob);
  float rib = sqrt(c * c + .03);
  float zone = exp(-pow((th - .62) / .78, 2.));
  float r = 1. - uShape.z * (1. - rib) * zone;
  r *= 1. + .022 * sin(ph * 2. + .6) + .012 * sin(ph * 3. + 2.);
  float s = pow(max(sin(th), 0.), .86);
  float y = uShape.x * cos(th);
  y -= uShape.y * exp(-pow(th / .44, 2.));
  y += .07 * exp(-pow((PI - th) / .4, 2.));
  y -= uShape.z * .35 * (1. - rib) * zone * smoothstep(1.3, .2, th);
  // En pourrissant, le fruit s'affaisse, se plisse et se creuse d'un côté.
  float fold = sin(ph * 9. + 2.2 * sin(th * 2.6 + 1.) + 1.4 * sin(ph * 2.));
  fold = 1. - sqrt(fold * fold + .06);
  r *= 1. - uRot * (.075 * fold * smoothstep(.25, .9, th) * smoothstep(3., 2.1, th));
  r *= 1. + uRot * (.11 * smoothstep(1.25, 2.3, th) - .05 * smoothstep(1.5, .4, th));
  float side = (1. - cos(ph - 1.1)) * .9 + pow(th - 1.15, 2.) * 1.5;
  float dent = exp(-side * 2.6);
  r *= 1. - .17 * uRot * dent;
  y *= 1. - .24 * uRot;
  y -= uRot * (.10 * dent + .07 * cos(ph - 1.1) * s * smoothstep(1.9, .7, th));
  return vec3(r * s * cos(ph), y, r * s * sin(ph));
}
vec3 surfN(float th, float ph) {
  float e = .012;
  vec3 a = surf(th + e, ph) - surf(th - e, ph);
  vec3 b = surf(th, ph + e) - surf(th, ph - e);
  return normalize(cross(b, a));
}

float sepalLen(float i)   { return uPlant.x * (.82 + .36 * hash(i + 3.)); }
float sepalPhi(float i)   { return (i + .28 * (hash(i + 11.) - .5)) * 2. * PI / float(SEPALS); }
float sepalBend(float i)  { return .55 * (hash(i + 23.) - .5); }
float sepalWidth(float u) { return uPlant.y * (1. - .34 * uRot) * smoothstep(-.35, .2, u) * pow(max(1. - u, 0.), .72); }
`

export const VERT = /* glsl */ `${COMMON}
in vec3 aUv;           // u, v, numéro de pièce
uniform int uPart;     // 0 corps, 1 sépales, 2 tige, 3 sol, 4 mouche
uniform float uWing;   // battement des ailes
uniform mat4 uViewProj;
uniform mat3 uModel;
uniform vec3 uOffset;
uniform float uScale;
uniform float uFloor;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vObj;
out vec3 vParam;

vec3 sepal(float u, float v, float i) {
  float th = .07 + u * sepalLen(i);
  float ph = sepalPhi(i) + sepalBend(i) * u * u;
  float w = sepalWidth(u);
  vec3 n = surfN(max(th, .1), ph);
  vec3 side = vec3(-sin(ph), 0., cos(ph));
  float curl = .04 + .26 * hash(i + 31.);
  float lift = .02 + .045 * u + curl * pow(u, 4.) * (1. - .8 * uRot);
  lift += uRot * (.10 * sin(u * 5. + i * 2.3) * u);
  float wave = .018 * sin(u * 9. + i * 2.) * v;
  return surf(th, ph) + side * w * v + n * (lift + w * .42 * v * v + wave);
}

vec3 stem(float u, float a) {
  float k = min(u / .94, 1.);
  float cap = u > .94 ? max((1. - u) / .06, .0) : 1.;
  float y0 = (uShape.x - uShape.y) * (1. - .24 * uRot);
  float L = uPlant.z * (1. - .28 * uRot);
  float bow = uPlant.w + sign(uPlant.w) * .22 * uRot;
  vec3 c = vec3(bow * k * k, y0 - .05 + L * k, .25 * bow * k * k * k);
  vec3 t = normalize(vec3(2. * bow * k, L, .75 * bow * k * k));
  vec3 bx = normalize(cross(t, vec3(0., 0., 1.)));
  vec3 bz = cross(bx, t);
  float r = .058 + .085 * exp(-k * 8.) + .026 * smoothstep(.72, 1., k);
  r *= 1. + .10 * cos(a * 5.) * (1. - .5 * k);
  r *= 1. - .30 * uRot * smoothstep(.1, .6, k);
  return c + (bx * cos(a) + bz * sin(a)) * r * cap;
}

vec3 place(float u, float v, float i) {
  if (uPart == 0) return surf(.004 + u * (PI - .008), v * 2. * PI);
  if (uPart == 1) return sepal(u, v, i);
  return stem(u, v * 2. * PI);
}

void main() {
  float u = aUv.x, v = aUv.y, i = aUv.z;
  vParam = aUv;
  if (uPart == 3) {
    vec3 w = vec3((u - .5) * 9., 0., (v - .5) * 9.);
    vObj = w; vNormal = vec3(0., 1., 0.);
    vWorld = vec3(w.x, uFloor, w.z);
    gl_Position = uViewProj * vec4(vWorld, 1.);
    return;
  }
  if (uPart == 4) {
    // Mouche : abdomen, thorax, puis deux ailes ; x = avant, y = haut.
    vec3 p, n;
    float a = v * 2. * PI;
    if (i < 1.5) {
      n = vec3(cos(u * PI), sin(u * PI) * cos(a), sin(u * PI) * sin(a));
      vec3 size = i < .5 ? vec3(.78, .40, .44) : vec3(.42, .36, .40);
      p = n * size + (i < .5 ? vec3(-.38, 0., 0.) : vec3(.58, .06, 0.));
      n = normalize(n / size);
    } else {
      float hand = i < 2.5 ? 1. : -1.;
      vec2 q = vec2(cos(a) * .95, sin(a) * .42) * u + vec2(.95, 0.);
      float open = .85;
      p = vec3(.25 - q.x * cos(open) - q.y * sin(open), .32, hand * (q.x * sin(open) - q.y * cos(open)));
      p.y += abs(p.z) * uWing;
      n = vec3(0., 1., 0.);
    }
    vObj = p;
    vNormal = uModel * n;
    vWorld = uModel * p * uScale + uOffset;
    gl_Position = uViewProj * vec4(vWorld, 1.);
    return;
  }
  vec3 p = place(u, v, i);
  vec3 n;
  if (uPart == 0) n = surfN(.004 + clamp(u, .006, .994) * (PI - .008), v * 2. * PI);
  else {
    float e = uPart == 2 ? .008 : .01;
    float u0 = max(u - e, 0.), u1 = min(u + e, 1.);
    vec3 du = place(u1, v, i) - place(u0, v, i);
    vec3 dv = place(uPart == 2 ? min(u, .93) : min(u, .97), v + .02, i) - place(uPart == 2 ? min(u, .93) : min(u, .97), v - .02, i);
    n = normalize(cross(dv, du));
    if (uPart == 2 && u > .941) n = vec3(0., 1., 0.);
  }
  vObj = p;
  vNormal = uModel * n;
  vWorld = uModel * p * uScale + uOffset;
  gl_Position = uViewProj * vec4(vWorld, 1.);
}`

export const FRAG = /* glsl */ `${COMMON}
in vec3 vWorld;
in vec3 vNormal;
in vec3 vObj;
in vec3 vParam;
uniform int uPart;
uniform vec3 uEye;
uniform mat3 uModel;
uniform float uRipe;    // 0 verte → 1 rouge
uniform float uScale;
uniform float uFade;
uniform vec3 uSky;      // couleur du fond (linéaire), pour les reflets
out vec4 outColor;

const vec3 KEY = vec3(-.50, .72, .48);
const vec3 RIM = vec3(.86, .22, -.46);

float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .28 + noise(p * 4.3 + 3.) * .17; }

vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

// Lenticelles : minuscules points clairs sous la peau.
float specks(vec3 d) {
  vec3 q = d * 21.; vec3 i = floor(q); float m = 0.;
  float aa = fwidth(q.x) + fwidth(q.y) + fwidth(q.z);
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 c = i + vec3(x, y, z);
    float k = h3(c + 5.);
    if (k < .72) continue;
    vec3 o = vec3(h3(c), h3(c + 17.), h3(c + 41.));
    float r = .05 + .10 * h3(c + 71.);
    m = max(m, (1. - smoothstep(r * .5, r + aa * .5, distance(q, c + o))) * (k - .6) * 2.4);
  }
  return m * smoothstep(1.1, .3, aa);
}

vec3 ripeColor(float t) {
  vec3 c0 = lin(vec3(.40, .52, .25)), c1 = lin(vec3(.60, .64, .33)), c2 = lin(vec3(.80, .65, .34));
  vec3 c3 = lin(vec3(.84, .46, .24)), c4 = lin(vec3(.80, .29, .17)), c5 = lin(vec3(.74, .175, .115));
  vec3 c = mix(c0, c1, smoothstep(0., .24, t));
  c = mix(c, c2, smoothstep(.20, .44, t));
  c = mix(c, c3, smoothstep(.40, .64, t));
  c = mix(c, c4, smoothstep(.58, .82, t));
  return mix(c, c5, smoothstep(.80, 1., t));
}

float boxLight(vec3 d, vec3 l, vec2 size, float soft) {
  float z = dot(d, l); if (z <= 0.) return 0.;
  vec3 u = normalize(cross(vec3(0., 1., 0.), l)), v = cross(l, u);
  vec2 p = abs(vec2(dot(d, u), dot(d, v)) / z) - size;
  float dist = length(max(p, 0.)) + min(max(p.x, p.y), 0.);
  return 1. - smoothstep(-soft, soft, dist);
}

vec3 env(vec3 d, float rough) {
  vec3 c = mix(uSky * .28, uSky * 1.25, smoothstep(-.5, .8, d.y));
  vec3 k = normalize(KEY), r = normalize(RIM);
  c += vec3(1., .90, .76) * 2.1 * boxLight(d, k, vec2(.36, .46), .20 + rough);
  c += vec3(1., .93, .86) * 1.0 * boxLight(d, r, vec2(.16, .80), .24 + rough);
  return c;
}

float sepalMask(vec3 p, float spread) {
  float m = 0.;
  float th = atan(length(p.xz), p.y + .35);
  // angle équivalent : le creux du sommet décale légèrement le repère
  float ph = atan(p.z, p.x);
  for (int k = 0; k < SEPALS; k++) {
    float i = float(k);
    float u = clamp((th - .05) / (sepalLen(i) * .80), 0., 1.2);
    float d = ph - sepalPhi(i) - sepalBend(i) * u * u;
    d = abs(mod(d + PI, 2. * PI) - PI) * max(length(p.xz), .05);
    float w = sepalWidth(min(u, 1.));
    float s = spread * (.5 + u);
    m = max(m, (1. - smoothstep(w - s * .5, w + s, d)) * smoothstep(1.12, .85, u));
  }
  return m;
}

vec3 tone(vec3 x) {
  x = mix(vec3(dot(x, vec3(.2126, .7152, .0722))), x, .90) * .64; // lumière tamisée
  x = (x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14);
  return pow(clamp(x, 0., 1.), vec3(1. / 2.2));
}

void main() {
  vec3 L = normalize(KEY);

  if (uPart == 3) {
    // Ombre portée : un contact net, puis une nappe douce à l'opposé de la lumière.
    vec2 p = vObj.xz / uScale;
    float contact = exp(-dot(p, p) * 3.4);
    vec2 q = p - vec2(.42, -.30);
    q = vec2(q.x * .86 - q.y * .5, q.x * .5 + q.y * .86);
    float wide = exp(-dot(q * vec2(.62, .95), q * vec2(.62, .95)) * 1.25);
    float a = clamp(contact * .55 + wide * .42, 0., .82) * uFade;
    vec3 tint = mix(uSky * .10, ripeColor(uRipe) * mix(.16, .04, uRot), .35 * contact);
    outColor = vec4(pow(tint, vec3(1. / 2.2)) * a, a);
    return;
  }

  vec3 V = normalize(uEye - vWorld);
  vec3 N = normalize(vNormal);
  vec3 col;

  if (uPart == 4) {
    if (vParam.z > 1.5) {
      float a = (.20 + .22 * smoothstep(.75, 1., vParam.x)) * uFade;
      outColor = vec4(vec3(.80, .78, .74) * a, a);
      return;
    }
    float nl = clamp(dot(N, L) * .6 + .4, 0., 1.);
    vec3 body = vParam.z < .5 ? vec3(.030, .042, .044) : vec3(.034, .032, .034);
    col = body * (nl * 2.4 + .5) + vec3(.55, .72, .70) * .30 * pow(clamp(dot(reflect(-V, N), L), 0., 1.), 9.);
    col += vec3(.10, .09, .08) * pow(1. - clamp(dot(N, V), 0., 1.), 2.5);
    outColor = vec4(tone(col) * uFade, uFade);
    return;
  }

  if (uPart == 0) {
    vec3 d = normalize(vObj);
    float t = vParam.x;
    float n1 = fbm(d * 2.3 + 1.7), n2 = fbm(d * 6. + 9.);
    // La maturation part du bas et remonte vers les épaules, par plages irrégulières.
    float late = clamp(.72 * (1. - t) + .55 * (n1 - .28) + .16 * (n2 - .5), 0., 1.);
    float ripe = clamp(uRipe * 1.62 - .62 * late, 0., 1.);
    vec3 alb = ripeColor(ripe);
    float unripe = 1. - smoothstep(.0, .75, ripe);
    float streak = fbm(vec3(d.x * 9., t * 2.2, d.z * 9.));
    float shoulder = smoothstep(.52, .06, t + .20 * (streak - .5));
    alb = mix(alb, alb * vec3(.42, .58, .42), shoulder * unripe * .85);
    alb *= mix(1., .86 + .28 * streak, .55);
    alb = mix(alb, alb * vec3(1.7, 1.55, 1.2) + vec3(.035, .022, .004), specks(d) * (.34 + .25 * unripe));

    // Pourriture : la peau brunit, des taches s'étendent, puis la moisissure s'y installe.
    float stain = clamp((fbm(d * 1.9 + 21.) - .27) / .46, 0., 1.);
    float grain = fbm(d * 13. + 4.);
    float edge = uRot * 1.55 - .32 - stain - .16 * (grain - .5);
    float spot = smoothstep(.0, .30, edge);
    float halo = smoothstep(-.24, .04, edge) * (1. - spot);
    float dull = smoothstep(0., .8, uRot);
    alb = mix(alb, lin(vec3(.47, .17, .10)), dull * .80);
    alb = mix(alb, lin(vec3(.40, .20, .09)), halo * .6);
    alb = mix(alb, mix(lin(vec3(.21, .12, .075)), lin(vec3(.33, .20, .12)), grain), spot * .94);
    float mould = smoothstep(.0, .20, uRot * .92 - .47 - clamp((fbm(d * 2.4 + 60.) - .27) / .46, 0., 1.) - .12 * (grain - .5)) * spot;
    float fuzz = noise(d * 46.) * .6 + noise(d * 90.) * .4;
    alb = mix(alb, mix(lin(vec3(.30, .36, .29)), lin(vec3(.56, .60, .52)), fuzz), mould * (.45 + .4 * fuzz));

    // Peau très légèrement irrégulière, pour des reflets vivants.
    vec3 b = vec3(noise(d * 7.), noise(d * 7. + 20.), noise(d * 7. + 40.)) - .5;
    N = normalize(N + uModel * b * .045);
    vec3 w = vec3(d.x * 8., d.y * 2.6, d.z * 8.);
    vec3 crease = vec3(noise(w), noise(w + 13.), noise(w + 29.)) - .5;
    N = normalize(N + uModel * (crease * .42 * uRot + (vec3(fuzz) - .5) * .5 * mould));

    vec3 Lo = transpose(uModel) * L;
    float shadow = sepalMask(vObj + Lo * .13, .085);
    float ao = sepalMask(vObj, .16);
    float pit = smoothstep(.0, .17, t);
    float occ = mix(.35, 1., pit) * (1. - .45 * ao);

    float nl = dot(N, L);
    float wrap = clamp((nl + .38) / 1.38, 0., 1.); wrap *= wrap;
    vec3 trans = pow(alb, vec3(.72)) * vec3(1., .55, .42);
    vec3 dif = alb * vec3(1., .90, .77) * 1.75 * wrap * (1. - .78 * shadow);
    dif += trans * .20 * smoothstep(-.55, .25, nl) * smoothstep(.75, .0, nl);
    float up = N.y * .5 + .5;
    dif += alb * mix(vec3(.06) + uSky * .25 + alb * .10, vec3(.15) + uSky * .55, up) * .85;
    dif += alb * vec3(1., .94, .90) * .55 * pow(clamp(dot(N, normalize(RIM)), 0., 1.), 1.5);
    float ground = smoothstep(-.35, -.98, N.y);
    dif *= occ * mix(1., .42, ground);

    float nv = clamp(dot(N, V), 0., 1.);
    float F = .042 + .75 * pow(1. - nv, 5.);
    vec3 R = reflect(-V, N);
    vec3 spec = env(R, .035) * F * 1.15 + env(R, .42) * F * .35;
    spec *= mix(1., .42, uRot) * (1. - .55 * spot) * (1. - .9 * mould);
    spec *= (1. - .85 * shadow) * mix(.25, 1., pit) * mix(1., .3, ground);
    col = dif + spec;
  } else {
    if (dot(N, V) < 0.) N = -N;
    float u = vParam.x;
    vec3 alb;
    if (uPart == 1) {
      float vein = 1. - smoothstep(.0, .10, abs(vParam.y));
      float fib = noise(vec3(vParam.y * 9., u * 26., vParam.z * 7.));
      alb = mix(lin(vec3(.31, .42, .22)), lin(vec3(.44, .54, .31)), fib * .6 + u * .25);
      alb = mix(alb, lin(vec3(.57, .65, .42)), vein * .55);
      alb *= mix(1., .72, smoothstep(.75, 1., abs(vParam.y)));
      alb = mix(alb, lin(vec3(.55, .47, .22)), smoothstep(.86, 1., u) * .7);
    } else {
      float fib = noise(vec3(cos(vParam.y * 6.283) * 5., u * 6., sin(vParam.y * 6.283) * 5.));
      alb = mix(lin(vec3(.30, .44, .15)), lin(vec3(.47, .58, .26)), fib);
      alb = mix(alb, lin(vec3(.66, .66, .42)), smoothstep(.945, .955, u));
    }
    alb = mix(alb, lin(vec3(.36, .27, .15)) * (.6 + .7 * noise(vObj * 14.)), smoothstep(.0, .7, uRot) * .92);
    float nl = dot(N, L);
    float wrap = clamp((nl + .45) / 1.45, 0., 1.);
    float base = uPart == 1 ? smoothstep(-.10, .28, u) : smoothstep(-.12, .25, u);
    vec3 dif = alb * vec3(1., .91, .78) * 1.5 * wrap;
    dif += alb * alb * 1.1 * clamp(-nl, 0., 1.);
    dif += alb * (uSky * .55 + .12) * (N.y * .4 + .6);
    dif += alb * .45 * pow(clamp(dot(N, normalize(RIM)), 0., 1.), 1.5);
    float nv = clamp(dot(N, V), 0., 1.);
    float F = .035 + .35 * pow(1. - nv, 5.);
    col = dif * mix(.35, 1., base) + env(reflect(-V, N), .5) * F * .5 * base;
  }

  outColor = vec4(tone(col) * uFade, uFade);
}`
