'use strict';
// The field is the full width of the original drawing in feet, including margins.
// Reuse the same calibration for the layout, archive and zoom viewer.
const drawingBars = (() => {
  const items = new Map(allImages.map(im=>[im.id,im]));
  const slots = new Map();
  const template = im => im?.drawingScale ? '<span class="scale-block" data-scale="'+im.id+'"></span>' : '';
  function render(el, im, width, room) {
    if(!im.drawingScale || !width || !room) return;
    const [field,nominal] = im.drawingScale;
    const dual = im.id==='aau-wall';
    const limit = Math.min(180, room - (dual ? 27 : 6));
    if(limit<=0) return;
    const px = width/field;
    // Prefer the printed span. On thumbnails or at high zoom choose a readable interval.
    let span = nominal;
    const minimum = Math.min(86,limit/2);
    while(px*span<minimum) span*=2;
    while(px*span>limit) span/=2;
    if(span<1 && nominal>=8) {
      const max=limit/px, order=10**Math.floor(Math.log10(max));
      span=[8,5,4,2,1].find(n=>n*order<=max+1e-8)*order;
    }
    const length = span*px;
    const key = im.id+'-'+span+'-'+(length<102);
    el.style.setProperty('--length',length+'px');
    if(el.dataset.interval===key) return;
    el.dataset.interval=key;
    function line(mark,feet) {
      const labels=[0,feet/4,feet/2,feet].map(n=>String(+n.toPrecision(6)));
      const simple = length<(labels[3].length>=3?102:84) || labels[1].length>3 || labels[2].length>3;
      const desc=(mark ? mark+', ' : '')+labels[3]+' feet';
      return '<span class="scale-row" role="img" aria-label="Graphic scale, '+desc+'">'+
        (mark?'<strong>'+mark+'</strong>':'')+
        '<span class="scale'+(simple?' concise':'')+'" aria-hidden="true">'+
        labels.map((v,i)=>'<span>'+v+(i===3?' FT':'')+'</span>').join('')+'</span></span>';
    }
    // Panel sheet A (facade section) and B (key elevation) were drawn at 3:1 relative scale.
    el.innerHTML=dual ? line('A',span)+line('B',span*3) : line('',span);
  }
  function update(entry) {
    const {el,im,img}=entry;
    const b=img.getBoundingClientRect();
    if(!b.width||!b.height) return;
    const fit=getComputedStyle(img).objectFit;
    const byHeight=b.height*(img.naturalWidth ? img.naturalWidth/img.naturalHeight : im.ratio);
    const width=fit==='contain' ? Math.min(b.width,byHeight) :
                fit==='cover' ? Math.max(b.width,byHeight) : b.width;
    render(el,im,width,el.clientWidth);
  }
  const observer=new ResizeObserver(changes=>{
    const refresh=new Set();
    for(const c of changes) for(const record of slots.get(c.target)||[]) refresh.add(record);
    refresh.forEach(update);
  });
  // A responsive source may finish loading without a change to the CSS box.
  document.addEventListener('load',e=>slots.get(e.target)?.forEach(update),true);
  function bind(root) {
    observer.disconnect();
    slots.clear();
    for(const el of root.querySelectorAll('[data-scale]')) {
      const im=items.get(el.dataset.scale);
      const group=el.closest('.spread,.listing,.diagram,figure');
      const img=group.querySelector('img.'+im.id);
      const record={el,im,img};
      for(const target of [img,el]){
        if(!slots.has(target))slots.set(target,[]);
        slots.get(target).push(record);
        observer.observe(target);
      }
      update(record);
    }
  }
  return {template,bind,render};
})();
