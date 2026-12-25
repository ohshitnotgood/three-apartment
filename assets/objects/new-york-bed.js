// Mio New York, in centimetres. The local origin is the centre of the footprint.
// The requested footprint replaces the catalogue size. The vertical stack
// follows Mio's cross-section (19 cm legs, 28 cm base, 21 cm springs, 7 cm pad).
function buildBed(width, length) {
  const xyz=[], rgb=[];
  const fabric=[.75,.755,.765], cotton=[.98,.978,.966], metal=[.82,.83,.84];
  function vertex(x,y,z,color,brightness) {
    return [x,y,z,...color.map(v=>v*brightness)];
  }
  function triangle(a,b,c) {
    for (const p of [a,b,c]) {
      xyz.push(p[0],p[1],p[2]);
      rgb.push(p[3],p[4],p[5]);
    }
  }
  // Loft successive contours to give the fabric rolled edges and raised welts.
  function loft(rings) {
    for (let k=1;k<rings.length;k++) {
      const lower=rings[k-1],upper=rings[k];
      for (let i=0;i<lower.length;i++) {
        const j=(i+1)%lower.length;
        triangle(lower[i],upper[i],upper[j]);
        triangle(lower[i],upper[j],lower[j]);
      }
    }
    const bottom=rings[0],top=rings[rings.length-1];
    for (let i=1;i<bottom.length-1;i++) {
      triangle(bottom[0],bottom[i],bottom[i+1]);
      triangle(top[0],top[i+1],top[i]);
    }
  }
  function cushion(base,height,radius,color,welt) {
    const bevel=Math.min(2.4,height*.22);
    const profile=[
      [0,bevel,.64],[.35,bevel*.38,.76],[bevel,.35,.92],
      [height*.5,0,1],[height-bevel,.35,.98],
      [height-.8,.5,welt],[height-.48,.16,1],
      [height-.18,.55,.95],[height,bevel,1]
    ];
    // Sewn border around the upper face of the topper.
    if (color===cotton) profile.push([height,3,1],[height-.18,3.3,.89],[height,3.7,1]);
    loft(profile.map(([y,inset,shade])=>{
      const ring=[];
      for(let corner=0;corner<4;corner++) {
        const cx=(corner===0 || corner===3?-1:1)*(width/2-radius);
        const cz=(corner<2?-1:1)*(length/2-radius);
        for(let i=0;i<=6;i++) {
          const a=Math.PI+(corner+i/6)*Math.PI/2;
          const nx=Math.cos(a), nz=Math.sin(a);
          const light=inset>=3 || y===height ? shade : (.87-.065*nx+.035*nz)*shade;
          ring.push(vertex(cx+nx*(radius-inset),base+y,cz+nz*(radius-inset),color,light));
        }
      }
      return ring;
    }));
  }
  for(const x of [7-width/2,width/2-7]) for(const z of [7-length/2,length/2-7]) {
    const profile=[[0,1.35,.32],[.55,1.35,.32],[.55,1.4,1],[18,1.65,1],[18,2.4,.75],[19,2.4,.75]];
    loft(profile.map(([y,r,shade])=>Array.from({length:16},(_,i)=>{
      const a=i*Math.PI/8;
      return vertex(x+r*Math.cos(a),y,z+r*Math.sin(a),metal,shade*(.8+.2*Math.cos(3*a)));
    })));
  }
  cushion(19,28,5,fabric,.84);
  cushion(47,21,6,fabric,.84);
  cushion(68,7,6.5,cotton,.72);
  // Join the two faces at their sewn perimeter. Use the same samples for
  // the GLB and both renderers, including the small gathers along the seams.
  const {sin,cos,PI,abs,min,max,sqrt,hypot}=Math;
  const linen=[.995,.99,.985];
  function shell(nx,nz,sample) {
    for(const front of [true,false]) {
      let prev;
      for(let j=0;j<=nz;j++) {
        const row=Array.from({length:nx+1},(_,i)=>sample(i/nx,j/nz,front));
        if(j) for(let i=0;i<nx;i++) {
          const quad=[prev[i],row[i],row[i+1],prev[i+1]];
          // Both skins must use the diagonal leading into each corner.
          if((i===0 && j===nz) || (i===nx-1 && j===1)) quad.push(quad.shift());
          const [a,b,c,d]=quad;
          triangle(a,front?b:d,c);
          triangle(a,c,front?d:b);
        }
        prev=row;
      }
    }
  }

  // Both pillowcases have a level seam and a flattened underside.
  for(const side of [-1,1]) shell(24,16,(u,v,front)=>{
    const border=min(u*68,(1-u)*68,v*38,(1-v)*38);
    const fullness=(sin(PI*u)*sin(PI*v))**.37*min(1,border/3);
    const pleat=sin(63*u+6*v+side)*cos(14*v+3*u)*(1-fullness);
    const x=side*width/4+(2*u-1)*(34-1.5*sin(PI*v));
    const y=81+(front?(10+.8*pleat)*fullness:-min(6,9*fullness));
    const z=-length/2+21+(2*v-1)*(19-.8*sin(PI*u));
    return vertex(x,y,z,linen,front ? .81+.18*fullness+.04*pleat : .78);
  });

  // Map a rectangular sheet onto the mattress. Excess material falls
  // radially at each foot corner, keeping the long diagonal points intact.
  const half=width/2,foot=length/2;
  const taupe=[.79,.69,.60];
  const span=half+48;
  function drape(x,z,thickness) {
    const dx=Math.sign(x)*max(0,abs(x)-half+6);
    const dz=max(0,z-foot+6);
    const distance=hypot(dx,dz);
    const angle=min(PI/2,distance/7);
    const drop=max(0,distance-7*PI/2);
    const down=sin(angle);
    // Gather the hanging cloth in vertical folds, tightest at the corners.
    const corner=dx && dz ? Math.atan2(dz,abs(dx)) : 0;
    const along=dx ? Math.sign(dx)*(half-6+8*(PI/2-corner)+max(0,foot-6-z)) : x;
    const phase=.31*along+.9*sin(.12*along)+.013*drop;
    const gather=.55+.35*sin(.095*along+.7)+.1*cos(.24*along);
    const fold=gather*(sin(phase)+.36*sin(2.7*phase+.046*drop));
    const radius=7+thickness*(1-.59*down);
    const reach=radius*down+min(1,drop/30)*(.65+.85*fold);
    const scale=distance?reach/distance-1:0;
    // Let the corner fan out diagonally near the hem.
    const flare=max(0,drop-38)/27;
    const y=68+radius*cos(angle)-drop+4*flare*flare;
    return [x+dx*scale+(dx/(distance||1))*4*flare,y,z+dz*scale+(dz/(distance||1))*4*flare,down,fold];
  }

  // The cuff and throw follow the duvet's surface, including its side folds.
  function layer(kind,rows) {
    const cuff=kind==='cuff', blanket=kind==='throw';
    shell(96,rows,(u,v,front)=>{
      const x=(2*u-1)*span;
      const start=-foot+42+1.4*cos(.069*x)+.7*sin(.13*x);
      const end=foot+46+1.5*sin(.084*x);
      const z=blanket?13+39*v+2*sin(.04*x+v)+1.4*x/half:
        cuff?start+v*(29+1.6*cos(.09*x)):start+v*(end-start);
      const edge=min(u,1-u)*2*span;
      const seam=min(edge,min(v,1-v)*(blanket?39:cuff?29:end-start));
      const rim=sqrt(min(1,seam/(blanket?1.5:5)));
      const wave=sin(.057*x+.033*z)+.65*cos(.09*z-.04*x);
      const base=10+.9*wave+.36*sin(.16*x+.11*z+wave);
      const border=min(edge,z-start,end-z);
      const cover=1+(base-1)*sqrt(min(1,max(0,border)/5));
      const pleat=sin(.43*z+.8*wave)+.46*sin(.86*z+.035*x+wave);
      const lift=blanket?1.65+.65*pleat:5.7+.6*wave;
      const thickness=blanket||cuff ? cover+.55+(front?lift*rim:0)
        : 1+(front?base-1:-1)*rim;
      const [px,y,pz,down,fold]=drape(x,z,thickness);
      const light=.97+.018*wave+down*(.096*fold-.115)
        +(blanket ? .05*pleat : 0)-.105*(1-rim);
      return vertex(px,y,pz,blanket?taupe:linen,front?light:.69);
    });
  }
  layer('duvet',64);
  layer('cuff',14);
  layer('throw',28);

  // Short twisted tassels along the two hanging edges of the throw.
  for(const side of [-1,1]) for(let i=0;i<36;i++) {
    const v=(i+.5)/36, x=side*span;
    const z=13+39*v+2*sin(.04*x+v)+1.4*x/half;
    const [px,y,pz]=drape(x,z,1.55);
    const strand=(s,h)=>vertex(px+side*(.35+.3*h*sin(i)),y-h*(6+.7*cos(i)),
      pz+s*(.34-.18*h)+.5*h*sin(3*i),taupe,.82+.1*s);
    const a=strand(-1,0),b=strand(1,0),c=strand(1,1),d=strand(-1,1);
    triangle(a,b,c);
    triangle(a,c,d);
    triangle(c,b,a);
    triangle(d,c,a);
  }
  return {xyz,rgb};
}
