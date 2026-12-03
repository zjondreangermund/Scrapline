// Android's native select scroll resets if options change while its dialog is
// open. Keep the entire picker untouched until selection or dismissal.
export class RacerPicker{
 constructor(element){this.element=element;this.held=false;this.signature='';this.latest=[];this.selected='';
  element.addEventListener('pointerdown',()=>{if(this.held)this.flush();this.held=true;});
  for(const event of ['focus','keydown'])element.addEventListener(event,()=>{this.held=true;});
  for(const event of ['blur','change'])element.addEventListener(event,()=>{this.selected=element.value;this.held=false;this.flush();});
 }
 update(rows,selected=''){this.latest=rows;this.selected=selected;if(!this.held)this.flush();}
 flush(){const picker=this.element,signature=JSON.stringify(this.latest);if(signature!==this.signature){this.signature=signature;const wanted=new Set(['',...this.latest.map(p=>p.id)]);for(const option of [...picker.options])if(!wanted.has(option.value))option.remove();const option=(id,label)=>{let o=[...picker.options].find(o=>o.value===id);if(!o){o=picker.ownerDocument.createElement('option');o.value=id;picker.append(o);}if(o.textContent!==label)o.textContent=label;};option('','All racers · overview');for(const p of this.latest)option(p.id,p.label);}
  const value=this.latest.some(p=>p.id===this.selected)?this.selected:'';if(picker.value!==value)picker.value=value;
 }
}
