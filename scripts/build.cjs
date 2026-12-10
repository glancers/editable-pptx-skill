const {readFileSync,writeFileSync,mkdirSync} = require('node:fs');
const {createRequire} = require('node:module');
const {createHash} = require('node:crypto');
const {resolve,join,dirname} = require('node:path');
const {slideObjects,makePresentation,lightAccents,layouts,glassRadius,safeDeckName} = require('./layout.cjs');
const {makeMaterials} = require('./materials.cjs');
const {makeIcons} = require('./icons.cjs');
const {eotFont} = require('./font-pack.cjs');
const {packagePresentation} = require('./pptx-export.cjs');
const {browserLibrary} = require('./browser-library.cjs');
const {fontWidths} = require('./font-widths.cjs');
const {viFonts,prepareVI,prepareBlocks} = require('./vi.cjs');

const fontDirectory = join(__dirname,'../assets/fonts');
const aliases = {title:'ECTTitle',sub:'ECTSubtitle',body:'ECTBody'};
const defaultFonts = {
  title:{path:join(fontDirectory,'NotoSansSC-Regular.ttf'),license:join(fontDirectory,'Noto-OFL.txt')},
  sub:{path:join(fontDirectory,'SmileySans-Oblique.ttf'),license:join(fontDirectory,'Smiley-OFL.txt')},
  body:{path:join(fontDirectory,'NotoSansSC-Regular.ttf'),license:join(fontDirectory,'Noto-OFL.txt')},
};

function requireDependencies(runtime) {
  const requireRuntime = runtime ? createRequire(join(dirname(resolve(runtime)),'pptx-loader.cjs')) : require;
  for (const name of ['pptxgenjs','jszip','pngjs','sharp']) {
    try {
      requireRuntime.resolve(name);
    } catch {
      throw Error('缺少依赖 '+name+'。请传入已安装这些依赖的 node_modules 目录。');
    }
  }
  return requireRuntime;
}

function loadFonts(spec,base) {
  const embedded = new Map();
  const licenses = new Set();
  const roles = {};
  const allowed = {title:['regular','bold'],sub:['regular','italic'],body:['regular']};
  for (const [role,fallback] of Object.entries(defaultFonts)) {
    const custom = spec.fonts?.[role];
    if (custom && (typeof custom.path!=='string' || !custom.path)) throw Error('fonts.'+role+' 需要提供字体文件路径');
    const path = custom ? resolve(base,custom.path) : fallback.path;
    const style = custom?.style || 'regular';
    if (!allowed[role].includes(style)) throw Error('不支持 fonts.'+role+' 的字体样式 '+style);
    const font = eotFont(path);
    const key = JSON.stringify([font.typeface,style]);
    if (embedded.has(key) && embedded.get(key).data!==font.data) throw Error('存在同一字号样式的不同字体文件 '+font.typeface);
    embedded.set(key,{...font,style});
    if (!custom || custom.license) licenses.add(readFileSync(custom ? resolve(base,custom.license) : fallback.license,'utf8'));
    roles[role] = {alias:aliases[role],typeface:font.typeface,style};
  }
  return {embeddedFonts:[...embedded.values()],fontRoles:roles,fontLicenses:[...licenses].join('\n\n')};
}

const dataURL = data=>'data:image/png;base64,'+data.toString('base64');

function defaultBackground(PNG,visual) {
  if (visual.style==='flat' || visual.backgroundColor) {
    const image = new PNG({width:1,height:1});
    image.data.writeUInt32BE(parseInt((visual.backgroundColor || '#F7F8FA').slice(1)+'FF',16));
    return dataURL(PNG.sync.write(image));
  }
  const image = new PNG({width:1280,height:720});
  for (let y=0;y<image.height;y++) {
    for (let x=0;x<image.width;x++) {
      const offset = (y*image.width+x)*4;
      const glow = Math.max(0,1-Math.hypot((x-910)/1020,(y-385)/650))**2;
      const grid = x>=32 && y>=32 && x%32===0 && y%32===0 ? 9 : 0;
      image.data[offset] = 7+glow*12+grid;
      image.data[offset+1] = 16+glow*24+grid;
      image.data[offset+2] = 31+glow*45+grid;
      image.data[offset+3] = 255;
    }
  }
  return dataURL(PNG.sync.write(image));
}

function validateRows(page,index) {
  const exact = {compare:[2],loop:[4],swimlane:[2],tree:[3],orbit:[5,7],recap:[3],roadmap:[5],iceberg:[2],network:[4]};
  const maximum = {cards:6,list:6,case:6,steps:5,matrix:6,stack:5,worksheet:8};
  const count = page.body.split('\n').filter(Boolean).length;
  const allowed = exact[page.layout];
  if ((allowed && !allowed.includes(count)) || (maximum[page.layout] && (count<1 || count>maximum[page.layout]))) {
    throw Error('第 '+(index+1)+' 页的项目数量与 '+page.layout+' 版式不匹配');
  }
  if (page.layout==='roadmap' && (page.diagramCenter?.split('｜').length!==7 || page.body.split('\n').some(row=>row.split('｜').length!==8))) {
    throw Error('第 '+(index+1)+' 页的 roadmap 需要完整的阶段和页脚字段');
  }
}

async function build(specPath,outputDirectory,runtime,htmlOnly) {
  const requireRuntime = requireDependencies(runtime);
  const PptxGenJS = requireRuntime('pptxgenjs');
  const PptxZip = requireRuntime('jszip');
  const {PNG} = requireRuntime('pngjs');
  const sharp = requireRuntime('sharp');
  const base = dirname(resolve(specPath));
  const spec = JSON.parse(readFileSync(specPath,'utf8'));
  if (typeof spec.title!=='string' || !spec.title.trim()) throw Error('请填写课件标题 title');
  if (!Array.isArray(spec.slides) || !spec.slides.length) throw Error('slides 至少需要一页');
  const title = spec.title.trim();
  const visual = {style:'flat',...spec.visual};
  if (!['flat','glass'].includes(visual.style)) throw Error('visual.style 应为 flat 或 glass');
  const colors = [visual.backgroundColor,visual.border,...Object.values(visual.colors || {}),...Object.values(visual.accents || {})];
  if (colors.some(color=>color!==undefined && !/^#[0-9a-f]{6}$/i.test(color))) throw Error('视觉配色请使用 #RRGGBB');
  const author = typeof spec.author==='string' ? spec.author : '';
  // Validate the optional timezone before inserting it into the editor.
  if (spec.timeZone) new Intl.DateTimeFormat('zh-CN',{timeZone:spec.timeZone});
  const deckId = spec.id || createHash('sha256').update((spec.vi ? 'vi:' : '')+title).digest('hex').slice(0,24);
  const outputName = safeDeckName(title);
  const destination = resolve(outputDirectory);
  let selectedFonts = spec.vi ? viFonts(spec.vi,fontDirectory) : null;
  const hasSection = spec.slides.some(slide=>slide?.section);
  if (selectedFonts && !hasSection) selectedFonts.sub = selectedFonts.body;
  let fonts = loadFonts(selectedFonts ? {fonts:selectedFonts} : spec,base);
  const vi = spec.vi ? await prepareVI(spec.vi,sharp) : null;
  const flat = visual.style==='flat';
  const materials = {...(flat ? {} : makeMaterials(PNG)),...(!vi ? await makeIcons(sharp,flat ? {...lightAccents,...visual.accents} : undefined) : {})};
  if (spec.slides.some(slide=>slide.layout==='iceberg')) {
    const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="1110" height="490" viewBox="0 0 1110 490">
      <defs>
        <linearGradient id="tip" x2=".15" y2="1"><stop stop-color="#78dfff" stop-opacity=".83"/><stop offset="1" stop-color="#286bb7" stop-opacity=".92"/></linearGradient>
        <linearGradient id="ice" x2=".22" y2="1"><stop stop-color="#347dcc" stop-opacity=".88"/><stop offset=".54" stop-color="#19558e" stop-opacity=".94"/><stop offset="1" stop-color="#142c69" stop-opacity=".96"/></linearGradient>
        <linearGradient id="water" x2="0" y2="1"><stop stop-color="#16456d" stop-opacity=".48"/><stop offset="1" stop-color="#081627" stop-opacity=".14"/></linearGradient>
      </defs>
      <rect x="0" y="166" width="1110" height="313" fill="url(#water)"/>
      <path d="M555 17 390 166H720Z" fill="url(#tip)" stroke="#94dbff" stroke-width="2"/>
      <path d="M390 166H720L900 265 842 358 713 427 555 478 397 427 268 358 210 265Z" fill="url(#ice)" stroke="#6aabef" stroke-width="2"/>
      <path d="m555 17-165 149 128-30z" fill="#a5eaff" opacity=".32"/>
      <path d="M555 17 720 166 610 137Z" fill="#123880" opacity=".44"/>
      <path d="M390 166 210 265 268 358 426 233 497 166Z" fill="#66c5ff" opacity=".26"/>
      <path d="M720 166 900 265 842 358 675 234 613 166Z" fill="#7fcfff" opacity=".23"/>
      <path d="m426 233-158 125 129 69 158 51-100-105z" fill="#0c2e6d" opacity=".43"/>
      <path d="m675 234 167 124-129 69-158 51 105-102z" fill="#2d64b4" opacity=".43"/>
      <path d="M6 166H1104" stroke="#77e4ff" stroke-width="7" opacity=".16"/>
      <path d="M6 166H1104" stroke="#8ce9ff" stroke-width="2" stroke-dasharray="9 7"/>
    </svg>`;
    materials['behavior-iceberg'] = dataURL(await sharp(Buffer.from(artwork),{density:144}).png().toBuffer());
  }
  const background = async path=>dataURL(await sharp(resolve(base,path)).rotate().resize(1280,720,{fit:'cover'}).png().toBuffer());
  const originalBackground = vi?.background || (spec.background ? await background(spec.background) : defaultBackground(PNG,visual));
  if (vi) materials['vi-card'] = vi.card;
  const pages = await Promise.all(spec.slides.map(async (slide,index)=>{
    if (slide && vi) {
      if (typeof slide.title!=='string' || !slide.title.trim()) throw Error('第 '+(index+1)+' 页需要标题');
      const frames = [slide.composition?.title,...(slide.blocks || []).map(block=>block?.place)].filter(Boolean);
      for (const frame of frames) {
        const {column,span,y,height,size} = frame;
        if (!Number.isInteger(column) || !Number.isInteger(span) || column<0 || span<1 || column+span>12 ||
            !Number.isFinite(y) || !Number.isFinite(height) || y<72 || height<24 || y+height>648 ||
            (size!==undefined && (!Number.isInteger(size) || size<16 || size>120))) {
          throw Error('第 '+(index+1)+' 页构图区超出安全区或尺寸无效');
        }
      }
      if (slide.composition && slide.blocks?.some(block=>!block.place)) throw Error('自定义构图请给每个区块填写 place');
      const blocks = await prepareBlocks(slide,index,base,sharp,materials,vi.visual);
      return {layout:'blocks',role:slide.role,title:slide.title,blocks,body:'',visual:vi.visual,
        composition:slide.composition,tone:slide.tone,section:slide.section || '',notes:slide.notes || ''};
    }
    if (!slide || slide.layout==='blocks' || !Object.hasOwn(layouts,slide.layout) || typeof slide.title!=='string' || !slide.title.trim()) {
      throw Error('第 '+(index+1)+' 页需要标题与有效版式');
    }
    const {portrait,background:backgroundPath,...slideContent} = slide;
    const {body='',notes=''} = slide;
    if (typeof body!=='string' && (!Array.isArray(body) || !body.every(row=>typeof row==='string'))) throw Error('第 '+(index+1)+' 页的 body 应为文字或文字数组');
    if (typeof notes!=='string') throw Error('第 '+(index+1)+' 页的 notes 应为文字');
    const page = {...slideContent,visual,section:slide.section || '',body:Array.isArray(body) ? body.join('\n') : body,notes};
    validateRows(page,index);
    if (backgroundPath) page.background = await background(backgroundPath);
    if (portrait && page.layout==='cover') {
      const {data,info} = await sharp(resolve(base,portrait)).rotate().resize(1000,1600,{fit:'inside',withoutEnlargement:true}).png().toBuffer({resolveWithObject:true});
      page.portraitKey = 'portrait-'+index;
      page.portraitRatio = info.width/info.height;
      materials[page.portraitKey] = dataURL(data);
    }
    return page;
  }));
  const shared = ['block-layout.cjs','layout.cjs','pptx-export.cjs'].map(file=>readFileSync(join(__dirname,file),'utf8').replace(/^module\.exports.*$/m,'').replace(/^const \{blockObjects\} = require.*$/m,'')).join('\n');
  const safeScript = source=>source.replace(/<\/script/gi,'<\\/script');
  const template = readFileSync(join(__dirname,'editor.template.html'),'utf8');
  const library = browserLibrary(requireRuntime);
  const editor = readFileSync(join(__dirname,'editor.js'),'utf8');
  async function render({embeddedFonts,fontRoles,fontLicenses},fontSelection) {
    const metrics = {};
    if (fontSelection) {
      const widthCache = new Map();
      for (const [role,{path}] of Object.entries(fontSelection)) {
        if (!widthCache.has(path)) widthCache.set(path,fontWidths(path));
        metrics[role] = widthCache.get(path);
      }
    }
    if (vi) pages.forEach((page,index)=>{
      if (slideObjects(page,metrics).some(object=>object.type==='text' && object.size<16)) {
        throw Error('第 '+(index+1)+' 页文字过密，低于 16px。请精简或把区块拆到下一页');
      }
    });
    const embeddedDeck = Object.entries({
      initialTitle:title,deckAuthor:author,deckId,deckTimeZone:spec.timeZone || Intl.DateTimeFormat().resolvedOptions().timeZone,
      initialPages:pages,initialBackgrounds:pages.map(page=>page.background || null),originalBackground,
      materials,embeddedFonts,fontRoles,fontLicenses,viFontMetrics:metrics,buildTime:new Date().toISOString(),
    }).map(([key,value])=>'const '+key+' = '+JSON.stringify(value)+';').join('\n');
    const html = template
      .replace('/* BROWSER_LIBRARY */',()=>safeScript(library))
      .replace('/* DECK_DATA */',()=>safeScript(embeddedDeck))
      .replace('/* SHARED_LAYOUT */',()=>safeScript(shared))
      .replace('/* EDITOR_CODE */',()=>safeScript(editor));
    const files = [['html',html]];
    if (!htmlOnly) {
      const deck = makePresentation(PptxGenJS,pages,originalBackground,materials,{title,author,fontRoles,fontMetrics:metrics});
      files.push(['pptx',await packagePresentation(deck,PptxZip,embeddedFonts,fontLicenses,'nodebuffer',glassRadius)]);
    }
    return files;
  }

  const oversized = files=>files.some(([,data])=>Buffer.byteLength(data)>40_000_000);
  let files = await render(fonts,selectedFonts);
  if (vi && oversized(files)) {
    console.warn('产物超过 40 MB，改用 Noto Sans SC 和得意黑重新构建');
    const fallbackFonts = hasSection ? defaultFonts : {...defaultFonts,sub:defaultFonts.body};
    fonts = loadFonts({fonts:fallbackFonts},base);
    files = await render(fonts,fallbackFonts);
    if (oversized(files)) throw Error('产物仍超过 40 MB，请减少或压缩图片素材');
  }
  mkdirSync(destination,{recursive:true});
  for (const [extension,data] of files) {
    const path = join(destination,outputName+'.'+extension);
    writeFileSync(path,data);
    console.log(path);
  }
}

const args = process.argv.slice(2);
const htmlOnly = args.includes('--html-only');
const [specPath,outputDirectory,runtime] = args.filter(arg=>arg!=='--html-only');
if (!specPath || !outputDirectory) {
  console.error('用法: node build.cjs deck.json 输出目录 [node_modules目录] [--html-only]');
  process.exitCode = 1;
} else {
  build(specPath,outputDirectory,runtime,htmlOnly).catch(error=>{
    console.error(error.message);
    process.exitCode = 1;
  });
}
