function blockObjects(page,wrapPanelText,widthUnits,fontMetrics={}) {
  const {foreground,secondary,cardText,cardMuted,accents} = page.visual.vi;
  const objects = [];
  const gutter = 24;
  const cell = (1136-11*gutter)/12;
  const grid = (start,span)=>({x:72+start*(cell+gutter),w:span*(cell+gutter)-gutter});
  const faceSize = {cover:72,section:62,content:48,data:48,quote:58,closing:64};
  const titleSize = faceSize[page.role] || 48;
  const text = (value,x,y,w,h,maximum,face,color,edit)=>{
    if (!value) return;
    const original = String(value);
    const measure = value=>[...value].reduce((sum,char)=>sum+
      (fontMetrics[face]?.[char.codePointAt(0)] ?? widthUnits(char)),0)*(face==='title' ? 1.06 : 1.02);
    let size = maximum;
    let display;
    do {
      display = original.split(/[\n\u2028]/u).map(paragraph=>{
        const wrapped = wrapPanelText(paragraph,w-6,size,measure);
        return wrapped.split('\n').flatMap(line=>{
          if (measure(line)*size<=w-6) return [line];
          const chunks = [''];
          for (const char of line) {
            if (measure(chunks.at(-1)+char)*size>w-6) chunks.push('');
            chunks[chunks.length-1] += char;
          }
          return chunks;
        }).join('\n');
      }).join('\n');
      if (display.split('\n').length*size*1.24<=h || size===1) break;
      size--;
    } while (size>=1);
    objects.push({type:'text',x,y,w,h,size,face,color,original,value:display,
      align:'left',autoWrap:true,edit,selectable:Boolean(edit)});
    return size;
  };
  const shape = (type,x,y,w,h,fill,elementId,rotate=0)=>{
    objects.push({type,x,y,w,h,fill,opacity:1,rotate,elementId,selectable:false});
  };
  const material = (asset,x,y,w,h,id,fit=false)=>{
    if (!asset) return;
    if (fit) {
      const width = Math.min(w,h*asset.ratio);
      const height = width/asset.ratio;
      x += (w-width)/2; y += (h-height)/2; w = width; h = height;
    }
    objects.push({type:'material',key:asset.key,x,y,w,h,elementId:id,selectable:true});
  };
  const composition = page.composition;
  const titleFrame = composition?.title ? grid(composition.title.column,composition.title.span) : grid(0,12);
  const titleY = composition?.title?.y ?? 104;
  const titleHeight = composition?.title?.height ?? (['cover','closing','quote'].includes(page.role) ? 154 : 104);
  text(page.section,72,72,1020,26,19,'sub',secondary,{field:'section'});
  const actualTitleSize = text(page.title,titleFrame.x,titleY,titleFrame.w,titleHeight,composition?.title?.size ?? titleSize,'title',foreground,{field:'title'});
  if (!composition) shape('rect',72,104+titleHeight,56,4,accents[page.tone] || accents.blue,'block-accent');
  if (page.pageNumber) text(page.pageNumber,1150,73,58,23,17,'body',secondary);
  const blocks = page.blocks || [];
  const entries = blocks.map(block=>{
    const items = block.items.length ? block.items : [{title:block.title,text:block.text}];
    const standard = {cards:3,compare:2,numbers:4,steps:4,timeline:4,matrix:3,relation:3};
    const desired = block.columns ?? standard[block.type] ?? 1;
    const columns = Math.min(items.length,Math.max(1,Math.min(4,Math.round(desired))));
    const rows = Math.ceil(items.length/columns);
    return {block,items,columns,rows,weight:block.type==='image' ? 2 : rows};
  });
  let y = titleY+titleHeight+28;
  const available = 648-y-24*Math.max(0,blocks.length-1);
  const unit = available/entries.reduce((sum,item)=>sum+item.weight,0);
  entries.forEach(({block,items,columns,rows,weight},blockIndex)=>{
    const area = block.place ? grid(block.place.column,block.place.span) : grid(0,12);
    const topY = block.place?.y ?? y;
    const h = block.place?.height ?? unit*weight;
    const panel = block.panel ?? ['cards','compare','numbers','matrix','relation'].includes(block.type);
    const sequential = ['steps','timeline'].includes(block.type);
    const rowGap = columns===1 && block.type==='list' ? 8 : 24;
    const rowHeight = (h-(rows-1)*rowGap)/rows;
    const columnWidth = (area.w-(columns-1)*gutter)/columns;
    const slots = items.map((_,i)=>({
      x:area.x+(i%columns)*(columnWidth+gutter),w:columnWidth,
      y:topY+Math.floor(i/columns)*(rowHeight+rowGap),
      h:rowHeight,
    }));
    const accent = accents[block.tone] || accents.blue;
    const edit = (item,part)=>({field:'blocks',block:blockIndex,item,part});
    if (block.type==='image') {
      const caption = block.text ? 32 : 0;
      material(block.imageAsset,area.x,topY,area.w,h-caption,'block-image:'+blockIndex,true);
      text(block.text,area.x,topY+h-caption,area.w,caption,20,'body',secondary,edit(undefined,'text'));
    }
    if (block.type==='relation') {
      for (const [from,to] of block.edges || []) {
        const a = slots[from], b = slots[to];
        if (!a || !b || a===b) continue;
        const dx = b.x+b.w/2-a.x-a.w/2, dy = b.y+b.h/2-a.y-a.h/2;
        const length = Math.hypot(dx,dy);
        shape('rect',a.x+a.w/2+dx/2-length/2,a.y+a.h/2+dy/2,length,3,accent,
          'edge:'+blockIndex+':'+from+':'+to,Math.atan2(dy,dx)*180/Math.PI);
      }
    }
    if (block.type!=='image') items.forEach((item,i)=>{
      const {x,w,y:top,h:height} = slots[i];
      const padding = panel ? Math.min(24,height*.17) : 0;
      const innerWidth = w-padding*2;
      if (panel) material({key:'vi-card'},x,top,w,height,'block-card:'+blockIndex+':'+i);
      const start = top+padding;
      const withIcon = Boolean(item.iconAsset) && height>70;
      if (withIcon) material(item.iconAsset,x+padding,start,28,28,'block-icon:'+blockIndex+':'+i,true);
      const textX = x+padding+(withIcon ? 36 : 0);
      const textW = innerWidth-(withIcon ? 36 : 0);
      const indexed = block.items.length ? i : undefined;
      const heading = item.value || item.title;
      const headingField = item.value ? 'value' : 'title';
      const contentHeight = Math.max(8,height-padding*2);
      const focus = block.focus === true && i===0;
      const headingHeight = heading ? Math.min(contentHeight,item.text ? (focus ? 166 : 74) : contentHeight) : 0;
      const headlineLimit = block.type==='numbers' ? 44 : block.type==='lead' ? 42 : 31;
      const maxTitle = focus ? 102 : block.type==='numbers' ? headlineLimit : Math.max(1,Math.min(headlineLimit,Math.floor(actualTitleSize/1.3)));
      const fittedHeading = text(heading,textX,start,textW,headingHeight,maxTitle,'title',panel ? cardText : foreground,edit(indexed,headingField));
      const bodyLimit = block.type==='lead' ? 32 : 23;
      const bodySize = Math.max(1,Math.min(bodyLimit,Math.floor((fittedHeading ?? actualTitleSize)/1.3)));
      const usedHeading = fittedHeading ? objects.at(-1).value.split('\n').length*fittedHeading*1.24 : 0;
      const gap = heading && item.text ? 8 : 0;
      text(item.text,textX,start+usedHeading+gap,textW,Math.max(4,contentHeight-usedHeading-gap-(focus && Number.isFinite(item.progress) ? 18 : 0)),bodySize,'body',
        panel ? cardMuted : secondary,edit(indexed,'text'));
      if (focus && Number.isFinite(item.progress) && item.progress>=0 && item.progress<=1) {
        const barY = top+height-padding-12;
        shape('rect',textX,barY,textW,4,secondary,'track:'+blockIndex);
        if (item.progress>0) shape('rect',textX,barY,textW*item.progress,4,accent,'progress:'+blockIndex);
      }
      if (sequential) {
        shape('rect',x,top+height-4,w,3,accent,'sequence:'+blockIndex+':'+i);
        if (block.type==='timeline') shape('ellipse',x+8,top+height-10,14,14,accent,'milestone:'+blockIndex+':'+i);
        else if ((i+1)%columns && i+1<items.length) shape('chevron',x+w+5,top+height/2-8,14,16,accent,'arrow:'+blockIndex+':'+i);
      }
    });
    y += h+24;
  });
  return objects;
}

module.exports = {blockObjects};
