// src/ocean/common.glsl — all distances are in resting bell radii.
precision highp float;
precision highp int;
uniform vec2 resolution, view;
uniform vec3 light, silk, fire;
uniform vec4 shape, wave, trail[48];
uniform float t, phase, charge;
const float tau = 6.283185307;
float sat(float x) { return clamp(x,0.,1.); }
float sq(float x) { return x*x; }
float gauss(float x) { return exp(-x*x); }
float hash(float n) {
  vec3 p = fract(vec3(n)*vec3(.1031,.1030,.0973));
  p += dot(p,p.yzx+33.33);
  return fract((p.x+p.y)*p.z);
}
float noise(vec2 p) {
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  float n=i.x+57.*i.y;
  return mix(mix(hash(n),hash(n+1.),f.x),mix(hash(n+57.),hash(n+58.),f.x),f.y);
}
float pulse(float d) {
  return wave.w*gauss((d-2.55*wave.z)/.42);
}
vec3 orient(vec3 p, float angle) {
  float pitch = .31+.105*sin(t*.36);
  p.yz = mat2(cos(pitch),-sin(pitch),sin(pitch),cos(pitch))*p.yz;
  p.xy = mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p.xy;
  return p;
}
vec4 project(vec3 p) { return vec4(2.*p.xy/view,0.,1.); }
vec3 bell(float a, float v, float beat) {
  float ruffle = .56*sin(16.*a+.32*sin(8.*a)+1.7*v)+.23*sin(32.*a-2.*v)+.21*cos(8.*a);
  float f = v*v*v*shape.z;
  float theta = v*(1.85+.115*beat+.07*shape.w);
  float width = shape.y*(1.035-.13*beat+.095*charge);
  float r = width*sin(theta)*(1.+.034*ruffle*f+.014*sin(8.*a+.45*v)*v);
  r += .024*sin(3.*a+phase*.45)*v*v + .045*pulse(v)*v;
  float y = shape.x*(cos(theta)-cos(1.85+.115*beat+.07*shape.w))*(.78+.11*beat);
  y += f*(.082*ruffle+.039*sin(5.*a+t)+.017*sin(a*48.+phase))+.052*v*sin(3.*a+t*.83);
  return vec3(cos(a)*r,y,sin(a)*r);
}
