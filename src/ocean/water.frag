// src/ocean/water.frag — a surface high above the camera casts moving shafts through the water.
in vec2 uv;
out vec4 color;
void main(){
  vec2 p=(uv-.5)*view;
  float angle=(p.x-.4*view.y)/(view.y*(1.06-uv.y*.39));
  float shimmer = noise(vec2(angle*14.+.14*t,t*.12));
  float shafts= .51*shimmer+.29*noise(vec2(angle*41.,t*.21))+.2*noise(vec2(angle*106.-t*.18,t*.14));
  float pool=gauss((uv.x-.67)*2.45)*pow(uv.y,2.35);
  vec3 deep=mix(vec3(.006,.018,.044),light*.085,uv.y*.68);
  deep+=light*(pool*(.048+.34*shafts*shafts)+.014*shimmer);
  deep+=silk*.051*gauss((uv.x-.31)*3.)*gauss((uv.y-.61)*2.);
  vec2 delta=p-trail[0].xy;
  deep+=mix(silk,light,.35)*(.095+.062*charge)*exp(-.64*dot(delta,delta));

  float dist=length(p-wave.xy);
  float r=dist-3.05*wave.z;
  float ripple=gauss(r*5.)*.16+gauss(r*50.)*.28+gauss((r+.14)*86.)*.12;
  deep+=mix(light,fire,.28)*ripple*wave.w*exp(-1.45*wave.z)*(.46+shimmer);
  color=vec4(deep,1.);
}
