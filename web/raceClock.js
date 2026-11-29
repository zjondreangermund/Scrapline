// Physics runs at 120 Hz independently of how often the GPU draws a frame.
// The caller resets timing on visibility changes; visible low-FPS frames keep all time.
export class RaceClock {
  constructor(step=1/120) { this.step=step; this.reset(); }
  reset() { this.remainder=0; }
  advance(seconds, simulate) {
    if(!Number.isFinite(seconds)||seconds<=0)return;
    this.remainder+=seconds;
    while(this.remainder+1e-10>=this.step) {
      simulate(this.step);
      this.remainder-=this.step;
    }
    this.remainder=Math.max(0,this.remainder);
  }
}
