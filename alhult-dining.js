// ÅLHULT 406.007.93 and three 506.008.01 chairs. Centimetres, Y up.
function buildAlhult() {
  const xyz=[], rgb=[];
  const black=0x272625, leather=0x333130, ash=0x986d50;
  let direction=1, offsetX=0, offsetZ=0;
  function triangle(a,b,c,color) {
    const [u,v,w]=b.map((n,i)=>n-a[i]), [p,q,r]=c.map((n,i)=>n-a[i]);
    const x=v*r-w*q, y=w*p-u*r, z=u*q-v*p;
    const length=Math.hypot(x,y,z);
    if (length<1e-8) return;
    const light=.83+(.19*y+direction*(.12*z-.11*x))/length;
    for (const [i,j,k] of [a,b,c]) {
      xyz.push(offsetX+direction*i,j,offsetZ+direction*k);
      for (const shift of [16,8,0]) rgb.push(light*((color>>shift)&255)/255);
    }
  }
  function quad(a,b,c,d,color) {
    triangle(a,b,c,color);
    triangle(a,c,d,color);
  }
  function ring(x,y,z,width,depth,radius=0) {
    const points=[];
    for(let i=0;i<4;i++) {
      const cx=x+(i===0||i===3?1:-1)*(width/2-radius);
      const cz=z+(i<2?1:-1)*(depth/2-radius);
      for(let j=0;j<=(radius?3:0);j++) {
        const angle=(i+j/3)*Math.PI/2;
        points.push([cx+radius*Math.cos(angle),y,cz+radius*Math.sin(angle)]);
      }
    }
    return points;
  }
  function loft(rows,color,cap=true) {
    const first=rows[0], last=rows[rows.length-1];
    for(let i=0;i<first.length;i++) {
      const j=(i+1)%first.length;
      for(let k=1;k<rows.length;k++) {
        const a=rows[k-1],b=rows[k];
        quad(a[i],b[i],b[j],a[j],color);
      }
      if(i && j) {
        triangle(first[0],first[i],first[j],color);
        if(cap) triangle(last[0],last[j],last[i],color);
      }
    }
  }
  function rail(x,y,z,width,height,depth,dz=0,color=black) {
    loft([ring(x,y,z,width,depth),ring(x,y+height,z+dz,width,depth)],color);
  }

  // Square legs and recessed aprons below the edge-banded veneer.
  for(const side of [-1,1]) {
    for(const end of [-1,1]) rail(side*56.5,0,end*36.5,5.5,72.8,5.5);
    rail(0,65.5,side*37,108,7.3,2);
    rail(side*57,65.5,0,2,7.3,68);
  }
  rail(0,72.8,0,120,.35,80,0,0x754c34);
  loft([ring(0,73.15,0,120,80),ring(0,74.85,0,120,80),
        ring(0,75,0,119.7,79.7)],ash,false);
  // Adjacent strips share edges so grain stays flush at grazing angles.
  function grain(i,j) {
    const wave=Math.sin(i*.08+j*.4)*.38+Math.sin(j*.7)*.12;
    return [119.7*(j/10-.5),75,79.7*(i/180-.5)+(i===0||i===180?0:wave)];
  }
  for(let i=0;i<180;i++) {
    const tone=Math.round(5*Math.sin(i*i*37)+2*Math.sin(i*.32)+2*Math.sin(i*5));
    for(let j=0;j<10;j++) quad(grain(i,j),grain(i+1,j),grain(i+1,j+1),grain(i,j+1),ash+tone*0x010101);
  }

  function chair(x,facing) {
    direction=facing;
    offsetX=x;
    offsetZ=-48*facing;
    for(const side of [-1,1]) {
      rail(side*19.9,0,24,3.2,43,3.2);
      rail(side*18,0,-24,3.4,43,3.4,6);
      rail(side*18,43,-18,3.4,49,3.4,-7);
      rail(side*19,36,3,2,7,42);
      rail(side*19,22,2,1.9,3.5,44);
    }
    rail(0,36,24,37,7,2);
    rail(0,36,-18,36,7,2);
    for(const slat of [-3,-1,1,3]) rail(slat*3.58,43,-18,2.9,46,1.7,-6.57);
    rail(0,89,-24.57,33,3,2,-.43);
    rail(0,92,-25,43.5,2,4);
    // Rolled edge and slightly crowned black upholstered seat.
    loft([[43,44,42,1.4],[43.5,45,43,1.8],[44.4,44.8,42.8,2],
          [45.6,43,41,2.7],[46.5,39,37,4],[47,29,27,6]]
      .map(([y,w,d,r])=>ring(0,y,5.5,w,d,r)),leather);
  }
  chair(-26,1);
  chair(26,1);
  chair(0,-1);
  return {xyz,rgb};
}
