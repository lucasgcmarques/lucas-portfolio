/**
 * Tecido com vídeo: um quadrado feito de uma malha (N × N), com o vídeo
 * esticado por cima, desenhado em WebGL. O quadrado é um dos corpos da
 * ArtShapes (anda, gira e bate nas paredes); a malha vai junto, mas cada nó
 * tem sua mola: na aceleração e no choque o pano fica para trás e ondula, o
 * ponteiro amassa onde passa, e ele respira devagar mesmo parado.
 */

type Pt = [number, number];

const N = 12; // divisões da malha em cada lado
const STIFFNESS = 90; // mola de cada nó até o lugar dele no quadrado
const DAMPING = 7;
const NEIGHBOR = 260; // quanto os nós vizinhos se puxam (o "pano")
const LAG = 1.6; // quanto a aceleração deixa o pano para trás
const MAX = 0.22; // deslocamento máximo, em fração do lado
const BREATH = 0.025; // ondulação parada, em fração do lado
const POINTER = 0.035; // quanto o ponteiro arrasta o pano

const VERT = `
attribute vec2 a_pos;
attribute vec2 a_uv;
attribute float a_shade;
varying vec2 v_uv;
varying float v_shade;
void main() {
  v_uv = a_uv;
  v_shade = a_shade;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}`;

const FRAG = `
precision mediump float;
uniform sampler2D u_tex;
varying vec2 v_uv;
varying float v_shade;
void main() {
  vec3 c = texture2D(u_tex, v_uv).rgb;
  gl_FragColor = vec4(c * v_shade, 1.0);
}`;

export type ClothFrame = {
  /** Centro, ângulo, velocidade (px/s) e lado do quadrado, na caixa. */
  x: number;
  y: number;
  a: number;
  vx: number;
  vy: number;
  size: number;
};

export class ClothVideo {
  private gl: WebGLRenderingContext;
  private video: HTMLVideoElement;
  private buffer: WebGLBuffer;
  private data: Float32Array;
  private count: number;
  private off: Pt[];
  private vel: Pt[];
  private rest: Pt[] = [];
  private weight: number[] = [];
  private prev: { vx: number; vy: number } | null = null;
  private ready = false;
  private W = 0;
  private H = 0;

  /** Cria o tecido; devolve null sem WebGL (o quadrado só não aparece). */
  static create(canvas: HTMLCanvasElement, src: string): ClothVideo | null {
    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return null;
    try {
      return new ClothVideo(canvas, gl, src);
    } catch {
      return null;
    }
  }

  private constructor(
    private canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    src: string,
  ) {
    this.gl = gl;
    const program = gl.createProgram()!;
    for (const [type, code] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("shader");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("program");
    gl.useProgram(program);

    // Triângulos da malha (fixos) e o buffer dos vértices (muda todo quadro).
    const nodes = (N + 1) * (N + 1);
    const index: number[] = [];
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i;
        index.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
      }
    }
    this.count = index.length;
    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);

    this.data = new Float32Array(nodes * 5);
    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);
    const attr = (name: string, size: number, offset: number) => {
      const loc = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 20, offset);
    };
    attr("a_pos", 2, 0);
    attr("a_uv", 2, 8);
    attr("a_shade", 1, 16);

    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const k = (j * (N + 1) + i) * 5;
        this.data[k + 2] = i / N;
        this.data[k + 3] = j / N;
      }
    }
    this.off = Array.from({ length: nodes }, () => [0, 0] as Pt);
    this.vel = Array.from({ length: nodes }, () => [0, 0] as Pt);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    // Até o vídeo chegar: um pixel escuro.
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 24, 255]));

    // O vídeo fica fora da tela; só serve de textura.
    const video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.preload = "auto";
    video.crossOrigin = "anonymous";
    video.src = src;
    video.addEventListener("loadeddata", () => (this.ready = true));
    this.video = video;
  }

  play() {
    this.video.play().catch(() => {});
  }

  pause() {
    this.video.pause();
  }

  resize(W: number, H: number) {
    this.W = W;
    this.H = H;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
  }

  /** Lugar de cada nó no quadrado (eixo da forma) e quanto ele balança. */
  private layout(size: number) {
    if (this.rest.length && Math.abs(this.rest[N][0] * 2 - size) < 0.5) return;
    const h = size / 2;
    this.rest = [];
    this.weight = [];
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const x = -h + (size * i) / N;
        const y = -h + (size * j) / N;
        this.rest.push([x, y]);
        // O miolo quase não mexe; as bordas e os cantos balançam.
        this.weight.push(0.25 + 0.75 * Math.min(1, Math.max(Math.abs(x), Math.abs(y)) / h) ** 1.5);
      }
    }
  }

  /** Um passo do pano. */
  step(f: ClothFrame, dt: number, time: number, pointer: { x: number; y: number; vx: number; vy: number } | null) {
    if (dt <= 0) return;
    this.layout(f.size);
    const clamp = (v: number) => Math.max(-6000, Math.min(6000, v));
    const ax = this.prev ? clamp((f.vx - this.prev.vx) / dt) : 0;
    const ay = this.prev ? clamp((f.vy - this.prev.vy) / dt) : 0;
    this.prev = { vx: f.vx, vy: f.vy };
    const c = Math.cos(f.a);
    const s = Math.sin(f.a);
    const alx = ax * c + ay * s;
    const aly = -ax * s + ay * c;
    const L = f.size;
    const cell = L / N;
    const max = L * MAX;
    const row = N + 1;

    // Ponteiro no eixo da forma.
    let p: { x: number; y: number; vx: number; vy: number } | null = null;
    if (pointer) {
      const dx = pointer.x - f.x;
      const dy = pointer.y - f.y;
      p = {
        x: dx * c + dy * s,
        y: -dx * s + dy * c,
        vx: pointer.vx * c + pointer.vy * s,
        vy: -pointer.vx * s + pointer.vy * c,
      };
    }

    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const n = j * row + i;
        const o = this.off[n];
        const v = this.vel[n];
        const w = this.weight[n];
        const [rx, ry] = this.rest[n];
        // Respiração: duas ondas lentas atravessando o pano.
        const bx = BREATH * L * w * Math.sin(time * 1.1 + ry / (L * 0.35));
        const by = BREATH * L * w * Math.cos(time * 0.9 + rx / (L * 0.3));
        // Vizinhos: cada nó puxa para a média dos lados (o pano não rasga).
        let sx = 0;
        let sy = 0;
        let k = 0;
        if (i > 0) (sx += this.off[n - 1][0]), (sy += this.off[n - 1][1]), k++;
        if (i < N) (sx += this.off[n + 1][0]), (sy += this.off[n + 1][1]), k++;
        if (j > 0) (sx += this.off[n - row][0]), (sy += this.off[n - row][1]), k++;
        if (j < N) (sx += this.off[n + row][0]), (sy += this.off[n + row][1]), k++;
        const nx = sx / k - o[0];
        const ny = sy / k - o[1];
        v[0] += (STIFFNESS * (bx - o[0]) + NEIGHBOR * nx - DAMPING * v[0] - alx * LAG * w) * dt;
        v[1] += (STIFFNESS * (by - o[1]) + NEIGHBOR * ny - DAMPING * v[1] - aly * LAG * w) * dt;
        if (p) {
          const dx = rx + o[0] - p.x;
          const dy = ry + o[1] - p.y;
          const r = L * 0.35;
          const g = Math.exp(-(dx * dx + dy * dy) / (r * r));
          if (g > 0.01) {
            v[0] += p.vx * POINTER * g;
            v[1] += p.vy * POINTER * g;
          }
        }
      }
    }
    for (let n = 0; n < this.off.length; n++) {
      const o = this.off[n];
      const v = this.vel[n];
      o[0] += v[0] * dt;
      o[1] += v[1] * dt;
      const len = Math.hypot(o[0], o[1]);
      if (len > max) {
        o[0] *= max / len;
        o[1] *= max / len;
      }
    }

    // Vértices na tela (sempre dentro da caixa) e a luz do pano: onde estica
    // fica mais claro, onde amassa fica mais escuro.
    const { W, H } = this;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const n = j * row + i;
        const lx = this.rest[n][0] + this.off[n][0];
        const ly = this.rest[n][1] + this.off[n][1];
        const x = Math.min(W, Math.max(0, f.x + lx * c - ly * s));
        const y = Math.min(H, Math.max(0, f.y + lx * s + ly * c));
        const left = this.off[i > 0 ? n - 1 : n][0];
        const right = this.off[i < N ? n + 1 : n][0];
        const up = this.off[j > 0 ? n - row : n][1];
        const down = this.off[j < N ? n + row : n][1];
        const stretch = (right - left + down - up) / (cell * 2);
        const k = n * 5;
        this.data[k] = (x / W) * 2 - 1;
        this.data[k + 1] = 1 - (y / H) * 2;
        this.data[k + 4] = Math.min(1.2, Math.max(0.6, 1 + stretch * 1.4));
      }
    }
  }

  draw() {
    const gl = this.gl;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (this.ready && this.video.readyState >= 2) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, this.video);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, this.count, gl.UNSIGNED_SHORT, 0);
  }

  destroy() {
    this.video.pause();
    this.video.removeAttribute("src");
    this.video.load();
    // O contexto não é descartado: o mesmo canvas pode ser montado de novo
    // (getContext devolveria o contexto perdido).
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }
}
