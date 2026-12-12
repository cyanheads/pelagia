// src/ocean/motes.frag — soft discs outside the focal plane.
in vec3 tint;
in float blur;
out vec4 color;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float d=dot(p,p);
  float core=exp(-d*21.)+.13*exp(-d*3.6);
  float halo=.28*exp(-d*2.)+.085*gauss((d-.54)*7.);
  color=vec4(tint*mix(core,halo,blur),0.);
}
