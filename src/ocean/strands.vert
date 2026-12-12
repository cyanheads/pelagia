// src/ocean/strands.vert — silk filaments on the rim, ruffled oral arms underneath.
out vec2 uv;
out vec3 ink;
out float power, distanceDown;
flat out float seed;
uniform bool ribbon, pearls;

vec4 history(float s){
  float index=clamp(s*13.,0.,46.99);
  int joint=int(index);
  return mix(trail[joint],trail[joint+1],fract(index));
}

vec3 strand(float a, float s, float width, float id, float k) {
  vec4 pose=history(s);
  float opening=1.-exp(-s*2.5);
  float drift=sin(s*3.-t*1.17+a*2.);
  float turn=a+s*(.32+shape.w*1.51)+.37*drift*opening;
  float outflow=1.-exp(-s*.8);
  float undulate=sin(t*1.37-s*4.4+id);
  vec3 root=bell(a,1.,pose.w);
  vec3 p;
  if(ribbon){
    float fold=sin(s*14.-phase*1.4+id+width*1.5)+.41*sin(30.*s-t*3.+id-width*3.);
    float twirl=turn+sin(id)*s*.83;
    float radius=shape.y*(.132+.21*k+.14*drift*opening);
    float w=width*(.112+.057*sin(s*4.+id))*(1.-smoothstep(1.25,2.95,s))*(.67+.48*shape.z);
    float fabric=fold*(.024+.059*abs(width))+.017*sin(54.*s+id+width*6.+phase)*width*width;
    float theta=twirl+1.18*sin(3.*s-phase*.6+id)+fold*.27;
    p=vec3(radius*cos(twirl)+w*cos(theta)+fabric*sin(theta), .24-s+.045*fold*width,
           radius*sin(twirl)+w*sin(theta)-fabric*cos(theta));
  } else {
    float radius=length(root.xz)*(1.-.54*opening+.27*outflow*sin(3.*a-s*2.+t*.58));
    radius+=opening*(.18*undulate+.26*(k-.4)+.047*sin(s*10.-phase*2.+id));
    radius+=.32*charge*outflow+.26*pulse(1.+s)*opening;
    p=vec3(radius*cos(turn),root.y-s,radius*sin(turn));
    p.xz+=opening*.035*vec2(cos(id+s*13.-t),sin(id+s*8.+t));
  }
  p.x += outflow*(.46*sin(2.02*s-t*.86)+.25*sin(a+phase*.45));
  p.z += outflow*.34*cos(2.38*s-t*.88);
  p=orient(p,pose.z*(1.-.39*outflow));
  p.xy+=pose.xy;
  return p;
}

void main() {
  uv=coordinate();
  float id=float(gl_InstanceID);
  seed=hash(id+172.);
  float k=hash(id+77.);
  float a=id*2.39996323+t*.064;
  float len=ribbon ? 1.48+1.46*k : .3+3.92*seed*seed;
  if(!ribbon && gl_InstanceID%7==0) len=3.4+k;
  float position=hash(id*72.+float(gl_VertexID)*13.17);
  if(pearls) uv=vec2(.5,fract(position+.092*t/(len+.21)));
  float s=len*uv.y;
  float w=2.*uv.x-1.;
  vec3 p=strand(a,s,w,id,k);
  if(pearls){
    float size=hash(id*6.+float(gl_VertexID)*9.73);
    gl_PointSize=max(2.,resolution.y/view.y*(.021+.077*pow(size,5.))*(1.+.55*charge));
  }else if(!ribbon){
    vec2 axis=strand(a,s+.006,w,id,k).xy-p.xy;
    vec2 across=normalize(vec2(axis.y,-axis.x));
    float pixel=view.y/resolution.y;
    float halfWidth=max(pixel*.98,(.0024+.004*pow(k,9.))*(1.-.54*uv.y));
    p.xy+=across*w*halfWidth;
  }
  float heat=smoothstep(.70,.9,hash(id*2.+99.));
  ink=mix(mix(silk,light,.12+.8*k),fire,heat);
  power=(.65+.35*sin(s*5.-phase+id))*(.76+.33*p.z);
  distanceDown=s;
  gl_Position=project(p);
}
