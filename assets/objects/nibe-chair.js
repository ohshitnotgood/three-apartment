// NIBE at its lowest setting. Centimetres, Y up, seat facing +Z.
function buildNibe() {
  const xyz=[], rgb=[];
  const shell=0xbac1c9, trim=0x939faa, panel=0xc6cfd5, pillow=0xdde1e2;
  const frame=0x89949e, wheel=0x707c86, silver=0xb1bdc5;
  const add=(a,b,k=1)=>a.map((v,i)=>v+k*b[i]);
  const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
  const unit=a=>a.map(v=>v/Math.hypot(...a));
  function triangle(a,b,c,color) {
    const normal=cross(add(b,a,-1),add(c,a,-1));
    if (Math.hypot(...normal)<1e-7) return;
    const [x,y,z]=unit(normal);
    const light=.86-.09*x+.16*y+.065*z;
    xyz.push(...a,...b,...c);
    for(let i=0;i<3;i++) for(const shift of [16,8,0])
      rgb.push(Math.min(1,light*((color>>shift)&255)/255));
  }
  function loft(rings,color) {
    const last=rings.length-1, n=rings[0].length;
    for(let i=0;i<n;i++) {
      const j=(i+1)%n;
      for(let k=1;k<=last;k++) {
        const a=rings[k-1],b=rings[k];
        triangle(a[i],b[i],b[j],color);
        triangle(a[i],b[j],a[j],color);
      }
      if(i>0 && i<n-1) {
        triangle(rings[0][0],rings[0][i],rings[0][j],color);
        triangle(rings[last][0],rings[last][j],rings[last][i],color);
      }
    }
  }
  // Horizontal upholstery contours [height, centre X/Z, half width/depth].
  function pad(color,rows,power=.52,n=20) {
    const curve=t=>Math.sign(t)*Math.abs(t)**power;
    loft(rows.map(([y,x,z,w,d])=>Array.from({length:n},(_,i)=>{
      const a=i*2*Math.PI/n;
      return [x+w*curve(Math.cos(a)),y,z+d*curve(Math.sin(a))];
    })),color);
  }
  function rod(a,b,r,color,end=r,n=10) {
    const axis=unit(add(b,a,-1));
    const u=unit(cross(axis,Math.abs(axis[0])<.8?[1,0,0]:[0,0,1]));
    const v=cross(u,axis);
    loft([a,b].map((p,k)=>Array.from({length:n},(_,i)=>{
      const t=i*2*Math.PI/n, radius=k?end:r;
      return add(add(p,u,radius*Math.cos(t)),v,radius*Math.sin(t));
    })),color);
  }
  // Twin-wheel casters, tapered spokes and telescoping lift.
  for(let i=0;i<5;i++) {
    const t=i*2*Math.PI/5, c=Math.cos(t),s=Math.sin(t);
    const at=(r,h,w=0)=>[s*r+c*w,h,c*r-s*w];
    for(const side of [-1,1]) {
      rod(at(32,3,side*.25),at(32,3,side*2.2),3,wheel,3,14);
      rod(at(32,3,side*2.2),at(32,3,side*2.4),1.65,silver);
    }
    rod(at(32,3),at(32,8),1.25,frame);
    rod(at(1,12),at(32,8),3.6,frame,2.3,6);
  }
  for(const [y,h,r,color] of [[9,16,4.7,frame],[16,24,3.8,trim],[24,29,3.3,frame],
      [29,35,2.4,silver],[34,37,9,frame]]) rod([0,y,0],[0,h,0],r,color,r,16);
  rod([0,35,1],[23,31,7],.55,frame);
  rod([22,31,7],[25,29,8],1.4,trim);
  pad(shell,[[36,0,2,22,21],[37,0,2,25,24],[42,0,2,25,24],[45,0,2,23,23]],.34);
  pad(panel,[[43,0,2,17,23],[45,0,2,16,24],[45.3,0,2,14,22]]);
  // Split the upper back at the two harness openings.
  pad(shell,[[40,0,-21,17,4],[58,0,-22,20,5],[83,0,-25,21,5],
    [97,0,-27,20,5],[102,0,-28,17,4.5]]);
  pad(shell,[[100,0,-28,3,4.5],[110,0,-29,3,4.5]]);
  pad(shell,[[109,0,-29,16,4.5],[115,0,-30,14,4.5],[122,0,-31,12,4],
    [125,0,-31,10,3],[126,0,-31,7,2]]);
  pad(panel,[[46,0,-15,13,3],[63,0,-17,15,4],[83,0,-20,15,4],[101,0,-24,14,3]]);
  for(const side of [-1,1]) {
    const mirror=rows=>rows.map(([y,x,...rest])=>[y,x*side,...rest]);
    pad(trim,mirror([[38,22,3,4,20],[43,22,3,5,22],[48,23,-3,4,16],[51,23,-7,2,9]]));
    rod([side*17,38,3],[side*30,38,3],2.1,frame);
    rod([side*30,37,3],[side*30,57,3],2.2,frame);
    rod([side*30,54,3],[side*30,61,3],2.55,trim);
    pad(shell,mirror([[60,30,4,4,11],[61,30,4,5,13],[62.5,30,4,5,13],[63,30,4,4,12]]),.42,12);
    rod([22*side,45,-16],[27*side,45,-16],5,frame,5,16);
    rod([27*side,45,-16],[27.6*side,45,-16],3.8,trim);
    // Curved bolsters flare out around the shoulders and wrap the lower back.
    pad(shell,mirror([[43,19,-16,4,6],[52,21,-14,5,9],[65,19,-17,5,8],
      [78,18,-20,5,7],[91,22,-21,6,8],[96,22,-22,6,8],[102,17,-25,5,6],
      [109,13,-28,3.6,5],[113,12,-30,2,3]]));
    pad(trim,mirror([[47,20,-10,1,3],[53,21,-6,2,1.5],[65,19,-10,2,1.5],
      [78,18,-14,2,1.5],[92,22,-14,2.6,2],[97,21,-15,2,2],[103,17,-21,1,1]]));
    pad(trim,mirror([[46,6,-12,1.35,.45],[63,6,-13,1.35,.45],
      [83,6,-16,1.35,.45],[101,6,-21,1.35,.45]]),.3,8);
  }
  // Lumbar roll and pinched neck pillow.
  pad(pillow,[[60,0,-12,13,4],[62,0,-11,16,6],[69,0,-12,17,8],
    [76,0,-14,16,6],[78,0,-15,13,4]]);
  pad(pillow,[[91,0,-19,13,4],[93,0,-18,15,6],[99,0,-19,13,7],
    [105,0,-20,15,6],[107,0,-21,13,4]]);
  return {xyz,rgb};
}
