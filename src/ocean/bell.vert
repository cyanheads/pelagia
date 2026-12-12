// src/ocean/bell.vert — glass umbrella and folded organs inside it.
out vec2 uv;
out vec3 normal, local;
flat out int layer;
vec3 surface(float a, float v) {
  vec3 p = bell(a,v,trail[0].w);
  if(gl_InstanceID==1){
    // A smaller, scalloped lining lifts away from the outer bell at the crown.
    p *= vec3(.92,.68,.92);
    p.y -= .024+.04*cos(16.*a)*v*v;
  }
  if(gl_InstanceID==2){
    float b = a + .52*v + .16*sin(t*.61);
    float r = (.36+.115*sin(b*6.)+.035*cos(b*12.))*sin(v*2.9)*shape.y;
    p = vec3(r*cos(a),shape.x*(.63-.73*v)+.08*sin(6.*b)*v,r*sin(a));
  }
  return orient(p,trail[0].z);
}
void main() {
  layer=gl_InstanceID;
  uv=coordinate();
  float a=uv.x*tau;
  float v=max(.0001,uv.y);
  local=surface(a,v);
  normal=normalize(cross(surface(a+.002,v)-surface(a-.002,v),surface(a,v+.001)-surface(a,v-.001)));
  gl_Position=project(local+vec3(trail[0].xy,0.));
}
