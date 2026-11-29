const NS='http://www.w3.org/2000/svg';
export function rpmAngle(rpm,maxRpm){return -128+Math.max(0,Math.min(1,rpm/maxRpm))*256;}
function point(rpm,max,r=80){const a=rpmAngle(rpm,max)*Math.PI/180;return [100+Math.sin(a)*r,100-Math.cos(a)*r];}
export function bandPath(min,max,scale){const a=point(min,scale,87),b=point(max,scale,87);return `M${a} A87,87 0 0,1 ${b}`;}
export function buildTachometer(container,profile){
  container.querySelector('.vehicle-dial')?.remove();
  const theme={text:'#ecead8',rim:'#77786f',needle:'#f15a37',...profile.instruments};
  for(const needle of container.querySelectorAll('.tach-needle,.speed-needle'))needle.style.background=theme.needle;
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 200 200');svg.setAttribute('class','vehicle-dial');svg.setAttribute('aria-hidden','true');
  const add=(tag,attrs,text)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;svg.append(el);return el;};
  add('circle',{cx:100,cy:100,r:96,fill:'#111312',stroke:theme.rim,'stroke-width':2});
  add('path',{d:bandPath(profile.tach.redline,profile.tach.maxRpm,profile.tach.maxRpm),fill:'none',stroke:'#cc382c','stroke-width':8});
  const band=add('path',{d:bandPath(profile.launch.min,profile.launch.max,profile.tach.maxRpm),fill:'none',stroke:'#54ed91','stroke-width':5});
  for(let rpm=0;rpm<=profile.tach.maxRpm;rpm+=200){
    const major=rpm%1000===0,a=point(rpm,profile.tach.maxRpm,major?73:80),b=point(rpm,profile.tach.maxRpm,90);
    add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:theme.text,'stroke-width':major?2.5:1});
    if(major){const c=point(rpm,profile.tach.maxRpm,60);add('text',{x:c[0],y:c[1]+4,fill:theme.text,'text-anchor':'middle','font-size':14,'font-family':'Arial'},String(rpm/1000));}
  }
  add('text',{x:100,y:133,fill:theme.text,'text-anchor':'middle','font-size':8},'1/min ×1000');
  add('text',{x:100,y:182,fill:theme.text,'text-anchor':'middle','font-size':8},profile.tach.label);
  container.prepend(svg);
  return {setBand(min,max){band.setAttribute('d',bandPath(min,max,profile.tach.maxRpm));}};
}

export function buildSpeedometer(container,profile){
  container.querySelector('.vehicle-dial')?.remove();
  const theme={text:'#ecead8',rim:'#77786f',needle:'#f15a37',...profile.instruments};
  for(const needle of container.querySelectorAll('.tach-needle,.speed-needle'))needle.style.background=theme.needle;
  const max=profile.speedometer?.maxKmh||240;
  const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 200 200');svg.setAttribute('class','vehicle-dial');svg.setAttribute('aria-hidden','true');
  const add=(tag,attrs,text)=>{const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);if(text)el.textContent=text;svg.append(el);};
  add('circle',{cx:100,cy:100,r:96,fill:'#111312',stroke:theme.rim,'stroke-width':2});
  for(let speed=0;speed<=max;speed+=10){
    const major=speed%20===0,a=point(speed,max,major?73:81),b=point(speed,max,90);
    add('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:theme.text,'stroke-width':major?2:1});
    if(major){const c=point(speed,max,59);add('text',{x:c[0],y:c[1]+3,fill:theme.text,'text-anchor':'middle','font-size':11,'font-family':'Arial'},String(speed));}
  }
  add('text',{x:100,y:134,fill:theme.text,'text-anchor':'middle','font-size':10},'km/h');
  add('text',{x:100,y:182,fill:theme.text,'text-anchor':'middle','font-size':8},profile.tach.label);
  container.prepend(svg);
}
