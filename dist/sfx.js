// Original interactive sound effects; independent of score, generated at runtime.
let ctx, noise, output;
function audio(){const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(!C)return;ctx||=new C();if(ctx.state==='suspended')ctx.resume().catch(()=>{});if(!output){output=ctx.createDynamicsCompressor();output.threshold.value=-17;output.ratio.value=4;output.connect(ctx.destination)}if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);let a=noise.getChannelData(0),v=0;for(let i=0;i<a.length;i++){v=.42*v+.58*(Math.random()*2-1);a[i]=v}}return ctx}
export function unlockSFX(){try{audio()}catch{}}
function sweep(t,d,f1,f2,gain,type='sine'){let n=ctx.createOscillator(),g=ctx.createGain();n.type=type;n.frequency.setValueAtTime(f1,t);n.frequency.exponentialRampToValueAtTime(Math.max(14,f2),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,gain),t+Math.min(.017,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);n.connect(g);g.connect(output);n.start(t);n.stop(t+d+.02)}
function gust(t,d,f1,f2,gain,q=1){let src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=noise;filter.type='bandpass';filter.Q.value=q;filter.frequency.setValueAtTime(f1,t);filter.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(gain,t+Math.min(.03,d*.2));g.gain.exponentialRampToValueAtTime(.0001,t+d);src.connect(filter);filter.connect(g);g.connect(output);src.start(t,Math.random()*.4,d);src.stop(t+d+.01)}
export function playSFX(kind){try{if(!audio())return;let t=ctx.currentTime+.008;
 switch(kind){
 case 'sword':gust(t,.23,3200,520,.13,2);sweep(t,.16,1230,510,.057,'triangle');sweep(t+.04,.16,2160,1720,.018);break;
 case 'volley':for(let i=0;i<6;i++){let a=t+i*.056;gust(a,.24,3500+i*150,420,.11,2.2);sweep(a,.16,1400+i*90,740,.036,'triangle')}sweep(t,.55,160,52,.067);break;
 case 'bloodEscape':sweep(t,.75,122,38,.15,'triangle');gust(t,.80,1600,350,.15,1.2);for(let i=0;i<4;i++)gust(t+i*.09,.14,5200,1050,.085,2.4);break;
 case 'wing':gust(t,.72,850,3300,.14,.8);gust(t+.17,.42,4100,500,.18,1.4);sweep(t,.45,260,51,.115);for(let i=0;i<4;i++)gust(t+.11+i*.078,.13,6500,1300,.08,3);break;
 case 'thunder':sweep(t,.63,115,27,.28);gust(t,.65,7500,250,.22,.7);for(let i=0;i<5;i++)gust(t+i*.036,.11,5300,900,.13,1.6);break;
 case 'array':sweep(t,.85,66,34,.18);gust(t,.72,1800,350,.12,.7);for(let i=0;i<8;i++){let a=t+i*.079;sweep(a,.6,940+i*175,530+i*42,.042,'triangle');gust(a,.19,4700,800,.072,2.6)}break;
 case 'dash':gust(t,.32,1550,610,.15,1);sweep(t,.25,340,130,.09);break;
 case 'impact':gust(t,.17,850,130,.12,1.3);sweep(t,.19,140,42,.15);break;
 case 'shield':sweep(t,.42,520,890,.07);sweep(t+.015,.60,980,710,.042);gust(t,.32,2700,810,.06,3);break;
 case 'fire':gust(t,.7,1500,420,.15,.6);sweep(t,.46,180,53,.12);break;
 case 'songward':sweep(t,.35,760,1120,.045,'sine');sweep(t+.07,.55,1340,730,.035,'triangle');gust(t,.45,2900,1100,.065,3);break;
 case 'songblade':for(let i=0;i<5;i++){let st=t+i*.055;gust(st,.20,3600,1050,.075,2.5);sweep(st,.19,1800+i*125,1050,.029,'triangle')}gust(t+.16,.45,1600,470,.09,1.2);break;
 case 'rain':for(let i=0;i<7;i++)gust(t+i*.04,.21,4800,600,.085,2);sweep(t,.34,440,105,.065);break;
 case 'sound':sweep(t,.42,1080,390,.07,'triangle');sweep(t+.075,.43,1550,820,.06);gust(t,.43,1900,720,.07,4);break;
 case 'drain':gust(t,.50,1000,160,.12,.9);sweep(t,.66,90,165,.11,'triangle');break;
 case 'body':case 'burst':sweep(t,.36,190,30,.20);gust(t,.29,1200,170,.17,.6);break;
 case 'fox':gust(t,.39,2100,320,.12,1.6);sweep(t,.25,840,280,.045);break;
 case 'cone':gust(t,.34,2500,350,.15,1);sweep(t,.27,310,90,.08);break;
 case 'swarm':for(let i=0;i<6;i++)gust(t+i*.045,.15,3600+i*170,1300,.07,4);break;
 case 'ice':for(let i=0;i<5;i++)sweep(t+i*.045,.25,2100+i*210,1200+i*73,.038,'triangle');gust(t,.36,6500,1800,.075,3);break;
 default:gust(t,.39,2800,490,.11,1.1);sweep(t,.45,420,110,.085,'triangle')
 }}catch{}}
