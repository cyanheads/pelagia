/** src/ocean/render.ts — WebGL 2 mesh passes and light scattering. */
import bellColor from './bell.frag?raw';
import bellMesh from './bell.vert?raw';
import blur from './blur.frag?raw';
import common from './common.glsl?raw';
import lens from './lens.frag?raw';
import mesh from './mesh.glsl?raw';
import motesColor from './motes.frag?raw';
import motes from './motes.vert?raw';
import type { Motion } from './motion';
import screen from './screen.vert?raw';
import strandsColor from './strands.frag?raw';
import strands from './strands.vert?raw';
import water from './water.frag?raw';

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) throw new Error('WebGL could not allocate a shader.');
    gl.shaderSource(shader, `#version 300 es\n${common}\n${source}`);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(`Shader compilation failed. ${gl.getShaderInfoLog(shader)}`);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(`Shader link failed. ${gl.getProgramInfoLog(program)}`);
  return program;
}

/** Signed distances, folds and shimmer live in the shaders. The CPU only builds topology. */
function sheet(gl: WebGL2RenderingContext, columns: number, rows: number, copies: number) {
  const indices = new Uint32Array(columns * rows * 6);
  let offset = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const a = y * (columns + 1) + x;
      const b = a + columns + 1;
      indices.set([a, a + 1, b, b, a + 1, b + 1], offset);
      offset += 6;
    }
  }
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  return (uniform: (name: string) => WebGLUniformLocation | null) => {
    gl.uniform2i(uniform('grid'), columns, rows);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
    gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0, copies);
  };
}

function surface(gl: WebGL2RenderingContext, format: number) {
  const texture = gl.createTexture();
  const buffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let w = 0,
    h = 0;
  return {
    texture,
    drawTo(width: number, height: number) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      if (w !== width || h !== height) {
        w = width;
        h = height;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          format,
          w,
          h,
          0,
          gl.RGBA,
          format === gl.RGBA16F ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE,
          null,
        );
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
          throw new Error('Unable to allocate the ocean render target.');
      }
      gl.viewport(0, 0, w, h);
    },
  };
}

/** Compile once per context. Reuse mesh buffers and resize the texture pyramid on demand. */
export function renderer(gl: WebGL2RenderingContext, motion: Motion) {
  function pass(vertex: string, fragment: string) {
    const program = link(gl, vertex, fragment);
    const locations = new Map<string, WebGLUniformLocation | null>();
    function uniform(name: string) {
      if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name));
      return locations.get(name) ?? null;
    }
    return () => {
      gl.useProgram(program);
      gl.uniform2f(uniform('resolution'), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform2fv(uniform('view'), motion.view);
      gl.uniform1f(uniform('t'), motion.time);
      gl.uniform1f(uniform('phase'), motion.phase);
      gl.uniform1f(uniform('charge'), motion.charge);
      gl.uniform4fv(uniform('trail[0]'), motion.trail);
      gl.uniform4fv(uniform('wave'), motion.wave);
      gl.uniform4fv(uniform('shape'), motion.shape);
      gl.uniform3fv(uniform('light'), motion.light);
      gl.uniform3fv(uniform('silk'), motion.silk);
      gl.uniform3fv(uniform('fire'), motion.fire);
      return uniform;
    };
  }
  const waterPass = pass(screen, water);
  const dustPass = pass(motes, motesColor);
  const bellPass = pass(mesh + bellMesh, bellColor);
  const strandPass = pass(mesh + strands, strandsColor);
  const blurPass = pass(screen, blur);
  const lensPass = pass(screen, lens);
  const bell = sheet(gl, 288, 80, 3);
  const arms = sheet(gl, 18, 204, 10);
  const strandCount = 220;
  const fringe = sheet(gl, 1, 174, strandCount);
  const format =
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
      ? gl.RGBA16F
      : gl.RGBA8;
  const ocean = surface(gl, format);
  const levels = Array.from({ length: 5 }, () => surface(gl, format));
  const triangle = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  return () => {
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    gl.activeTexture(gl.TEXTURE0);
    ocean.drawTo(width, height);
    waterPass();
    triangle();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const dust = dustPass();
    gl.uniform3fv(dust('wake[0]'), motion.wake);
    gl.drawArrays(gl.POINTS, 0, motion.wave[2] < 2 ? 2070 : 1620);

    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.FRONT);
    bell(bellPass());
    gl.disable(gl.CULL_FACE);
    const u = strandPass();
    gl.uniform1i(u('pearls'), 0);
    gl.uniform1i(u('ribbon'), 0);
    fringe(u);
    gl.uniform1i(u('ribbon'), 1);
    arms(u);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    bell(bellPass());
    gl.disable(gl.CULL_FACE);
    strandPass();
    gl.uniform1i(u('ribbon'), 0);
    gl.uniform1i(u('pearls'), 1);
    gl.drawArraysInstanced(gl.POINTS, 0, 6, strandCount);
    gl.disable(gl.BLEND);

    blurPass();
    let input = ocean.texture;
    let scale = 2;
    for (const level of levels) {
      level.drawTo(Math.max(1, Math.floor(width / scale)), Math.max(1, Math.floor(height / scale)));
      gl.bindTexture(gl.TEXTURE_2D, input);
      triangle();
      input = level.texture;
      scale *= 2;
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    const uniforms = lensPass();
    function sample(name: string, unit: number, texture: WebGLTexture) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(uniforms(name), unit);
    }
    sample('source', 0, ocean.texture);
    levels.forEach(({ texture }, i) => {
      if (i === 0) sample('fine', 1, texture);
      if (i === 2) sample('mediumBlur', 2, texture);
      if (i === 4) sample('wide', 3, texture);
    });
    triangle();
  };
}
