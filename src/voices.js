// Original cartoon vocalizations. Each gesture is [start, length, pitch contour,
// opening vowel, closing vowel, level, breath]. No samples or speech services.
const vowels={
  a:[890,1390,2890],e:[610,2130,3050],i:[370,2570,3330],
  o:[560,930,2620],u:[360,790,2340],ah:[745,1210,2670]
};
const gestures={
  ow:[[0,.225,[285,422,325,211,152],'a','o',1,.14]],
  fall:[[0,.63,[255,415,470,426,399,347,271,202,137,99],'e','a',1,.25]],
  yay:[[0,.115,[280,365,505],'i','e',.76,.16],[.083,.355,[460,518,531,510,441,365],'e','a',1,.1]],
  woo:[[0,.31,[234,298,486,517,459],'o','u',1,.12],[.32,.22,[400,510,455,328],'u','o',.92,.2]],
  laugh:[[0,.175,[294,427,340,237],'ah','a',1,.35],[.195,.145,[286,371,300,221],'a','ah',.93,.42],
    [.361,.165,[260,342,263,182],'a','ah',.95,.43],[.56,.205,[213,304,248,184,143],'ah','o',.79,.4]]
};
function cartoonVoice(ctx,id){
  const syllables=gestures[id],rate=24000;
  const length=Math.ceil(Math.max(...syllables.map(s=>s[0]+s[1]))*rate);
  const buffer=ctx.createBuffer(1,length,rate),out=buffer.getChannelData(0);
  let seed=11231;
  const noise=()=>((seed=Math.imul(16807,seed)>>>0)/2147483648-1);
  for(const [start,duration,pitches,from,to,level,breath] of syllables){
    let phase=0,air=0;
    // Three resonances follow the mouth opening as the pitch rises and falls.
    const bands=[95,133,208].map((bw,k)=>{
      const r=Math.exp(-Math.PI*bw/rate);
      return {r,y:0,z:0,c:0,gain:[1,.59,.26][k]*(1-r)};
    });
    for(let n=0;n<Math.floor(duration*rate);n++){
      const sec=n/rate,t=sec/duration,at=t*(pitches.length-1),i=Math.floor(at);
      const pitch=pitches[i]+(pitches[i+1]-pitches[i])*(at-i);
      const flutter=Math.sin(sec*2*Math.PI*13)*.019+noise()*.025;
      phase=(phase+pitch*(1+flutter)/rate)%1;
      air=.55*air+.45*noise();
      const h=Math.exp(-sec*52);
      const buzz=2*phase-1+.44*Math.sin(phase*Math.PI*2);
      const excitation=(1-h)*buzz+air*(breath+1.65*h);
      let sample=0;
      for(let k=0;k<3;k++){
        const b=bands[k];
        if(n%16===0){
          const hz=vowels[from][k]+(vowels[to][k]-vowels[from][k])*t;
          b.c=2*b.r*Math.cos(2*Math.PI*hz/rate);
        }
        const v=b.gain*excitation+b.c*b.y-b.r*b.r*b.z;
        b.z=b.y;b.y=v;sample+=v;
      }
      const env=Math.min(1,sec/.012,(1-t)*3.8)*(1-.35*t)*level;
      out[Math.round(start*rate)+n]+=env*Math.tanh(sample*1.85);
    }
  }
  let peak=.01;
  for(const s of out)peak=Math.max(peak,Math.abs(s));
  for(let i=0;i<length;i++)out[i]/=peak;
  return buffer;
}
