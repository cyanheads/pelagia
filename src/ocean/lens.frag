// src/ocean/lens.frag — scatter highlights into adjacent water at three spatial scales.
in vec2 uv;
uniform sampler2D source, fine, mediumBlur, wide;
out vec4 color;
void main(){
  vec2 delta=(uv-.5)*view-wave.xy;
  float dist=length(delta);
  float d=dist-3.05*wave.z;
  vec2 refraction=delta/(dist+.001)/view*wave.w*exp(-wave.z*1.5)*gauss(d*4.)*sin(d*19.)*.064;
  vec3 c=texture(source,uv+refraction).rgb;
  vec3 halo=texture(fine,uv).rgb*.2+texture(mediumBlur,uv).rgb*.34+texture(wide,uv).rgb*.49;
  c+=max(vec3(0.),halo-.078)*.72;
  c=1.-exp(-1.4*c);
  c=max(vec3(0.),c+(c-dot(c,vec3(.23,.61,.16)))*.26);
  c*=1.-.72*dot(uv-.5,uv-.5);
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  color=vec4(c+(grain-.5)*.018,1.);
}
