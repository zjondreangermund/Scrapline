class Biquad{
 constructor(b0,b1,b2,a0,a1,a2){this.b0=b0/a0;this.b1=b1/a0;this.b2=b2/a0;this.a1=a1/a0;this.a2=a2/a0;this.x1=0;this.x2=0;this.y1=0;this.y2=0;}
 tick(x){const y=this.b0*x+this.b1*this.x1+this.b2*this.x2-this.a1*this.y1-this.a2*this.y2;this.x2=this.x1;this.x1=x;this.y2=this.y1;this.y1=y;return y;}
}
export function recordedTone(sampleRate,options={}){
 const w=2*Math.PI*65/sampleRate,c=Math.cos(w),alpha=Math.sin(w)/(2*Math.SQRT1_2);
 const hp=new Biquad((1+c)/2,-(1+c),(1+c)/2,1+alpha,-2*c,1-alpha);
 const peakW=2*Math.PI*(options.bodyHz??280)/sampleRate,peakA=10**((options.bodyDb??-2.5)/40),peakAlpha=Math.sin(peakW)/(2*.8);
 const body=new Biquad(1+peakAlpha*peakA,-2*Math.cos(peakW),1-peakAlpha*peakA,1+peakAlpha/peakA,-2*Math.cos(peakW),1-peakAlpha/peakA);
 const shelfW=2*Math.PI*1800/sampleRate,A=10**((options.presenceDb??2.5)/40),C=Math.cos(shelfW),beta=Math.sin(shelfW)*Math.sqrt(2*A);
 const clarity=new Biquad(A*((A+1)+(A-1)*C+beta),-2*A*((A-1)+(A+1)*C),A*((A+1)+(A-1)*C-beta),(A+1)-(A-1)*C+beta,2*((A-1)-(A+1)*C),(A+1)-(A-1)*C-beta);
 return {tick(x){return clarity.tick(body.tick(hp.tick(x)));}};
}
