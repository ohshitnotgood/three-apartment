// YLLEVAD 304.297.74, dimensions in cm. The mounting plane is Z = 0.
function buildYllevadGrid() {
  const xyz=[],rgb=[];
  function quad(a,b,c,d,tint) {
    for (const v of [a,b,c,a,c,d]) {
      xyz.push(...v);
      rgb.push(...tint);
    }
  }
  for (const x of [-27,0,27]) for (const y of [-18,18]) {
    function ring(inset,z) {
      const w=11-inset,h=15.5-inset;
      return [[x-w,y-h,z],[x+w,y-h,z],[x+w,y+h,z],[x-w,y+h,z]];
    }
    // Wrap the black moulding around the recessed insert, easing both lips.
    const profile=[[0,0],[0,1.4],[.1,1.5],[.61,1.5],[.7,1.41],[.7,1.18]];
    const shades=[.085,.235,.124,.18,.065];
    let edge=ring(0,0);
    quad(...[...edge].reverse(),[.22,.21,.2]);
    for (let i=1;i<profile.length;i++) {
      const next=ring(...profile[i]), t=shades[i-1];
      for (let j=0;j<4;j++) {
        const k=(j+1)%4;
        quad(edge[j],edge[k],next[k],next[j],[t,t,t+.008]);
      }
      edge=next;
    }
    quad(...edge,[.98,.97,.94]);
  }
  return {xyz,rgb};
}
