// The Table: twelve seats round a table, from the website's illustration. One seat can be marked.
function ring(size, opts={}){const c=opts.color||'#D9B562', sw=opts.sw||2, mark=opts.mark, fill=opts.fill||'none';
 const R=size/2-opts.pad-0, seatR=opts.seat||size*0.035, tableR=opts.table||size*0.30; let s=`<svg width="${size}" height="${size}" viewBox="${-size/2} ${-size/2} ${size} ${size}" style="display:block">`;
 if(opts.tableOn!==false) s+=`<circle r="${tableR}" fill="${fill}" stroke="${c}" stroke-width="${sw}"/>`;
 for(let i=0;i<12;i++){const a=(-90+i*30)*Math.PI/180; const x=R*Math.cos(a), y=R*Math.sin(a); const m=(mark===i);
  s+=`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${seatR}" fill="${m?(opts.markColor||c):'none'}" stroke="${m?(opts.markColor||c):c}" stroke-width="${sw}"/>`;}
 return s+'</svg>';}
// The Seal: the monogram inside the twelve seats and a ring of words.
function seal(size, color, mono, text){text=text||'HOUSE OF LIVING BREAD  •  VANCOUVER  •  JOHN 6:51  •  ';
 const r=size/2, tr=r*0.80, id='p'+Math.random().toString(36).slice(2,7);
 let s=`<div style="position:relative;width:${size}px;height:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="position:absolute;inset:0">
 <circle cx="${r}" cy="${r}" r="${r-2}" fill="none" stroke="${color}" stroke-width="${size*0.009}"/>
 <circle cx="${r}" cy="${r}" r="${r*0.665}" fill="none" stroke="${color}" stroke-width="${size*0.007}"/>
 <path id="${id}" d="M ${r} ${r} m -${tr},0 a ${tr},${tr} 0 1,1 ${tr*2},0 a ${tr},${tr} 0 1,1 -${tr*2},0" fill="none"/>
 <text fill="${color}" font-family="Montserrat" font-weight="700" font-size="${size*0.058}" dominant-baseline="middle"><textPath href="#${id}" startOffset="0" textLength="${(2*Math.PI*tr-size*0.02).toFixed(1)}" lengthAdjust="spacing">${text}</textPath></text>`;
 for(let i=0;i<12;i++){const a=(-90+i*30)*Math.PI/180; s+=`<circle cx="${(r+r*0.585*Math.cos(a)).toFixed(1)}" cy="${(r+r*0.585*Math.sin(a)).toFixed(1)}" r="${size*0.011}" fill="${color}"/>`}
 s+=`</svg><img src="${mono}" style="position:absolute;left:50%;top:50%;width:${size*0.46}px;transform:translate(-50%,-50%)"></div>`; return s;}
document.querySelectorAll('[data-ring]').forEach(el=>{el.innerHTML=ring(+el.dataset.ring, JSON.parse(el.dataset.opts||'{}'))});
document.querySelectorAll('[data-seal]').forEach(el=>{el.innerHTML=seal(+el.dataset.seal, el.dataset.color, el.dataset.mono, el.dataset.text)});
