// KIVIK three-seat sofa in centimetres, centred on the floor and facing +Z.
function buildKivik() {
  const xyz=[], rgb=[];
  const fabric=[.845,.796,.718], foot=[.36,.32,.28];
  function triangle(a,b,c,color,shade) {
    xyz.push(...a,...b,...c);
    for (let i=0;i<3;i++) for (const channel of color) rgb.push(channel*shade);
  }

  // Loft rounded upholstery panels. The inset and shade at each height
  // form the rolled edges, piping and shallow crown of each cushion.
  function panel(x,z,w,d,base,height,radius,soft=false,lean=0,color=fabric) {
    const profile=soft ? [
      [0,3,.73],[.04,1.2,.85],[.12,.35,.94],[.48,0,1],
      [.82,.45,.99],[.84,.22,1.06],[.86,.5,.91],[.93,1.6,1],
      [.98,4,1.02],[1,7,1.03]
    ] : [[0,1,.72],[.04,.2,.9],[.12,0,.97],[.94,0,1],[.99,.4,1],[1,1.2,1.02]];
    const rings=profile.map(([t,inset])=>{
      const ring=[], r=Math.max(.4,radius-inset*.55);
      for (let corner=0;corner<4;corner++) {
        const cx=x+(corner===0 || corner===3?-1:1)*(w/2-inset-r);
        const cz=z+lean*t+(corner<2?-1:1)*(d/2-inset-r);
        for (let j=0;j<=5;j++) {
          const a=Math.PI+(corner+j/5)*Math.PI/2;
          ring.push([cx+r*Math.cos(a),base+t*height,cz+r*Math.sin(a)]);
        }
      }
      return ring;
    });
    const bottom=rings[0], top=rings[rings.length-1];
    for (let i=0;i<bottom.length;i++) {
      const j=(i+1)%bottom.length;
      for (let k=1;k<rings.length;k++) {
        const a=rings[k-1][i], b=rings[k][i], c=rings[k][j], e=rings[k-1][j];
        const dx=e[0]-a[0], dz=e[2]-a[2];
        const light=.84+(.06*dx-.08*dz)/Math.hypot(dx,dz);
        const slope=Math.atan2(profile[k][1]-profile[k-1][1],b[1]-a[1]);
        const shade=profile[k][2]*(light+(1-light)*Math.sin(slope));
        triangle(a,b,c,color,shade);
        triangle(a,c,e,color,shade);
      }
      triangle([x,base,z],bottom[i],bottom[j],color,.64);
      triangle([x,base+height,z+lean],top[j],top[i],color,1.03);
    }
  }
  for (const side of [-1,1]) {
    for (const z of [-39,39]) panel(side*104,z,8,8,0,5,1.5,false,0,foot);
    panel(side*102,0,24,95,5,49,3);
  }
  panel(0,0,180,94,5,21,2);
  panel(0,-41,180,13,26,44,2.5);
  for (const side of [-1,1]) {
    panel(side*45,7.5,89.8,80,26,19,5,true);
    panel(side*45,-23.5,89.8,22,44,39,5,true,-10);
  }
  return {xyz,rgb};
}
