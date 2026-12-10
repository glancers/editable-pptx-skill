const {resolve} = require('node:path');

const builtInFaces = {
  noto: ['NotoSansSC-Regular.ttf','Noto-OFL.txt'],
  smiley: ['SmileySans-Oblique.ttf','Smiley-OFL.txt'],
};
const viTones = ['blue','cyan','mint','indigo'];
const viRoles = ['cover','section','content','data','quote','closing'];
const blockTypes = ['lead','cards','list','numbers','steps','timeline','compare','matrix','relation','image'];
const pngURL = buffer=>'data:image/png;base64,'+buffer.toString('base64');
const hex = value=>{
  if (typeof value!=='string' || !/^#[a-f0-9]{6}$/i.test(value)) throw Error('VI 配色需要 #RRGGBB');
  return value;
};
const rgb = color=>[1,3,5].map(offset=>parseInt(color.slice(offset,offset+2),16));
const linear = Array.from({length:256},(_,i)=>i/255<=.04045 ? i/255/12.92 : ((i/255+.055)/1.055)**2.4);
const luminance = (r,g,b)=>.2126*linear[r]+.7152*linear[g]+.0722*linear[b];
const ratio = (a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
const numeric = (value,fallback,min,max)=>Number.isFinite(value) ? Math.min(max,Math.max(min,value)) : fallback;

function viFonts(vi,fontDirectory) {
  return Object.fromEntries(Object.entries({title:'noto',sub:'smiley',body:'noto'}).map(([role,fallback])=>{
    const name = vi.fonts?.[role] ?? fallback;
    if (!Object.hasOwn(builtInFaces,name)) throw Error('VI 字体不在内置库：'+name);
    const [path,license] = builtInFaces[name];
    return [role,{path:resolve(fontDirectory,path),license:resolve(fontDirectory,license)}];
  }));
}

async function paintSurface(sharp,paint,width,height,style={}) {
  const base = hex(paint.color ?? '#F8FAFC');
  const stops = (paint.stops ?? [base,base]).map((stop,index,list)=>{
    const color = hex(typeof stop==='string' ? stop : stop?.color);
    const offset = numeric(stop?.position,index/Math.max(1,list.length-1),0,1);
    return {color,offset};
  }).sort((a,b)=>a.offset-b.offset);
  const kind = paint.type ?? 'solid';
  let gradient = '';
  const angle = numeric(paint.angle,135,-360,360)*Math.PI/180;
  const x = Math.cos(angle)*50, y = Math.sin(angle)*50;
  const centerX = numeric(paint.x,.7,0,1)*100, centerY = numeric(paint.y,.35,0,1)*100;
  const radius = numeric(paint.radius,.7,.05,2)*100;
  const colors = stops.map(({color,offset},index)=>`<stop offset="${offset}" stop-color="${color}" stop-opacity="${kind==='halo' && index===stops.length-1 ? 0 : 1}"/>`).join('');
  if (kind==='linear') gradient = `<linearGradient id="g" x1="${50-x}%" y1="${50-y}%" x2="${50+x}%" y2="${50+y}%">${colors}</linearGradient>`;
  if (kind==='radial' || kind==='halo') gradient = `<radialGradient id="g" cx="${centerX}%" cy="${centerY}%" r="${radius}%">${colors}</radialGradient>`;
  const grid = numeric(paint.grid,kind==='grid' ? 32 : 0,0,128);
  const noise = numeric(paint.noise,kind==='noise' ? .09 : 0,0,.35);
  const gridColor = hex(paint.gridColor ?? '#808080');
  const radiusPx = numeric(style.radius,0,0,64);
  const shadow = style.shadow;
  const shadowColor = hex(shadow?.color ?? '#000000');
  const inset = shadow ? 12 : 0;
  const rect = `x="${inset}" y="${inset}" width="${width-2*inset}" height="${height-2*inset}" rx="${radiusPx}"`;
  const source = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <defs>${gradient}
  ${grid ? `<pattern id="grid" width="${grid}" height="${grid}" patternUnits="userSpaceOnUse"><path d="M ${grid} 0 H 0 V ${grid}" fill="none" stroke="${gridColor}" opacity=".19"/></pattern>` : ''}
  <clipPath id="clip"><rect ${rect}/></clipPath>
  <filter id="shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${numeric(shadow?.blur,5,0,16)}"/></filter>
  </defs>
  ${shadow ? `<rect ${rect} transform="translate(0 ${numeric(shadow.y,4,0,12)})" fill="${shadowColor}" opacity="${numeric(shadow.opacity,.22,0,1)}" filter="url(#shadow)"/>` : ''}
  <g clip-path="url(#clip)"><rect ${rect} fill="${base}"/>
  ${gradient ? `<rect ${rect} fill="url(#g)"/>` : ''}
  ${grid ? `<rect ${rect} fill="url(#grid)"/>` : ''}</g></svg>`;
  const pixels = await sharp(Buffer.from(source)).ensureAlpha().raw().toBuffer();
  let low = 1, high = 0;
  for (let i=0;i<pixels.length;i+=4) {
    if (pixels[i+3]!==255) continue;
    const grain = (((Math.imul(i,1597334677) ^ (i>>>9))>>>0)%256-128)*noise;
    for (let channel=0;channel<3;channel++) pixels[i+channel] = Math.round(Math.min(255,Math.max(0,pixels[i+channel]+grain)));
    const value = luminance(pixels[i],pixels[i+1],pixels[i+2]);
    low = Math.min(low,value);
    high = Math.max(high,value);
  }
  const encode = ()=>sharp(pixels,{raw:{width,height,channels:4}}).png().toBuffer();
  return {pixels,low,high,encode};
}

function accessibleColors(surface,colors) {
  const stable = color=>{
    const value = luminance(...rgb(color));
    return (value<surface.low && ratio(value,surface.low)>=4.5) || (value>surface.high && ratio(value,surface.high)>=4.5);
  };
  if (!stable('#FFFFFF') && !stable('#000000')) {
    // Keep the requested gradient visible under a dark scrim.
    surface.low = 1;
    surface.high = 0;
    for (let i=0;i<surface.pixels.length;i+=4) {
      if (surface.pixels[i+3]!==255) continue;
      for (let channel=0;channel<3;channel++) surface.pixels[i+channel] = Math.round(surface.pixels[i+channel]*.44);
      const value = luminance(surface.pixels[i],surface.pixels[i+1],surface.pixels[i+2]);
      surface.low = Math.min(surface.low,value);
      surface.high = Math.max(surface.high,value);
    }
  }
  return colors.map(color=>stable(color) ? color : stable('#FFFFFF') ? '#FFFFFF' : '#000000');
}

async function prepareVI(vi,sharp) {
  const text = hex(vi.colors?.text ?? '#172554');
  const muted = hex(vi.colors?.muted ?? '#475569');
  const panel = hex(vi.colors?.panel ?? '#FFFFFF');
  const accents = Object.fromEntries(viTones.map((tone,index)=>[tone,hex(vi.accents?.[tone] ?? ['#4338CA','#036981','#147452','#7C3AED'][index])]));
  const iconColor = hex(vi.iconColor ?? accents.blue);
  const background = await paintSurface(sharp,{color:'#F8FAFC',...vi.background},1280,720);
  const card = await paintSurface(sharp,{color:panel,...vi.card?.material},480,240,vi.card || {});
  const [foreground,secondary] = accessibleColors(background,[text,muted]);
  const [cardText,cardMuted] = accessibleColors(card,[text,muted]);
  return {
    background:pngURL(await background.encode()),card:pngURL(await card.encode()),
    visual:{style:'flat',vi:{foreground,secondary,cardText,cardMuted,accents,iconColor}},
  };
}

async function prepareBlocks(slide,index,base,sharp,materials,visual) {
  if (!viRoles.includes(slide.role) || !Array.isArray(slide.blocks)) throw Error('第 '+(index+1)+' 页需要 role 和 blocks');
  const asset = async (path,key,icon)=>{
    if (typeof path!=='string' || /^(?:[a-z]+:|\/\/)/i.test(path)) throw Error('区块素材需要本地文件');
    let image = sharp(resolve(base,path)).rotate().resize(icon ? 128 : 1152,icon ? 128 : 576,{fit:'inside',withoutEnlargement:!icon});
    if (icon) {
      const {data,info} = await image.ensureAlpha().raw().toBuffer({resolveWithObject:true});
      const [r,g,b] = rgb(visual.vi.iconColor);
      for (let i=0;i<data.length;i+=4) {
        data[i] = r; data[i+1] = g; data[i+2] = b;
      }
      image = sharp(data,{raw:{width:info.width,height:info.height,channels:4}});
    }
    const {data,info} = await image.png().toBuffer({resolveWithObject:true});
    materials[key] = pngURL(data);
    return {key,ratio:info.width/info.height};
  };
  return Promise.all(slide.blocks.map(async (block,order)=>{
    if (!blockTypes.includes(block?.type)) throw Error('未知区块：'+block?.type);
    if (block.columns!==undefined && !Number.isFinite(block.columns)) throw Error('columns 需要数字');
    if (block.edges!==undefined && (!Array.isArray(block.edges) || block.edges.some(edge=>!Array.isArray(edge) || edge.length!==2 || !edge.every(Number.isInteger)))) {
      throw Error('关系图 edges 需要两个节点索引组成的数组');
    }
    const key = 'block-'+index+'-'+order;
    const items = await Promise.all((block.items ?? []).map(async (item,i)=>{
      const entry = typeof item==='string' ? {text:item} : {...item};
      if (entry.icon) entry.iconAsset = await asset(entry.icon,key+'-icon-'+i,true);
      return entry;
    }));
    return {...block,items,imageAsset:block.type==='image' && block.src ? await asset(block.src,key+'-image',false) : undefined};
  }));
}

module.exports = {viFonts,prepareVI,prepareBlocks};
