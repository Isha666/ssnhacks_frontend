import { useEffect, useRef } from 'react';
import { silkNoise } from '../scene/silkNoise';

const fragment = `
precision highp float;
varying vec2 uv;
uniform float time;
uniform float aspect;
${silkNoise}

vec3 silk(float distance, float width, vec3 tint, float phase) {
  float d = distance / width;
  float body = exp(-d*d*1.35);
  float folds = .5+.5*cos(d*9.0 + phase);
  float sheen = folds*folds*folds;
  float rim = (abs(d)-.78)*5.0;
  float edge = exp(-rim*rim);
  float halo = exp(-d*d*.22);
  return tint * (body*(.30+.76*sheen) + edge*.40 + halo*.13)
       + vec3(1.0,.48,.51)*body*sheen*.12;
}

void main() {
  vec2 p = uv;
  float t = time*.20;
  vec2 field = vec2(p.x*1.6,p.y);
  vec2 warp = vec2(fbm(field*2.1+vec2(t,0.0)),fbm(field*2.1+vec2(5.0,-t)));
  float bend = (warp.x-.4)*.16;
  float x = p.x;
  float y = p.y;
  float upper = .93 - .25*sin(x*5.6+1.2+t) + bend;
  float lower = .09 + .23*sin(x*5.1-1.1-t) + bend;
  float left = .08 + .13*sin(y*7.2+t) + (warp.y-.4)*.17;
  float right = .92 + .16*sin(y*6.5+2.3-t) + (warp.x-.4)*.15;
  float w = .047 + .024*sin(x*12.0+t);
  vec3 pink = vec3(1.0,.39,.70);
  vec3 blush = vec3(1.0,.65,.83);
  vec3 ruby = vec3(.96,.075,.17);
  vec3 magenta = vec3(.92,.075,.47);
  vec3 col = vec3(.019,.004,.012);
  col += silk(y-upper,w,mix(pink,ruby,smoothstep(.35,.8,x)),warp.y*7.0);
  col += silk(y-lower,w*1.6,mix(ruby,magenta,smoothstep(.15,.65,x)),warp.x*9.0);
  col += silk(y-lower+.05*sin(x*9.0+t)+.035,w*.7,mix(blush,pink,x),warp.y*8.0)*.88;
  col += silk((x-left)*aspect,.053,mix(ruby,pink,smoothstep(.25,.85,y)),warp.x*8.0)*.9;
  col += silk((x-right)*aspect,.076,mix(pink,ruby,smoothstep(.15,.85,y)),warp.y*9.0)*.9;
  col += silk(y-upper+.06,w*.6,mix(magenta,blush,x),warp.x*8.0)*.72;
  float calm = smoothstep(.12,.48,abs(x-.5));
  col *= mix(.55,1.0,max(calm,smoothstep(.26,.48,abs(y-.5))));
  gl_FragColor = vec4(col,1.0);
}
`;

export function LoginSilk() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'default' });
    if (!gl) return;
    const vertex = gl.createShader(gl.VERTEX_SHADER)!;
    const pixel = gl.createShader(gl.FRAGMENT_SHADER)!;
    const program = gl.createProgram()!;
    const buffer = gl.createBuffer()!;
    gl.shaderSource(vertex, 'attribute vec2 position; varying vec2 uv; void main(){uv=position*.5+.5;gl_Position=vec4(position,0.,1.);}');
    gl.shaderSource(pixel, fragment);
    gl.compileShader(vertex);
    gl.compileShader(pixel);
    gl.attachShader(program, vertex);
    gl.attachShader(program, pixel);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(pixel);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      return;
    }
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const time = gl.getUniformLocation(program, 'time');
    const aspect = gl.getUniformLocation(program, 'aspect');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let last = -Infinity;
    const start = performance.now();
    function draw(now: number) {
      if (now - last >= (canvas!.clientWidth <= 600 ? 32 : 15) || motion.matches) {
        last = now;
        gl!.uniform1f(time, motion.matches ? 1 : (now-start)*.001);
        gl!.drawArrays(gl!.TRIANGLES,0,3);
      }
      if (!motion.matches && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function restart() {
      cancelAnimationFrame(frame);
      if (!document.hidden) draw(performance.now());
    }
    function resize() {
      const scale = Math.min(1, 1280 / Math.max(canvas!.clientWidth, canvas!.clientHeight));
      canvas!.width = Math.max(1, Math.round(canvas!.clientWidth * scale));
      canvas!.height = Math.max(1, Math.round(canvas!.clientHeight * scale));
      gl!.viewport(0,0,canvas!.width,canvas!.height);
      gl!.uniform1f(aspect,canvas!.width/canvas!.height);
      last = -Infinity;
      restart();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    motion.addEventListener('change',restart);
    document.addEventListener('visibilitychange',restart);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      motion.removeEventListener('change',restart);
      document.removeEventListener('visibilitychange',restart);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    };
  }, []);
  return <canvas className="login-silk-canvas" ref={ref} aria-hidden="true"/>;
}
