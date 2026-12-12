// src/ocean/bell.frag — refractive edges, branching radial canals and rows of photophores.
in vec2 uv;
in vec3 normal, local;
flat in int layer;
out vec4 color;

float thread(float x,float width) {
  float aa=max(.001,fwidth(x)*.52);
  return gauss((fract(x+.5)-.5)/(width+aa))*width/(width+aa);
}
float specks(vec2 p) {
  vec2 cell=floor(p);
  float n=hash(cell.x+cell.y*251.);
  vec2 d=fract(p)-.5+.64*(vec2(n,hash(n*352.))-.5);
  return smoothstep(.55,1.,n)*exp(-dot(d,d)*85.);
}
void main(){
  float a=uv.x*tau, v=uv.y;
  vec3 N=normalize(normal);
  float fresnel=pow(1.-abs(N.z),3.);
  float facing=gl_FrontFacing ? 1.:.48;
  float sun=sat(dot(N,normalize(vec3(.37,.82,.41))));
  float wavefront=pulse(v);
  float rib=uv.x*16.+.08*sin(a*3.+v*5.+t*.36)+.13*sin(v*5.-a*4.);
  float lace=noise(vec2(rib*4.,v*23.+phase*.15));
  float vein=rib+.043*sin(v*22.+a*6.)+.023*(lace-.5);
  float fork=abs(fract(vein+.5)-.5);
  float branch=.5*smoothstep(.26,.86,v)+.022*sin(v*31.+a*8.);
  float vessels=thread(vein,.012)+.66*thread(fork-branch,.008)
     +.28*thread(fork+branch*1.64,.007)+.20*thread(vein*4.+.14*sin(v*32.+a*16.),.018);
  vessels*=smoothstep(.06,.45,v)*(.34+.88*lace);
  float fibers=thread(rib*9.+.37*sin(17.*v+a*8.)+.38*lace,.05);
  float dust=specks(vec2(uv.x*193.,v*59.))+.5*specks(vec2(uv.x*390.,v*111.));
  float rim=gauss((1.-v)*155.)+.44*gauss((.974-v)*240.);
  float hem=smoothstep(.86,.99,v);
  float beads=pow(max(0.,cos(a*80.)),12.)*gauss((v-.986)*82.);
  vec3 blue=mix(silk,light,.48+.42*cos(rib*6.283+v*4.));
  vec3 hot=mix(light,vec3(1.),.48);
  vec3 c;
  float alpha;
  if(layer==0){
    float glass=.056+.125*sun+.085*sq(.5+.5*cos(vein*tau))+.026*fibers;
    float sheen=fresnel*(.79+.44*sin(7.*a+v*15.))+.54*pow(sun,49.);
    float caustic=gauss((v-.38-.045*sin(4.*a+v*9.+t*.45))*34.);
    float arc=gauss((v-.68+.06*sin(16.*a+.2*sin(8.*a))+.08*lace)*39.);
    float sweep=gauss((fract(v*.8-t*.14+sin(a*3.)*.14)-.5)*9.);
    c=blue*glass + light*(.46*vessels+.11*hem+.37*dust+wavefront*.52+arc*.12);
    c+=hot*(sheen+.21*caustic*(.3+lace)+(.18+.83*sweep)*vessels+.16*dust+rim*1.16);
    c+=fire*(2.73*beads+hem*(.08+fibers*.21));
    c+=silk*(.33*gauss((v-.93)*30.)+.09*lace);
    alpha=.11+.31*fresnel+.10*hem;
  } else if(layer==1) {
    c=silk*(.093+.15*lace+.14*fibers+.3*hem)+light*(vessels*.21+.37*fresnel+.24*dust);
    c+=fire*(.39*rim+beads*1.4+.21*hem*lace)+hot*.16*rim;
    alpha=.09;
  } else {
    float folds=sq(.5+.5*sin(a*12.+6.*v+.46*sin(a*6.+v*5.)));
    c=mix(silk,fire,.55+.42*sin(a*6.+v*3.))*(.12+folds*.21+.68*fresnel);
    c+=fire*(.8*vessels+.52*dust+.36*gauss((.63-v)*8.)+.33*charge);
    c+=hot*(.26*fresnel+.16*rim);
    alpha=.16;
  }
  color=vec4(c*facing*(1.+charge*.51+wavefront*.75),facing*alpha);
}
