// src/ocean/blur.frag — low-pass before each reduction to keep subpixel threads stable.
in vec2 uv;
uniform sampler2D source;
out vec4 color;
void main(){
  vec2 d=1./vec2(textureSize(source,0));
  vec3 sum=texture(source,uv).rgb*4.;
  sum+=texture(source,uv+d).rgb+texture(source,uv-d).rgb;
  d.x=-d.x;
  sum+=texture(source,uv+d).rgb+texture(source,uv-d).rgb;
  color=vec4(sum*.125,1.);
}
