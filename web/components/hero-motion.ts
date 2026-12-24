// Brings the rendered hero to life: rooms and street lamps flicker, flags wave, clouds drift, and
// the view shifts with the pointer. The layers come from design/hero.py.

/** Numbers from the Blender camera, so that flags and lamps land where the scene has them. */
const FRAMES = {
  wide: { aspect: 9 / 16, focal: 35 / 36, base: 0.05625 },
  tall: { aspect: 13 / 6, focal: 90 / 36, base: 0.18333 },
};

const VERTEX = `#version 300 es
in vec2 at; out vec2 uv;
void main() { uv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec2 uv; out vec4 color;
uniform sampler2D lit, dark, data, sky;
uniform vec2 crop, look;
uniform float time, aspect, focal, base, night;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float wave(float x) { float i = floor(x), f = fract(x); return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f)); }
float wave2(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n = i.x + i.y * 57.0;
  return mix(mix(hash(n), hash(n + 1.0), f.x), mix(hash(n + 57.0), hash(n + 58.0), f.x), f.y);
}
vec3 facts(vec2 p) {
  ivec2 size = textureSize(data, 0);
  return texelFetch(data, clamp(ivec2(p * vec2(size)), ivec2(0), size - 1), 0).rgb;
}

// Nearer things move further. The exchange itself stays put.
const float STILL = 0.19;
vec2 shift(vec2 p) {
  float d = 0.55;
  for (int i = 0; i < 18; i++) {
    if (facts(p - look * d).r - STILL >= d) break;
    d -= 0.043;
  }
  return p - look * (facts(p - look * d).r - STILL);
}

// Rooms switch on and off, each on its own clock. A few have a television on.
float room(float id) {
  float turn = time / (12.0 + 26.0 * hash(id * 91.0)) + hash(id * 37.0) * 9.0;
  float now = step(0.3, hash(floor(turn) + id * 311.0));
  float before = step(0.3, hash(floor(turn) - 1.0 + id * 311.0));
  float on = mix(before, now, smoothstep(0.0, 0.02, fract(turn)));
  float screen = hash(id * 53.0) > 0.88 ? 0.55 + 0.45 * wave(time * 2.2 + id * 90.0) : 1.0;
  return on * screen;
}

// Street lamps waver a little. Two of them have a loose contact.
float lamp(float i) {
  float level = 1.0 - 0.2 * wave(time * 1.7 + i * 13.0);
  if (i == 1.0 || i == 8.0) {
    float fault = smoothstep(0.62, 0.72, wave(time * 0.35 + i * 5.0));
    level *= 1.0 - 0.75 * fault * smoothstep(0.45, 0.6, wave(time * 3.0 + i));
  }
  return level;
}

vec4 flag(vec2 p, float side) {
  float metre = focal / 159.0;
  vec2 top = vec2(0.5 + side * 17.5 * metre, (base + 26.4 * metre) / aspect);
  float s = (p.x - top.x) / (metre * 5.8);
  float down = (top.y - p.y) * aspect / metre;
  float gust = 0.6 + 0.6 * wave(time * 0.5 + side);
  float phase = s * 7.5 - time * 4.2 + side;
  float edge = 0.25 * s * s + gust * 0.42 * min(s * 1.6, 1.0) * sin(phase);
  float h = (down - edge) / 3.3;
  float soft = fwidth(p.x) / (metre * 5.8) + 0.004, softy = fwidth(p.y) * aspect / metre / 3.3 + 0.004;
  float inside = smoothstep(0.0, soft, s) * smoothstep(0.0, soft, 1.0 + 0.02 * sin(time * 3.0 + h * 4.0) - s)
    * smoothstep(0.0, softy, h) * smoothstep(0.0, softy, 1.0 - h);
  float band = smoothstep(0.36, 0.36 + softy, h) * smoothstep(0.64, 0.64 - softy, h);
  vec3 cloth = mix(vec3(0.86, 0.6, 0.21), vec3(0.95, 0.92, 0.84), band);
  cloth *= mix(1.0, 0.7, night) * (0.92 + 0.34 * gust * min(s * 3.0, 1.0) * cos(phase));
  return vec4(cloth, inside);
}

void main() {
  vec2 p = vec2((uv.x - 0.5) * crop.x + 0.5, uv.y * crop.y);
  p = vec2((p.x - 0.5) / 1.03 + 0.5, p.y / 1.03 + 0.004);
  vec2 q = clamp(shift(p), 0.001, 0.999);
  vec3 f = facts(q);
  bool ground = f.b > 0.3 && f.b < 0.7;
  if (ground) q.x += (wave2(vec2(q.x * 50.0, q.y * aspect * 700.0 - time * 1.2)) - 0.5) * 0.006;

  vec3 c = texture(lit, q).rgb;
  if (f.b > 0.9) {
    float drift = time * 0.0035;
    c += texture(sky, q + vec2(drift, 0.0)).rgb - texture(sky, q).rgb;
  }
  if (night > 0.5) {
    vec3 unlit = texture(dark, q).rgb;
    float level = 1.0, total = 0.02;
    vec3 halo = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      float n = float(i), away = 56.0 + 14.0 * floor(n / 2.0), side = mod(n, 2.0) * 2.0 - 1.0;
      float power = lamp(n);
      vec2 at = vec2(0.5 + side * 21.8 * focal / away, base + 1.95 * focal / away);
      float width = 0.24 * abs(at.x - 0.5);
      float w = exp(-pow((q.x - at.x) / width, 2.0));
      level += w * power * 50.0; total += w * 50.0;
      vec2 gap = (vec2(q.x, q.y * aspect) - at) * away / focal;
      halo += vec3(1.0, 0.66, 0.36) * power * (0.2 * exp(-dot(gap, gap) / 9.0) + 0.07 * exp(-dot(gap, gap) / 60.0));
    }
    level = (level - 0.98) / total;
    if (f.g < 0.05) { // the soft edge of a window belongs to its room
      vec2 texel = 1.5 / vec2(textureSize(data, 0));
      f.g = max(max(facts(q + vec2(texel.x, 0.0)).g, facts(q - vec2(texel.x, 0.0)).g),
        max(facts(q + vec2(0.0, texel.y)).g, facts(q - vec2(0.0, texel.y)).g));
    }
    c = mix(unlit, c, f.g > 0.05 ? room(f.g) : f.b > 0.9 ? 1.0 : clamp(level, 0.0, 1.0));
    c = 1.0 - (1.0 - c) * (1.0 - halo);
  }
  for (float side = -1.0; side < 2.0; side += 2.0) {
    vec4 cloth = flag(p, side);
    c = mix(c, cloth.rgb, cloth.a);
  }
  color = vec4(c, 1.0);
}`;

function program(gl: WebGL2RenderingContext) {
  const made = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader failed');
    }
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error('hero shader did not link');
  return made;
}

async function picture(name: string) {
  const image = new Image();
  image.src = `/hero/${name}.webp`;
  await image.decode();
  return image;
}

/** Starts drawing on the canvas. While `moving()` is false it holds one still picture. */
export function startMotion(
  canvas: HTMLCanvasElement,
  { open, tall, moving, onReady }: { open: boolean; tall: boolean; moving: () => boolean; onReady: () => void },
) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return () => {};
  const box = canvas.parentElement!;
  const shape = tall ? 'tall' : 'wide';
  const frame = FRAMES[shape];
  const name = `${open ? 'open' : 'closed'}${shape === 'tall' ? '-tall' : ''}`;
  let stopped = false;
  let visible = true;
  let request = 0;
  let last = 0;
  let clock = 20; // a moment when the flags are already flying
  const want = { x: 0, y: 0 };
  const look = { x: 0, y: 0 };

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
  });
  watcher.observe(canvas);
  const onPointer = (event: PointerEvent) => {
    want.x = event.clientX / innerWidth - 0.5;
    want.y = event.clientY / innerHeight - 0.5;
  };
  addEventListener('pointermove', onPointer, { passive: true });

  const layers = [name, open ? name : `${name}-off`, `${name}-data`, `${name}-sky`];
  Promise.all(layers.map(picture)).then((images) => {
    if (stopped || gl.isContextLost()) return;
    const shader = program(gl);
    gl.useProgram(shader);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(shader, 'at');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const uniform = (key: string) => gl.getUniformLocation(shader, key);

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    ['lit', 'dark', 'data', 'sky'].forEach((key, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, images[unit]);
      const picked = key === 'data' ? gl.NEAREST : gl.LINEAR;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, picked);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, picked);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, key === 'sky' ? gl.MIRRORED_REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(uniform(key), unit);
    });
    gl.uniform1f(uniform('aspect'), frame.aspect);
    gl.uniform1f(uniform('focal'), frame.focal);
    gl.uniform1f(uniform('base'), frame.base);
    gl.uniform1f(uniform('night'), open ? 0 : 1);
    const [time, crop, lookAt] = ['time', 'crop', 'look'].map(uniform);

    let ready = false;
    let seen = { width: 0, height: 0 };
    const draw = (now: number) => {
      if (stopped) return;
      request = requestAnimationFrame(draw);
      const resized = canvas.clientWidth !== seen.width || canvas.clientHeight !== seen.height;
      if (!visible || now - last < 30) return; // about 30 pictures a second is enough here
      if (!moving() && ready && !resized) return;
      seen = { width: canvas.clientWidth, height: canvas.clientHeight };
      clock += Math.min(now - last, 100) / 1000;
      last = now;

      const scale = Math.min(devicePixelRatio, 1.5);
      const width = Math.round(box.clientWidth * scale);
      const height = Math.round(box.clientHeight * scale);
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      // Same framing as `object-fit: cover` held at the bottom.
      const ratio = height / width / frame.aspect;
      gl.uniform2f(crop, Math.min(1, 1 / ratio), Math.min(1, ratio));

      look.x += (want.x - look.x) * 0.05;
      look.y += (want.y - look.y) * 0.05;
      const sway = { x: 0.22 * Math.sin(clock * 0.32), y: 0.1 * Math.sin(clock * 0.21) };
      gl.uniform2f(lookAt, (look.x + sway.x) * 0.045, ((look.y + sway.y) * -0.02) / frame.aspect);
      gl.uniform1f(time, clock);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!ready) {
        ready = true;
        onReady();
      }
    };
    request = requestAnimationFrame(draw);
  }).catch((error) => console.warn('The hero stays still:', error));

  return () => {
    stopped = true;
    cancelAnimationFrame(request);
    watcher.disconnect();
    removeEventListener('pointermove', onPointer);
  };
}
