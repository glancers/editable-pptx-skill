const byId = id => document.getElementById(id);
const storageKey = 'editable-pptx-v1:'+deckId;
const historyKey = storageKey+'-history';
const detailsKey = storageKey+'-details';
const historyLimit = 40;
const deckBaseCount = initialPages.length;
let deckTitle = initialTitle;
let modifiedAt = buildTime;
const dateFormat = new Intl.DateTimeFormat('sv-SE',{
  timeZone:deckTimeZone,year:'numeric',month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23',
});
let undoStack = [];
let redoStack = [];
let pages = structuredClone(initialPages);
pages.forEach((page,index)=>{ page.baseIndex = index; });
let pageSeq = 0;
let listDirty = false;
let dragIndex = null;
let notesEdit = null;
let current = 0;
let presenting = 0;
let message = '';
let selection = null;
let selectionGrouped = true;
let additionalSelections = [];
let elementClipboard = [];
let pasteCount = 0;
let gesture = null;
let previewFrame = 0;
let swallowCanvasClick = false;
const camera = {x:0,y:0,zoom:1,fitted:true};
const minZoom = .08;
const maxZoom = 4;
const zoomRange = Math.log(maxZoom/minZoom);
let spaceHeld = false;
let panGesture = null;
let pinchStartZoom = 1;
const imageUrls = new Map();
const backgroundDefaults = new Map();
function restoreSavedPage(page,index) {
  const source = Number.isInteger(page.baseIndex) ? initialPages[page.baseIndex] : initialPages[index];
  const visual = Number.isInteger(page.baseIndex) && source ? source.visual : page.visual || source?.visual || {style:'flat'};
  return hydratePage({...page,visual});
}

function newPageId() {
  return 'p'+Date.now().toString(36)+(++pageSeq).toString(36);
}

function hydratePage(page) {
  page.pageId ||= newPageId();
  if (page.portrait) {
    page.portraitKey = 'portrait-'+page.pageId;
    materials[page.portraitKey] = page.portrait;
  } else if (page.portraitKey && !materials[page.portraitKey]) {
    delete page.portraitKey;
    delete page.portraitRatio;
  }
  return page;
}

function validPage(page) {
  return Boolean(page) && typeof page.title==='string' && typeof page.body==='string' && Object.hasOwn(layouts,page.layout);
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  const legacy = Array.isArray(saved) && saved.length===deckBaseCount && saved.every(validPage);
  const currentArchive = !Array.isArray(saved) && saved?.v===2 && saved.baseCount===deckBaseCount
    && Array.isArray(saved.pages) && saved.pages.length && saved.pages.every(validPage);
  if (legacy) pages = saved.map((page,index)=>restoreSavedPage(page,index));
  else if (currentArchive) pages = saved.pages.map((page,index)=>restoreSavedPage(page,index));
} catch {}
try {
  const details = JSON.parse(localStorage.getItem(detailsKey));
  if (typeof details?.title==='string' && details.title.trim()) deckTitle = details.title;
  if (typeof details?.modifiedAt==='string' && Number.isFinite(Date.parse(details.modifiedAt))) modifiedAt = details.modifiedAt;
} catch {}
try {
  const history = JSON.parse(localStorage.getItem(historyKey));
  const compatible = history?.v===2 ? history.baseCount===deckBaseCount : history?.pageCount===pages.length;
  if (compatible) {
    const valid = entry=>entry?.kind==='deck'
      ? Array.isArray(entry.before?.pages) && entry.before.pages.length && entry.before.pages.every(validPage)
        && Array.isArray(entry.after?.pages) && entry.after.pages.length && entry.after.pages.every(validPage)
      : entry?.kind==='title'
        ? typeof entry.before==='string' && typeof entry.after==='string'
        : Number.isInteger(entry?.index) && pages[entry.index] && entry.before?.layout===entry.after?.layout;
    const loadStack = entries=>(entries || []).filter(valid).slice(-historyLimit);
    undoStack = loadStack(history.undo);
    redoStack = loadStack(history.redo);
  }
} catch {}
pages.forEach(page=>hydratePage(page));
initialPages.forEach((page,index)=>{
  const fallback = initialBackgrounds?.[index];
  if (fallback) backgroundDefaults.set(page.pageId,fallback);
});

function renderDeckDetails() {
  byId('deck-title').textContent = deckTitle;
  byId('deck-title').title = deckTitle;
  document.title = deckTitle;
  const time = byId('deck-modified');
  time.dateTime = modifiedAt;
  time.textContent = dateFormat.format(new Date(modifiedAt));
}

function save() {
  modifiedAt = new Date().toISOString();
  renderDeckDetails();
  try {
    localStorage.setItem(storageKey,JSON.stringify({v:2,baseCount:deckBaseCount,pages}));
    localStorage.setItem(detailsKey,JSON.stringify({title:deckTitle,modifiedAt}));
    message = '已保存到此浏览器';
  } catch {
    message = '浏览器存储不可用或已满，可先导出 PPTX，或恢复部分页面背景后再保存';
  }
  try {
    const persist = entries=>entries.filter(entry=>entry.kind!=='deck');
    localStorage.setItem(historyKey,JSON.stringify({v:2,baseCount:deckBaseCount,undo:persist(undoStack),redo:persist(redoStack)}));
  } catch {}
  updateHistoryButtons();
  updateStatus();
  updateThumbnail(current);
}

function updateHistoryButtons() {
  byId('undo').disabled = !undoStack.length && !pages[current]?.hiddenElements?.length;
  byId('redo').disabled = !redoStack.length;
}

function recordChange(page,before) {
  const index = pages.indexOf(page);
  if (index<0 || JSON.stringify(before)===JSON.stringify(page)) return;
  recordHistory({index,before,after:structuredClone(page)});
}

function recordHistory(entry) {
  undoStack.push(entry);
  if (undoStack.length>historyLimit) undoStack.shift();
  redoStack = [];
  save();
}

const deckSnapshot = ()=>({pages:structuredClone(pages),title:deckTitle});

function recordDeckChange(before) {
  if (undoStack.filter(entry=>entry.kind==='deck').length>=4) undoStack = [];
  undoStack.push({kind:'deck',before,after:deckSnapshot()});
  if (undoStack.length>historyLimit) undoStack.shift();
  redoStack = [];
  save();
}

function restoreChange(forward) {
  if (gesture) return;
  byId('canvas').querySelector('.inline-edit')?.blur();
  const from = forward ? redoStack : undoStack;
  const to = forward ? undoStack : redoStack;
  let entry = from.pop();
  if (!entry && !forward && pages[current].hiddenElements?.length) {
    const after = structuredClone(pages[current]);
    const before = structuredClone(after);
    before.hiddenElements.pop();
    entry = {index:current,before,after};
  }
  if (!entry) return;
  const value = forward ? entry.after : entry.before;
  to.push(entry);
  if (entry.kind==='deck') {
    pages = value.pages.map((page,index)=>restoreSavedPage(structuredClone(page),index));
    deckTitle = value.title;
    listDirty = true;
    current = Math.min(current,pages.length-1);
    renderDeckDetails();
    select(current,true);
    save();
    message = forward ? '已重做' : '已撤销';
    updateStatus();
    return;
  }
  if (entry.kind==='title') {
    deckTitle = value;
  } else {
    pages[entry.index] = restoreSavedPage(structuredClone(value),entry.index);
    select(entry.index,true);
  }
  save();
  message = forward ? '已重做' : '已撤销';
  updateStatus();
}

function insertPage(page,index) {
  commitNotes();
  const before = deckSnapshot();
  const position = Math.min(Math.max(index,0),pages.length);
  pages.splice(position,0,hydratePage(page));
  listDirty = true;
  current = position;
  select(current,true);
  recordDeckChange(before);
  return position;
}

function duplicatePage() {
  const source = pages[current];
  const copy = structuredClone(source);
  delete copy.pageId;
  delete copy.baseIndex;
  delete copy.portraitKey;
  const position = insertPage(copy,current+1);
  if (backgroundDefaults.has(source.pageId)) backgroundDefaults.set(pages[position].pageId,backgroundDefaults.get(source.pageId));
  message = '已复制为第 '+(position+1)+' 页';
  updateStatus();
}

function removePage() {
  if (pages.length<=1) {
    message = '至少保留一页';
    updateStatus();
    return;
  }
  commitNotes();
  const before = deckSnapshot();
  const removed = current;
  pages.splice(removed,1);
  listDirty = true;
  current = Math.min(removed,pages.length-1);
  select(current,true);
  recordDeckChange(before);
  message = '已删除第 '+(removed+1)+' 页，可按 Ctrl／⌘ + Z 撤销';
  updateStatus();
}

function movePage(from,to) {
  if (to<0 || to>=pages.length || to===from) return;
  commitNotes();
  const before = deckSnapshot();
  const [page] = pages.splice(from,1);
  pages.splice(to,0,page);
  listDirty = true;
  current = to;
  select(current,true);
  recordDeckChange(before);
  message = '已移动到第 '+(to+1)+' 页';
  updateStatus();
}

function addSampleSlide(layout) {
  const sample = layoutSamples[layout] || {};
  const page = {
    layout,
    title: sample.title || '新页面',
    body: Array.isArray(sample.body) ? sample.body.join('\n') : sample.body || '',
    diagramCenter: sample.diagramCenter,
    section: sample.section || '',
    notes: '',
    visual: pages[current]?.visual || initialPages[0]?.visual || {style:'flat'},
  };
  if (layout==='blocks') Object.assign(page,{role:'content',blocks:[{type:'lead',text:'双击添加正文',items:[]}]});
  if (sample.coverDay) page.coverDay = sample.coverDay;
  const position = insertPage(page,current+1);
  message = '已新建第 '+(position+1)+' 页，双击文字修改内容';
  updateStatus();
}

function commitNotes() {
  if (!notesEdit) return;
  const {page,before} = notesEdit;
  notesEdit = null;
  recordChange(page,before);
}

function renderNotes() {
  if (notesEdit && notesEdit.page!==pages[current]) commitNotes();
  byId('notes-input').value = pages[current].notes || '';
  byId('notes-position').textContent = (current+1)+' / '+pages.length;
}

const fieldLabels = {title:'标题',section:'章节',body:'内容',diagramCenter:'中心文字',coverCourse:'课程名',coverEnglish:'英文课程名',coverDay:'课程天数'};

function applyTextStyle(element,object) {
  Object.assign(element.style,{
    color:object.color,fontSize:object.size+'px',fontWeight:object.face==='title' && fontRoles.title.style==='regular' ? '700' : '400',textAlign:object.align,letterSpacing:object.letterSpacing ? object.letterSpacing+'px' : '',
  });
  element.classList.add('face-'+object.face);
}

function fitTextPosition(element,object) {
  const horizontal = object.align==='center' ? .5 : object.align==='right' ? 1 : 0;
  const vertical = object.valign==='middle' ? .5 : 0;
  element.classList.add('text-fit');
  Object.assign(element.style,{
    left:object.x+object.w*horizontal+'px',
    top:object.y+object.h*vertical+'px',
    width:'',
    height:'',
    maxWidth:object.w+'px',
    transform:'translate('+(-100*horizontal)+'%,'+(-100*vertical)+'%)',
  });
}

function selectElement(id,grouped=true) {
  selection = id;
  selectionGrouped = grouped;
  additionalSelections = [];
  for (const element of byId('canvas').querySelectorAll('[data-element-id]')) {
    element.classList.toggle('selected',element.dataset.elementId===id);
  }
  refreshSelectionFrame();
}

function selectObject(object,individual=false) {
  selectElement(individual ? elementId(object) : object.groupId || elementId(object),!individual);
}

function toggleMultiSelection(element) {
  const id = element.dataset.groupId;
  const selected = selection ? [selection,...additionalSelections] : [];
  const next = selected.includes(id) ? selected.filter(item=>item!==id) : [...selected,id];
  selectElement(next[0] || null);
  additionalSelections = next.slice(1);
  refreshSelectionFrame();
}

function canvasBounds(element) {
  const canvas = byId('canvas').getBoundingClientRect();
  const visible = element.getBoundingClientRect();
  const scale = canvas.width/1280;
  return {x:(visible.left-canvas.left)/scale,y:(visible.top-canvas.top)/scale,w:visible.width/scale,h:visible.height/scale,scale};
}

function combinedBounds(elements) {
  const bounds = elements.map(canvasBounds);
  const x = Math.min(...bounds.map(box=>box.x));
  const y = Math.min(...bounds.map(box=>box.y));
  const w = Math.max(...bounds.map(box=>box.x+box.w))-x;
  const h = Math.max(...bounds.map(box=>box.y+box.h))-y;
  return {x,y,w,h,scale:bounds[0].scale};
}

function refreshSelectionFrame() {
  const canvas = byId('canvas');
  canvas.querySelector('.selection-frame')?.remove();
  if (!selection || canvas.querySelector('.inline-edit')) return;
  const selected = new Set([selection,...additionalSelections]);
  const members = [...canvas.querySelectorAll('.movable')].filter(el=>selectionGrouped && (additionalSelections.length || pages[current].manualGroups?.[selection])
    ? selected.has(el.dataset.groupId) : el.dataset.elementId===selection);
  if (!members.length) return;
  const {x,y,w,h} = combinedBounds(members);
  const frame = document.createElement('div');
  frame.className = 'selection-frame';
  Object.assign(frame.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
  const handle = document.createElement('button');
  handle.className = 'resize-handle';
  handle.type = 'button';
  handle.setAttribute('aria-label','拖动缩放选中元素');
  if (!additionalSelections.length) frame.append(handle);
  canvas.append(frame);
}

function selectedObjects(page=pages[current]) {
  if (!selection) return [];
  const selected = new Set([selection,...additionalSelections]);
  return visibleObjects(page,viFontMetrics).filter(object=>selected.has(selectionGrouped ? object.groupId : elementId(object)));
}

function groupForUngroup(page,id) {
  const members = visibleObjects(page,viFontMetrics).filter(object=>object.groupId===id && object.selectable!==false);
  return members.length>1 ? members : null;
}

function separateGroup(page,id,members) {
  const ids = members.map(elementId);
  if (page.manualGroups?.[id]) {
    const transform = page.manualTransforms?.[id];
    if (transform) {
      page.independentTransforms ||= {};
      for (const member of ids) {
        const previous = page.independentTransforms[member];
        page.independentTransforms[member] = {
          dx:(previous?.dx || 0)*transform.sx+transform.dx,dy:(previous?.dy || 0)*transform.sy+transform.dy,
          sx:(previous?.sx || 1)*transform.sx,sy:(previous?.sy || 1)*transform.sy,
        };
      }
      delete page.manualTransforms[id];
    }
    delete page.manualGroups[id];
  } else {
    const textWidths = Object.fromEntries(ids.filter(member=>page.textWidths?.[member]).map(member=>[member,page.textWidths[member]]));
    page.detachedGroups = {...page.detachedGroups,[id]:{members:ids,textWidths}};
  }
}

function ungroupSelected() {
  const page = pages[current];
  const id = selection;
  const members = selectionGrouped && !additionalSelections.length && id && groupForUngroup(page,id);
  if (!members) return;
  const before = structuredClone(page);
  separateGroup(page,id,members);
  selectElement(null);
  refreshCanvas();
  selectElement(elementId(members[0]),false);
  recordChange(page,before);
}

function createGroup() {
  if (!additionalSelections.length) return;
  const page = pages[current];
  const before = structuredClone(page);
  const selected = [selection,...additionalSelections];
  const ids = selectedObjects(page).filter(object=>object.selectable!==false).map(elementId);
  if (ids.length<2) return;
  for (const id of selected) {
    const members = groupForUngroup(page,id);
    if (members) separateGroup(page,id,members);
  }
  const groupId = 'group-'+crypto.randomUUID();
  page.manualGroups = {...page.manualGroups,[groupId]:ids};
  selectElement(groupId);
  refreshCanvas();
  recordChange(page,before);
}

function copyElements() {
  const objects = selectedObjects();
  if (!objects.length) return;
  elementClipboard = structuredClone(objects);
  pasteCount = 0;
  message = '已复制元素';
  updateStatus();
}

function pasteElements() {
  if (!elementClipboard.length) return;
  const page = pages[current];
  const before = structuredClone(page);
  const ids = new Map();
  const offset = 18*(1+pasteCount++%5);
  const right = Math.max(...elementClipboard.map(object=>object.x+object.w));
  const bottom = Math.max(...elementClipboard.map(object=>object.y+object.h));
  const left = Math.min(...elementClipboard.map(object=>object.x));
  const top = Math.min(...elementClipboard.map(object=>object.y));
  const dx = right+offset<=1280 ? offset : -Math.min(offset,left);
  const dy = bottom+offset<=720 ? offset : -Math.min(offset,top);
  const pasted = elementClipboard.map(object=>{
    const id = elementId(object);
    if (!ids.has(id)) ids.set(id,'pasted-'+crypto.randomUUID());
    return {...object,layoutId:ids.get(id),x:object.x+dx,y:object.y+dy,
      edit:object.type==='text' ? {field:'pasted'} : undefined,textScale:1};
  });
  page.pastedObjects = [...(page.pastedObjects || []),...pasted];
  const members = [...ids.values()];
  if (members.length>1) {
    const id = 'group-'+crypto.randomUUID();
    page.manualGroups = {...page.manualGroups,[id]:members};
    selectElement(id);
  } else selectElement(members[0],false);
  refreshCanvas();
  recordChange(page,before);
}

function hideElement(page,id) {
  if (id && !page.hiddenElements?.includes(id)) {
    page.hiddenElements = [...(page.hiddenElements || []),id];
  }
}

function removeSelected() {
  if (!selection) return;
  const page = pages[current];
  const id = selection;
  const ids = selectedObjects(page).map(elementId);
  byId('canvas').querySelector('.inline-edit')?.blur();
  const before = structuredClone(page);
  for (const member of ids.length ? ids : [id]) hideElement(page,member);
  selectElement(null);
  if (id==='text:title:::') refreshList();
  refreshCanvas();
  recordChange(page,before);
}

function beginEdit(element,object,page) {
  const target = object.edit;
  const id = elementId(object);
  selectElement(id,false);
  const input = document.createElement('textarea');
  input.className = 'box inline-edit text-fit';
  input.setAttribute('aria-label',fieldLabels[target.field] || '文字');
  input.spellcheck = false;
  input.style.cssText = element.style.cssText;
  applyTextStyle(input,object);
  input.value = object.autoWrap ? object.original : object.value;
  const originalDisplay = input.value;
  const mirror = document.createElement('div');
  mirror.className = 'box text-fit edit-measure';
  mirror.style.cssText = element.style.cssText;
  mirror.setAttribute('aria-hidden','true');
  applyTextStyle(mirror,object);
  element.replaceWith(input);
  input.after(mirror);
  refreshSelectionFrame();
  let editedWidth = object.w;
  const resizeInput = ()=>{
    const expanded = input.value!==originalDisplay;
    const anchorRatio = object.align==='center' ? .5 : object.align==='right' ? 1 : 0;
    const anchorX = object.x+object.w*anchorRatio;
    const maxWidth = expanded ? 1264 : object.w;
    mirror.style.maxWidth = maxWidth+'px';
    input.style.maxWidth = maxWidth+'px';
    mirror.textContent = input.value + (input.value.endsWith('\n') || !input.value ? '\u200b' : '');
    const measured = getComputedStyle(mirror);
    const anchor = object.y+object.h/2;
    const availableHeight = object.valign==='middle' ? 2*Math.min(anchor,720-anchor) : 720-object.y;
    const width = Math.min(maxWidth,Math.ceil(parseFloat(measured.width))+4);
    editedWidth = Math.max(object.w,width);
    const left = constrain(anchorX-width*anchorRatio,8,1272-width);
    input.style.left = (expanded ? left+width*anchorRatio : anchorX)+'px';
    input.style.width = width+'px';
    input.style.height = Math.min(availableHeight,Math.ceil(parseFloat(measured.height))+1)+'px';
  };
  resizeInput();
  input.addEventListener('input',resizeInput);
  let cancelled = false;
  input.addEventListener('keydown',event=>{
    if (event.isComposing) return;
    if (event.key==='Escape') {
      cancelled = true;
      input.blur();
    }
    if (event.key==='Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      input.blur();
    }
  });
  input.addEventListener('blur',()=>{
    mirror.remove();
    if (!cancelled && input.value!==originalDisplay) {
      const before = structuredClone(page);
      const value = input.value.trim();
      if (!value) {
        hideElement(page,id);
        selectElement(null);
      } else if (target.field==='pasted') {
        const pasted = page.pastedObjects.find(item=>elementId(item)===id);
        pasted.original = pasted.value = value;
        pasted.singleLine = false;
      } else if (target.field==='blocks') {
        const block = page.blocks[target.block];
        const item = target.item===undefined ? block : block.items[target.item];
        item[target.part] = value;
      } else if (target.column!==undefined) {
        const inline = value.replaceAll('｜',' ').replaceAll('\n','\u2028');
        if (target.row===undefined) {
          const parts = (page[target.field] || '').split('｜');
          parts[target.column] = inline;
          page[target.field] = parts.join('｜');
        } else {
          const rows = pageBodyRows(page);
          const parts = rows[target.row].split('｜');
          parts[target.column] = inline;
          rows[target.row] = parts.join('｜');
          page.body = rows.join('\n');
        }
      } else if (target.row===undefined) {
        page[target.field] = value;
      } else {
        const rows = pageBodyRows(page);
        const row = rows[target.row];
        const divider = row.indexOf('｜');
        const inline = value.replaceAll('\n','\u2028');
        if (target.part==='heading') {
          rows[target.row] = inline+'｜'+(divider===-1 ? row : row.slice(divider+1));
        } else {
          rows[target.row] = (divider===-1 ? '' : row.slice(0,divider+1))+inline;
        }
        page.body = rows.join('\n');
      }
      if (value && page.layout!=='blocks') {
        page.textWidths ||= {};
        page.textWidths[id] = editedWidth/(object.textScale || 1);
      }
      recordChange(page,before);
      if (target.field==='title') refreshList();
    }
    refreshCanvas();
  },{once:true});
  input.focus({preventScroll:true});
  input.select();
}

function canvasImage(data) {
  if (!imageUrls.has(data)) {
    const separator = data.indexOf(',');
    const bytes = Uint8Array.from(atob(data.slice(separator+1)),char=>char.charCodeAt(0));
    const type = data.slice(5,data.indexOf(';'));
    imageUrls.set(data,URL.createObjectURL(new Blob([bytes],{type})));
  }
  return 'url("'+imageUrls.get(data)+'")';
}

function draw(surface,page) {
  if (page.layout==='blocks') {
    const index = pages.indexOf(page);
    if (index>=0) page.pageNumber = String(index+1);
  }
  const editable = surface.id==='canvas';
  surface.style.backgroundImage = canvasImage(page.background || originalBackground);
  surface.replaceChildren(...visibleObjects(page,viFontMetrics).map(object=>{
    const element = document.createElement('div');
    element.className = 'box';
    const id = elementId(object);
    Object.assign(element.style,{left:object.x+'px',top:object.y+'px',width:object.w+'px',height:object.h+'px'});
    if (object.type === 'text') {
      element.textContent = object.value;
      if (object.singleLine) element.style.whiteSpace = 'nowrap';
      applyTextStyle(element,object);
      fitTextPosition(element,object);
      element.dataset.maxHeight = object.h;
      if (editable && object.edit) {
        element.classList.add('editable');
        element.tabIndex = 0;
        element.setAttribute('role','button');
        element.setAttribute('aria-label','编辑'+(fieldLabels[object.edit.field] || '文字')+' '+object.original);
        element.onclick = event=>{if (!event.shiftKey && !swallowCanvasClick) selectObject(object,event.altKey);};
        element.ondblclick = ()=>beginEdit(element,object,page);
        element.onkeydown = event=>{
          if (['Enter',' '].includes(event.key)) {
            event.preventDefault();
            beginEdit(element,object,page);
          }
        };
      }
    } else if (object.type==='material') {
      element.classList.add('rect');
      element.style.backgroundImage = canvasImage(materials[object.key]);
      element.style.backgroundSize = '100% 100%';
      if (object.key.startsWith('glass-')) element.style.borderRadius = glassRadius-1+'px';
    } else {
      element.classList.add('rect');
      element.style.backgroundColor = object.fill;
      if (object.line) element.style.border = '1px solid '+object.line;
      if (object.rotate) element.style.transform = 'rotate('+object.rotate+'deg)';
      if (object.opacity!==1 && object.fill) element.style.backgroundColor = object.fill+Math.round(255*object.opacity).toString(16).padStart(2,'0');
      if (object.type === 'ellipse') element.style.borderRadius = '50%';
      if (object.type === 'roundRect') element.style.borderRadius = glassRadius+'px';
      if (object.type === 'diamond') element.style.clipPath = 'polygon(50% 0,100% 50%,50% 100%,0 50%)';
      if (object.type === 'triangle') element.style.clipPath = 'polygon(50% 0,100% 100%,0 100%)';
      if (object.type === 'rtTriangle') element.style.clipPath = 'polygon(0 0,100% 100%,0 100%)';
      if (object.type === 'hexagon') element.style.clipPath = 'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)';
      if (object.type === 'chevron') element.style.clipPath = 'polygon(0 0,42% 0,100% 50%,42% 100%,0 100%,57% 50%)';
      if (object.type === 'rightArrow') element.style.clipPath = 'polygon(0 25%,50% 25%,50% 0,100% 50%,50% 100%,50% 75%,0 75%)';
      if (object.type === 'upArrow') element.style.clipPath = 'polygon(50% 0,100% 30%,56% 30%,56% 100%,44% 100%,44% 30%,0 30%)';
    }
    if (editable && id && object.selectable!==false) {
      element.dataset.elementId = id;
      element.dataset.groupId = object.groupId || id;
      element.classList.toggle('selected',id===selection);
      element.classList.add('movable');
      if (object.type!=='text') {
        element.classList.add('selectable');
        element.tabIndex = 0;
        element.setAttribute('role','button');
        element.setAttribute('aria-label',id==='cover-speaker' ? '选择主讲人照片' : id.startsWith('orb:') ? '选择球体或图标' : '选择图形');
        element.onclick = event=>{if (!event.shiftKey && !swallowCanvasClick) selectObject(object,event.altKey);};
        element.onkeydown = event=>{
          if (event.key==='Enter' || event.key===' ') {
            event.preventDefault();
            selectObject(object,event.altKey);
          }
        };
      }
    }
    return element;
  }));
  scale(surface);
  if (editable) refreshSelectionFrame();
}

function startGesture(event) {
  if (event.button!==0 || gesture || spaceHeld || panGesture) return;
  const resizing = Boolean(event.target.closest('.resize-handle'));
  const canvas = byId('canvas');
  const target = resizing ? [...canvas.querySelectorAll('.movable')].find(el=>el.dataset.groupId===selection || el.dataset.elementId===selection) : event.target.closest('.movable');
  if (!target) return;
  if (!resizing && event.shiftKey) {
    toggleMultiSelection(target);
    return;
  }
  const grouped = resizing ? selectionGrouped : !event.altKey;
  const id = grouped ? target.dataset.groupId : target.dataset.elementId;
  const element = [...canvas.querySelectorAll('.movable')].find(item=>item.dataset.elementId===id) || target;
  const page = pages[current];
  const objects = visibleObjects(page,viFontMetrics);
  const manual = grouped && page.manualGroups?.[id];
  const object = objects.find(item=>(manual ? item.groupId===id : elementId(item)===id) && item.selectable!==false);
  if (!object) return;
  const transformKey = manual ? 'manualTransforms' : object.detached ? 'detachedTransforms'
    : grouped && objects.some(item=>item.groupId===id && elementId(item)!==id) ? 'groupTransforms' : 'elementTransforms';
  const parentScale = transformKey==='elementTransforms' || transformKey==='detachedTransforms'
    ? page.manualTransforms?.[object.groupId] || page.groupTransforms?.[object.groupId] : null;
  const movingGroup = transformKey==='manualTransforms' || transformKey==='groupTransforms';
  const movable = [...canvas.querySelectorAll('.movable')];
  const moving = movingGroup ? movable.filter(el=>el.dataset.groupId===id) : [element];
  const bounds = (manual || (movingGroup && !resizing)) ? combinedBounds(moving) : canvasBounds(element);
  const snapTargets = {x:[0,640,1280],y:[0,360,720]};
  if (!resizing) {
    for (const candidate of movable) {
      if (moving.includes(candidate)) continue;
      const target = canvasBounds(candidate);
      snapTargets.x.push(target.x,target.x+target.w/2,target.x+target.w);
      snapTargets.y.push(target.y,target.y+target.h/2,target.y+target.h);
    }
  }
  gesture = {
    page,id,object,bounds,resizing,transformKey,parentScale,snapTargets,pointer:event.pointerId,x:event.clientX,y:event.clientY,
    before:page[transformKey]?.[id],snapshot:structuredClone(page),changed:false,
  };
  if (resizing) event.preventDefault();
  else selectElement(id,grouped);
}

const constrain = (value,low,high)=>Math.min(Math.max(value,low),Math.max(low,high));

function snapAxis(start,extent,desired,limit,targets,tolerance) {
  const min = -start;
  const max = limit-start-extent;
  const clamped = constrain(desired,min,max);
  let nearest = tolerance;
  let guide = null;
  let offset = clamped;
  for (const anchor of [start,start+extent/2,start+extent]) {
    for (const target of targets) {
      const candidate = target-anchor;
      const distance = Math.abs(candidate-clamped);
      if (candidate>=min && candidate<=max && distance<nearest) {
        nearest = distance;
        offset = candidate;
        guide = target;
      }
    }
  }
  return {offset,guide};
}

function renderSnapGuides() {
  if (!gesture?.guides) return;
  const canvas = byId('canvas');
  for (const [axis,position] of Object.entries(gesture.guides)) {
    if (position===null) continue;
    const line = document.createElement('div');
    line.className = 'snap-guide snap-guide-'+axis;
    line.setAttribute('aria-hidden','true');
    line.style[axis==='x' ? 'left' : 'top'] = position+'px';
    canvas.append(line);
  }
}

function moveGesture(event) {
  if (!gesture || gesture.pointer!==event.pointerId) return;
  const {page,id,object,bounds,resizing,transformKey,parentScale,before={},x,y} = gesture;
  const shiftX = (event.clientX-x)/bounds.scale;
  const shiftY = (event.clientY-y)/bounds.scale;
  if (!gesture.changed && Math.hypot(shiftX,shiftY)<4) return;
  gesture.changed = true;
  if (event.cancelable) event.preventDefault();
  const next = {dx:before.dx || 0,dy:before.dy || 0,sx:before.sx || 1,sy:before.sy || 1};
  if (resizing) {
    let ratioX = (bounds.w+shiftX)/bounds.w;
    let ratioY = (bounds.h+shiftY)/bounds.h;
    const maxX = (1280-bounds.x)/bounds.w;
    const maxY = (720-bounds.y)/bounds.h;
    if (transformKey==='manualTransforms' || transformKey==='groupTransforms' || ['text','ellipse','material'].includes(object.type) || event.shiftKey) {
      const uniform = 1+(shiftX*bounds.w+shiftY*bounds.h)/(bounds.w*bounds.w+bounds.h*bounds.h);
      ratioX = ratioY = constrain(uniform,.18,Math.min(maxX,maxY));
    } else {
      ratioX = constrain(ratioX,22/bounds.w,maxX);
      ratioY = constrain(ratioY,22/bounds.h,maxY);
    }
    next.sx *= ratioX;
    next.sy *= ratioY;
    if (transformKey==='manualTransforms') {
      next.dx = next.dx*ratioX+bounds.x*(1-ratioX);
      next.dy = next.dy*ratioY+bounds.y*(1-ratioY);
    } else {
      next.dx += (object.x-bounds.x)*(ratioX-1)/(parentScale?.sx || 1);
      next.dy += (object.y-bounds.y)*(ratioY-1)/(parentScale?.sy || 1);
    }
  } else {
    const tolerance = event.ctrlKey || event.metaKey ? 0 : 6/bounds.scale;
    const horizontal = snapAxis(bounds.x,bounds.w,shiftX,1280,gesture.snapTargets.x,tolerance);
    const vertical = snapAxis(bounds.y,bounds.h,shiftY,720,gesture.snapTargets.y,tolerance);
    gesture.guides = {x:horizontal.guide,y:vertical.guide};
    next.dx += horizontal.offset/(parentScale?.sx || 1);
    next.dy += vertical.offset/(parentScale?.sy || 1);
  }
  page[transformKey] ||= {};
  page[transformKey][id] = next;
  if (!previewFrame) previewFrame = requestAnimationFrame(()=>{
    previewFrame = 0;
    if (gesture) refreshCanvas();
  });
}

function finishGesture(event) {
  if (!gesture || gesture.pointer!==event.pointerId) return;
  const {page,id,before,snapshot,changed,transformKey} = gesture;
  gesture = null;
  cancelAnimationFrame(previewFrame);
  previewFrame = 0;
  if (!changed) return;
  if (event.type==='pointercancel') {
    if (before) page[transformKey][id] = before;
    else delete page[transformKey][id];
  }
  swallowCanvasClick = true;
  setTimeout(()=>{swallowCanvasClick = false;},0);
  refreshCanvas();
  if (event.type!=='pointercancel') recordChange(page,snapshot);
}

function scale(surface) {
  if (surface.id==='canvas') return;
  surface.style.transform = 'scale(' + surface.parentElement.clientWidth/1280 + ')';
}

function paintCamera() {
  byId('canvas-frame').style.transform = 'translate('+camera.x+'px,'+camera.y+'px) scale('+camera.zoom+')';
  byId('canvas-workarea').style.backgroundPosition = (camera.x%23)+'px '+(camera.y%23)+'px';
  const percent = Math.round(camera.zoom*100)+'%';
  const slider = byId('zoom-slider');
  slider.value = Math.round(100*Math.log(camera.zoom/minZoom)/zoomRange);
  slider.style.setProperty('--zoom-progress',slider.value+'%');
  slider.setAttribute('aria-valuetext',percent);
  byId('zoom-value').textContent = percent;
  byId('zoom-out').disabled = camera.zoom<=minZoom;
  byId('zoom-in').disabled = camera.zoom>=maxZoom;
}

function fitFrame() {
  const area = byId('canvas-workarea');
  const bounds = area.getBoundingClientRect();
  const top = area.parentElement.querySelector('.canvas-bar').getBoundingClientRect().bottom-bounds.top+12;
  const bottom = area.parentElement.querySelector('.page-nav').getBoundingClientRect().top-bounds.top-12;
  const padding = Math.min(56,area.clientWidth*.09);
  const labelSpace = 20;
  camera.zoom = constrain(Math.min((area.clientWidth-padding*2)/1280,(bottom-top-labelSpace)/720),minZoom,maxZoom);
  camera.x = (area.clientWidth-1280*camera.zoom)/2;
  camera.y = (top+bottom-720*camera.zoom+labelSpace)/2;
  camera.fitted = true;
  paintCamera();
}

function setCanvasZoom(value,clientX,clientY) {
  const view = byId('canvas-workarea').getBoundingClientRect();
  const x = Number.isFinite(clientX) ? clientX-view.left : view.width/2;
  const y = Number.isFinite(clientY) ? clientY-view.top : view.height/2;
  const next = constrain(value,minZoom,maxZoom);
  const ratio = next/camera.zoom;
  camera.x = x-(x-camera.x)*ratio;
  camera.y = y-(y-camera.y)*ratio;
  camera.zoom = next;
  camera.fitted = false;
  paintCamera();
}

function panCamera(dx,dy) {
  camera.x += dx;
  camera.y += dy;
  camera.fitted = false;
  paintCamera();
}

function updateStatus() {
  const overflow = [...byId('canvas').querySelectorAll('.text-fit:not(.empty,.inline-edit,.edit-measure)')].some(box=>box.offsetHeight > Number(box.dataset.maxHeight)+2 || box.scrollWidth > box.clientWidth+2);
  byId('status').textContent = [overflow ? '当前页有文字超出，请缩短文字' : '',message].filter(Boolean).join(' · ');
  byId('status').classList.toggle('warn',overflow);
}

function refreshList() {
  const rail = byId('pages');
  if (listDirty || rail.children.length!==pages.length) {
    listDirty = false;
    thumbnailObserver.disconnect();
    rail.replaceChildren(...pages.map((page,index)=>{
      const item = document.createElement('li');
      const button = document.createElement('button');
      const number = document.createElement('span');
      const viewport = document.createElement('span');
      const thumbnail = document.createElement('span');
      const position = String(index+1).padStart(2,'0');
      number.textContent = position;
      thumbnail.className = 'slide';
      viewport.className = 'thumbnail-viewport';
      viewport.dataset.index = index;
      viewport.setAttribute('aria-hidden','true');
      viewport.append(thumbnail);
      button.className = 'page';
      button.draggable = true;
      button.onclick = ()=>select(index,true);
      button.addEventListener('contextmenu',event=>{
        event.preventDefault();
        select(index,true);
        openSlideMenu(index,event.clientX,event.clientY);
      });
      let pressTimer = 0;
      let pressPoint = null;
      const cancelPress = ()=>{
        clearTimeout(pressTimer);
        pressTimer = 0;
        pressPoint = null;
      };
      button.addEventListener('pointerdown',event=>{
        if (event.pointerType==='mouse' || event.button!==0) return;
        pressPoint = {x:event.clientX,y:event.clientY};
        clearTimeout(pressTimer);
        pressTimer = setTimeout(()=>{
          pressTimer = 0;
          select(index,true);
          openSlideMenu(index,pressPoint.x,pressPoint.y);
        },480);
      });
      button.addEventListener('pointermove',event=>{
        if (pressPoint && Math.hypot(event.clientX-pressPoint.x,event.clientY-pressPoint.y)>10) cancelPress();
      });
      for (const type of ['pointerup','pointercancel','pointerleave','dragstart']) button.addEventListener(type,cancelPress);
      button.addEventListener('dragstart',event=>{
        dragIndex = index;
        event.dataTransfer.effectAllowed = 'move';
        try { event.dataTransfer.setData('text/plain',String(index)); } catch {}
      });
      button.addEventListener('dragover',event=>{
        if (dragIndex===null) return;
        event.preventDefault();
        item.classList.add('drop-target');
      });
      button.addEventListener('dragleave',()=>item.classList.remove('drop-target'));
      button.addEventListener('drop',event=>{
        if (dragIndex===null) return;
        event.preventDefault();
        item.classList.remove('drop-target');
        const box = item.getBoundingClientRect();
        let target = index+(event.clientY>box.top+box.height/2 ? 1 : 0);
        if (dragIndex<target) target -= 1;
        const from = dragIndex;
        dragIndex = null;
        movePage(from,target);
      });
      button.addEventListener('dragend',()=>{
        dragIndex = null;
        for (const dropped of rail.querySelectorAll('.drop-target')) dropped.classList.remove('drop-target');
      });
      button.append(viewport,number);
      item.append(button);
      return item;
    }));
    for (const preview of rail.querySelectorAll('.thumbnail-viewport')) thumbnailObserver.observe(preview);
  }
  pages.forEach((page,index)=>{
    const button = rail.children[index].firstElementChild;
    button.setAttribute('aria-current',index===current);
    const hasTitle = !page.hiddenElements?.includes('text:title:::');
    const heading = (hasTitle && page.title.replaceAll('\n',' ')) || '第 '+(index+1)+' 页';
    button.setAttribute('aria-label',String(index+1).padStart(2,'0')+' '+heading);
    button.title = heading;
  });
}

function updateThumbnail(index) {
  const preview = byId('pages').children[index]?.querySelector('.thumbnail-viewport');
  if (preview?.dataset.visible==='true') draw(preview.firstElementChild,pages[index]);
}

function refreshCanvas() {
  const page = pages[current];
  draw(byId('canvas'),page);
  renderSnapGuides();
  byId('frame-label').textContent = String(current+1).padStart(2,'0')+' · '+page.title.replaceAll('\n',' ');
  updateStatus();
}

function revealCurrentThumbnail() {
  byId('pages').querySelector('[aria-current=true]').scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'});
}

function select(index,scroll=false) {
  commitNotes();
  byId('canvas').querySelector('.inline-edit')?.blur();
  selectElement(null);
  current = Math.min(Math.max(index,0),pages.length-1);
  refreshList();
  if (scroll) revealCurrentThumbnail();
  byId('total').textContent = pages.length;
  byId('position').textContent = (current+1)+' / '+pages.length;
  byId('prev').disabled = current===0;
  byId('next').disabled = current===pages.length-1;
  updateHistoryButtons();
  refreshCanvas();
  if (byId('notes-dialog').open) renderNotes();
}

byId('prev').onclick = ()=>select(current-1,true);
byId('next').onclick = ()=>select(current+1,true);
byId('undo').onclick = ()=>restoreChange(false);
byId('redo').onclick = ()=>restoreChange(true);
const titleInput = byId('deck-title-input');
const editTitleButton = byId('edit-deck-title');
editTitleButton.onclick = ()=>{
  titleInput.value = deckTitle;
  titleInput.hidden = false;
  titleInput.focus();
  titleInput.setSelectionRange(deckTitle.length,deckTitle.length);
};
titleInput.onblur = ()=>{
  const next = titleInput.value.trim();
  titleInput.hidden = true;
  if (!next || next===deckTitle) return;
  const before = deckTitle;
  deckTitle = next;
  recordHistory({kind:'title',before,after:next});
};
titleInput.onkeydown = event=>{
  if (event.isComposing || !['Enter','Escape'].includes(event.key)) return;
  event.preventDefault();
  if (event.key==='Escape') titleInput.value = deckTitle;
  titleInput.blur();
  editTitleButton.focus();
};
byId('zoom-in').onclick = ()=>setCanvasZoom(camera.zoom*1.25);
byId('zoom-out').onclick = ()=>setCanvasZoom(camera.zoom/1.25);
byId('zoom-fit').onclick = fitFrame;
byId('zoom-slider').oninput = event=>setCanvasZoom(minZoom*Math.exp(Number(event.target.value)*zoomRange/100));
const workarea = byId('canvas-workarea');
const sidebarToggle = byId('sidebar-toggle');
sidebarToggle.onclick = ()=>{
  const collapsed = sidebarToggle.closest('main').classList.toggle('sidebar-collapsed');
  const label = collapsed ? '展开侧边栏' : '收起侧边栏';
  sidebarToggle.setAttribute('aria-expanded',String(!collapsed));
  sidebarToggle.setAttribute('aria-label',label);
  sidebarToggle.title = label;
  if (!collapsed) revealCurrentThumbnail();
};
workarea.addEventListener('wheel',event=>{
  if (gesture || panGesture) return;
  if (event.target instanceof HTMLTextAreaElement && !(event.ctrlKey || event.metaKey)) return;
  event.preventDefault();
  const units = event.deltaMode===1 ? 16 : event.deltaMode===2 ? workarea.clientHeight : 1;
  if (event.ctrlKey || event.metaKey) {
    setCanvasZoom(camera.zoom*Math.exp(-event.deltaY*units*.008),event.clientX,event.clientY);
  } else {
    panCamera(-(event.shiftKey && !event.deltaX ? event.deltaY : event.deltaX)*units,
      -(event.shiftKey && !event.deltaX ? 0 : event.deltaY)*units);
  }
},{passive:false});
workarea.addEventListener('gesturestart',event=>{
  event.preventDefault();
  pinchStartZoom = camera.zoom;
},{passive:false});
workarea.addEventListener('gesturechange',event=>{
  event.preventDefault();
  setCanvasZoom(pinchStartZoom*event.scale,event.clientX,event.clientY);
},{passive:false});
workarea.addEventListener('pointerdown',event=>{
  if (gesture || (event.button!==1 && !(event.button===0 && spaceHeld))) return;
  event.preventDefault();
  event.stopPropagation();
  byId('canvas').querySelector('.inline-edit')?.blur();
  panGesture = {pointer:event.pointerId,x:event.clientX,y:event.clientY};
  workarea.setPointerCapture(event.pointerId);
  workarea.classList.add('panning');
},true);
workarea.addEventListener('pointermove',event=>{
  if (panGesture?.pointer!==event.pointerId) return;
  panCamera(event.clientX-panGesture.x,event.clientY-panGesture.y);
  panGesture.x = event.clientX;
  panGesture.y = event.clientY;
});
const finishPan = event=>{
  if (panGesture?.pointer!==event.pointerId) return;
  panGesture = null;
  workarea.classList.remove('panning');
};
workarea.addEventListener('pointerup',finishPan);
workarea.addEventListener('pointercancel',finishPan);
workarea.addEventListener('lostpointercapture',finishPan);
byId('canvas').onclick = event=>{ if (!swallowCanvasClick && event.target===byId('canvas')) selectElement(null); };
byId('canvas').addEventListener('pointerdown',startGesture);
window.addEventListener('pointermove',moveGesture,{passive:false});
window.addEventListener('pointerup',finishGesture);
window.addEventListener('pointercancel',finishGesture);
const elementMenu = byId('element-menu');
const menuActions = {
  group:createGroup,ungroup:ungroupSelected,copy:copyElements,paste:pasteElements,delete:removeSelected,
};
const shortcutPrefix = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl+';
for (const label of elementMenu.querySelectorAll('kbd[data-key]')) {
  label.textContent = shortcutPrefix+label.dataset.key;
}
function closeElementMenu() {
  elementMenu.hidden = true;
  if (elementMenu.contains(document.activeElement)) document.activeElement.blur();
}

function runElementCommand(command) {
  closeElementMenu();
  menuActions[command]();
}

function openElementMenu(x,y) {
  const canUngroup = selection && selectionGrouped && !additionalSelections.length && groupForUngroup(pages[current],selection);
  const enabled = {group:additionalSelections.length>0,ungroup:canUngroup,copy:Boolean(selection),paste:elementClipboard.length>0,delete:Boolean(selection)};
  for (const button of elementMenu.querySelectorAll('button')) button.disabled = !enabled[button.dataset.command];
  closeSlideMenu();
  elementMenu.hidden = false;
  elementMenu.style.left = Math.max(4,Math.min(x,innerWidth-elementMenu.offsetWidth-4))+'px';
  elementMenu.style.top = Math.max(4,Math.min(y,innerHeight-elementMenu.offsetHeight-4))+'px';
  elementMenu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}

workarea.addEventListener('contextmenu',event=>{
  if (event.target.closest('.inline-edit')) return;
  event.preventDefault();
  const target = event.target.closest('#canvas [data-element-id]');
  if (target) {
    const id = event.altKey ? target.dataset.elementId : target.dataset.groupId;
    if (![selection,...additionalSelections].includes(id)) selectElement(id,!event.altKey);
  } else selectElement(null);
  openElementMenu(event.clientX,event.clientY);
});
elementMenu.addEventListener('click',event=>{
  const button = event.target.closest('button[data-command]');
  if (button && !button.disabled) runElementCommand(button.dataset.command);
});
document.addEventListener('pointerdown',event=>{
  if (!elementMenu.contains(event.target)) closeElementMenu();
},true);
const slideMenu = byId('slide-menu');
let slideMenuIndex = null;
function closeSlideMenu() {
  slideMenu.hidden = true;
  if (slideMenu.contains(document.activeElement)) document.activeElement.blur();
  slideMenuIndex = null;
}
function openSlideMenu(index,x,y) {
  slideMenuIndex = index;
  const enabled = {new:true,duplicate:true,'move-up':index>0,'move-down':index<pages.length-1,delete:pages.length>1};
  for (const button of slideMenu.querySelectorAll('button')) button.disabled = !enabled[button.dataset.command];
  closeElementMenu();
  slideMenu.hidden = false;
  slideMenu.style.left = Math.max(4,Math.min(x,innerWidth-slideMenu.offsetWidth-4))+'px';
  slideMenu.style.top = Math.max(4,Math.min(y,innerHeight-slideMenu.offsetHeight-4))+'px';
  slideMenu.querySelector('button:not(:disabled)')?.focus({preventScroll:true});
}
function runSlideCommand(command) {
  const index = slideMenuIndex ?? current;
  closeSlideMenu();
  select(index,true);
  if (command==='new') {
    renderLayoutHint();
    newSlideDialog.showModal();
  } else if (command==='duplicate') {
    duplicatePage();
  } else if (command==='delete') {
    removePage();
  } else if (command==='move-up') {
    movePage(index,index-1);
  } else if (command==='move-down') {
    movePage(index,index+1);
  }
}
slideMenu.addEventListener('click',event=>{
  const button = event.target.closest('button[data-command]');
  if (button && !button.disabled) runSlideCommand(button.dataset.command);
});
document.addEventListener('pointerdown',event=>{
  if (!slideMenu.contains(event.target)) closeSlideMenu();
},true);
byId('pages').addEventListener('scroll',closeSlideMenu);
for (const [role,{alias,typeface,style}] of Object.entries(fontRoles)) {
  const font = embeddedFonts.find(entry=>entry.typeface===typeface && entry.style===style);
  const fontPackage = Uint8Array.from(atob(font.data),char=>char.charCodeAt(0));
  const fontLength = new DataView(fontPackage.buffer).getUint32(4,true);
  document.fonts.add(new FontFace(alias,fontPackage.subarray(fontPackage.length-fontLength),{display:'swap'}));
}
document.fonts.ready.then(updateStatus);

function showStage(index) {
  presenting = Math.min(Math.max(index,0),pages.length-1);
  draw(byId('projection'),pages[presenting]);
  byId('stage-count').textContent = (presenting+1)+' / '+pages.length;
  byId('stage-prev').disabled = presenting===0;
  byId('stage-next').disabled = presenting===pages.length-1;
}
const stage = byId('stage');
let stageIdleTimer;
let stageFeedbackTimer;
let stageFeedbackButton;
function stepStage(offset) {
  const next = presenting+offset;
  if (next<0 || next>=pages.length) return;
  showStage(next);
  clearTimeout(stageFeedbackTimer);
  stageFeedbackButton?.classList.remove('page-feedback');
  stageFeedbackButton = byId(offset<0 ? 'stage-prev' : 'stage-next');
  stageFeedbackButton.classList.add('page-feedback');
  stageFeedbackTimer = setTimeout(()=>stageFeedbackButton.classList.remove('page-feedback'),220);
}

function revealStageControls() {
  stage.classList.remove('controls-idle');
  clearTimeout(stageIdleTimer);
  stageIdleTimer = setTimeout(()=>stage.classList.add('controls-idle'),3000);
}
stage.addEventListener('pointermove',revealStageControls);
stage.addEventListener('pointerdown',revealStageControls);
byId('present').onclick = ()=>{
  stage.showModal();
  revealStageControls();
  showStage(current);
};
byId('stage-prev').onclick = ()=>stepStage(-1);
byId('stage-next').onclick = ()=>stepStage(1);
byId('close-stage').onclick = ()=>stage.close();
stage.onclose = ()=>{
  clearTimeout(stageIdleTimer);
  clearTimeout(stageFeedbackTimer);
  stageFeedbackButton?.classList.remove('page-feedback');
  select(presenting,true);
};
document.addEventListener('keydown',event=>{
  if (byId('export-dialog').open) return;
  const offset = {ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1,PageUp:-1,PageDown:1}[event.key];
  if (!stage.open) {
    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
    const key = event.key.toLowerCase();
    if (event.key==='Escape' && !elementMenu.hidden) {
      closeElementMenu();
      return;
    }
    if (event.key==='Escape' && !slideMenu.hidden) {
      closeSlideMenu();
      return;
    }
    for (const menu of [elementMenu,slideMenu]) {
      if (menu.hidden || event.altKey || !event.target.closest?.('#'+menu.id) || !['ArrowUp','ArrowDown'].includes(event.key)) continue;
      const buttons = [...menu.querySelectorAll('button:not(:disabled)')];
      const index = buttons.indexOf(document.activeElement);
      buttons[(index+offset+buttons.length)%buttons.length]?.focus();
      event.preventDefault();
      return;
    }
    if ((event.key==='Delete' || event.key==='Backspace') && event.target.closest?.('#pages')) {
      event.preventDefault();
      removePage();
      return;
    }
    const modifier = (event.ctrlKey || event.metaKey) && !event.altKey;
    if (modifier && ((key==='g' && selection) || (key==='c' && selection) || (key==='v' && elementClipboard.length))) {
      event.preventDefault();
      runElementCommand(key==='g' ? (event.shiftKey ? 'ungroup' : 'group') : key==='c' ? 'copy' : 'paste');
      return;
    }
    if ((event.ctrlKey || event.metaKey) && (key==='z' || key==='y')) {
      event.preventDefault();
      restoreChange(key==='y' || event.shiftKey);
      return;
    }
    if (event.code==='Space' && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.target===editTitleButton || event.target===sidebarToggle || event.target.closest?.('#element-menu')) return;
      event.preventDefault();
      spaceHeld = true;
      workarea.classList.add('hand');
      return;
    }
    if (!event.altKey && (key==='+' || key==='=' || key==='-' || key==='_' || (event.shiftKey && ['Digit0','Digit1'].includes(event.code)))) {
      event.preventDefault();
      if (event.shiftKey && event.code==='Digit1') fitFrame();
      else if (event.shiftKey && event.code==='Digit0') setCanvasZoom(1);
      else setCanvasZoom(camera.zoom*(['+','='].includes(key) ? 1.25 : .8));
      return;
    }
    if (event.altKey && (event.key==='ArrowUp' || event.key==='ArrowDown')) {
      event.preventDefault();
      movePage(current,current+(event.key==='ArrowUp' ? -1 : 1));
      return;
    }
    if (offset && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && !gesture) {
      event.preventDefault();
      select(current+offset,true);
      return;
    }
    if (event.key==='Escape') selectElement(null);
    if ((event.key==='Delete' || event.key==='Backspace') && selection) {
      event.preventDefault();
      runElementCommand('delete');
    }
    return;
  }
  if (event.key==='Tab') revealStageControls();
  if (offset || (event.code==='Space' && event.target.tagName!=='BUTTON')) {
    event.preventDefault();
    stepStage(offset || 1);
  }
});
function releaseSpace() {
  spaceHeld = false;
  workarea.classList.remove('hand');
}
window.addEventListener('keyup',event=>{if (event.code==='Space') releaseSpace();});
window.addEventListener('blur',releaseSpace);
const thumbnailObserver = new IntersectionObserver(entries=>{
  for (const {target,isIntersecting} of entries) {
    target.dataset.visible = String(isIntersecting);
    if (isIntersecting) updateThumbnail(Number(target.dataset.index));
    else target.firstElementChild.replaceChildren();
  }
},{root:byId('pages'),rootMargin:'120px'});
const observer = new ResizeObserver(()=>{
  for (const preview of byId('pages').querySelectorAll('[data-visible="true"]')) scale(preview.firstElementChild);
  scale(byId('projection'));
});
new ResizeObserver(()=>{if (camera.fitted) fitFrame();}).observe(workarea);
observer.observe(byId('pages'));
observer.observe(byId('projection').parentElement);

function paintExportText(context,element,style,bounds) {
  const node = element.firstChild;
  if (!node?.length) return;
  context.font = style.fontWeight+' '+style.fontSize+' '+style.fontFamily;
  context.fillStyle = style.color;
  context.textAlign = style.textAlign==='start' ? 'left' : style.textAlign;
  if ('letterSpacing' in context) context.letterSpacing = style.letterSpacing==='normal' ? '0px' : style.letterSpacing;
  const range = document.createRange();
  const lines = new Map();
  let offset = 0;
  for (const character of node.data) {
    const start = offset;
    offset += character.length;
    if (/[\n\r\u2028\u2029]/.test(character)) continue;
    range.setStart(node,start);
    range.setEnd(node,offset);
    const rect = range.getBoundingClientRect();
    if (!rect.height) continue;
    const line = lines.get(rect.top) || {text:'',height:rect.height};
    line.text += character;
    lines.set(rect.top,line);
  }
  const metrics = context.measureText('国');
  const baseline = (metrics.fontBoundingBoxAscent-metrics.fontBoundingBoxDescent)/2;
  const horizontal = context.textAlign==='center' ? .5 : context.textAlign==='right' ? 1 : 0;
  for (const [top,line] of lines) {
    context.fillText(line.text,bounds.width*horizontal,top-bounds.top+line.height/2+baseline);
  }
}

async function paintExportSlide(context,surface,page,loadImage) {
  draw(surface,page);
  surface.style.transform = 'none';
  const origin = surface.getBoundingClientRect();
  const background = await loadImage(getComputedStyle(surface).backgroundImage);
  context.drawImage(background,0,0,1280,720);
  for (const element of surface.children) {
    const style = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    const isText = element.classList.contains('text-fit');
    const width = isText ? bounds.width : parseFloat(style.width);
    const height = isText ? bounds.height : parseFloat(style.height);
    if (!(width>0 && height>0)) continue;
    context.save();
    try {
      if (isText) {
        context.translate(bounds.left-origin.left,bounds.top-origin.top);
        context.beginPath();
        context.rect(0,0,width,height);
        context.clip();
        paintExportText(context,element,style,bounds);
        continue;
      }
      context.translate(parseFloat(style.left),parseFloat(style.top));
      if (style.transform!=='none') {
        const matrix = new DOMMatrix(style.transform);
        context.translate(width/2,height/2);
        context.transform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f);
        context.translate(-width/2,-height/2);
      }
      context.beginPath();
      if (style.clipPath.startsWith('polygon(')) {
        const points = style.clipPath.slice(8,-1).split(',');
        const coordinate = (value,length)=>parseFloat(value)*(value.endsWith('%') ? length/100 : 1);
        points.forEach((point,index)=>{
          const [left,top] = point.trim().split(/\s+/);
          context[index ? 'lineTo' : 'moveTo'](coordinate(left,width),coordinate(top,height));
        });
        context.closePath();
      } else if (style.borderRadius==='50%') {
        context.ellipse(width/2,height/2,width/2,height/2,0,0,Math.PI*2);
      } else {
        context.roundRect(0,0,width,height,parseFloat(style.borderRadius)||0);
      }
      context.fillStyle = style.backgroundColor;
      context.fill();
      context.clip();
      if (style.backgroundImage!=='none') {
        const picture = await loadImage(style.backgroundImage);
        context.drawImage(picture,0,0,width,height);
      }
      if (parseFloat(style.borderTopWidth)>0) {
        context.strokeStyle = style.borderTopColor;
        context.lineWidth = parseFloat(style.borderTopWidth)*2;
        context.stroke();
      }
    } finally {
      context.restore();
    }
  }
}

async function imagePresentation(snapshot,title,width,height) {
  const deck = new PptxGenJS();
  deck.defineLayout({name:'ImageSlides',width,height});
  deck.layout = 'ImageSlides';
  deck.title = title;
  if (deckAuthor) deck.author = deckAuthor;
  const loadedImages = new Map();
  const loadImage = value=>{
    if (!loadedImages.has(value)) {
      const picture = new Image();
      picture.src = value.slice(5,-2);
      loadedImages.set(value,picture.decode().then(()=>picture));
    }
    return loadedImages.get(value);
  };
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:1280px;height:720px;pointer-events:none';
  host.setAttribute('aria-hidden','true');
  const surface = document.createElement('div');
  surface.className = 'slide';
  host.append(surface);
  document.body.append(host);
  const bitmap = document.createElement('canvas');
  bitmap.width = 1920;
  bitmap.height = 1080;
  const context = bitmap.getContext('2d',{alpha:false});
  context.scale(1.5,1.5);
  try {
    await Promise.all(Object.values(fontRoles).map(font=>document.fonts.load('24px '+font.alias)));
    for (const [index,page] of snapshot.entries()) {
      message = '正在生成图片型 PPT… '+(index+1)+' / '+snapshot.length;
      updateStatus();
      await new Promise(resolve=>setTimeout(resolve,0));
      await paintExportSlide(context,surface,{...page,pageNumber:String(index+1)},loadImage);
      const slide = deck.addSlide();
      slide.addImage({data:bitmap.toDataURL('image/jpeg',.94),x:0,y:0,w:width,h:height,altText:page.title});
      slide.addNotes(page.notes ? [page.notes] : []);
    }
    return await deck.write({outputType:'blob',compression:true});
  } finally {
    host.remove();
  }
}

async function readBackgroundImage(file) {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const context = canvas.getContext('2d');
  const scale = Math.max(canvas.width/bitmap.width,canvas.height/bitmap.height);
  const width = bitmap.width*scale;
  const height = bitmap.height*scale;
  context.drawImage(bitmap,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
  bitmap.close?.();
  return canvas.toDataURL('image/jpeg',.87);
}

async function readPortraitImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1,720/bitmap.width,1100/bitmap.height);
  const width = Math.max(1,Math.round(bitmap.width*scale));
  const height = Math.max(1,Math.round(bitmap.height*scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap,0,0,width,height);
  bitmap.close?.();
  const opaque = !/png|webp|gif|svg/i.test(file.type);
  return {data:canvas.toDataURL(opaque ? 'image/jpeg' : 'image/png',.9),ratio:width/height};
}

function renderImageDialog() {
  const page = pages[current];
  const hasPortrait = page.layout==='cover';
  byId('portrait-group').hidden = !hasPortrait;
  byId('image-hint').textContent = hasPortrait
    ? '背景按 16:9 铺满并居中裁切；人物建议使用透明背景 PNG，过大的图片会自动缩小。'
    : '背景按 16:9 铺满并居中裁切。封面版式还可以更换人物照片。';
  byId('background-preview').style.backgroundImage = canvasImage(page.background || originalBackground);
  byId('background-reset').disabled = !page.background;
  const portrait = page.portraitKey && materials[page.portraitKey];
  const preview = byId('portrait-preview');
  preview.style.backgroundImage = portrait ? canvasImage(portrait) : '';
  preview.classList.toggle('empty',!portrait);
  preview.textContent = portrait ? '' : '未设置';
  byId('portrait-reset').disabled = !portrait;
}

function openImageDialog() {
  renderImageDialog();
  byId('image-dialog').showModal();
}

async function applyBackgroundImage(file) {
  const page = pages[current];
  const before = structuredClone(page);
  let data;
  try {
    data = await readBackgroundImage(file);
  } catch {
    message = '图片读取失败，请换一张图片试试';
    updateStatus();
    return;
  }
  page.background = data;
  recordChange(page,before);
  refreshCanvas();
  renderImageDialog();
  message = '已更新本页背景';
  updateStatus();
}

async function applyPortraitImage(file) {
  const page = pages[current];
  const before = structuredClone(page);
  let portrait;
  try {
    portrait = await readPortraitImage(file);
  } catch {
    message = '图片读取失败，请换一张图片试试';
    updateStatus();
    return;
  }
  page.portrait = portrait.data;
  page.portraitRatio = portrait.ratio;
  hydratePage(page);
  recordChange(page,before);
  refreshCanvas();
  renderImageDialog();
  message = '已更新封面人物照片';
  updateStatus();
}

function resetBackgroundImage() {
  const page = pages[current];
  if (!page.background) return;
  const before = structuredClone(page);
  if (backgroundDefaults.has(page.pageId)) page.background = backgroundDefaults.get(page.pageId);
  else delete page.background;
  recordChange(page,before);
  refreshCanvas();
  renderImageDialog();
  message = '已恢复默认背景';
  updateStatus();
}

function resetPortraitImage() {
  const page = pages[current];
  if (!page.portraitKey) return;
  const before = structuredClone(page);
  delete page.portrait;
  delete page.portraitKey;
  delete page.portraitRatio;
  recordChange(page,before);
  refreshCanvas();
  renderImageDialog();
  message = '已移除封面人物照片';
  updateStatus();
}

const exportDialog = byId('export-dialog');
const exportForm = byId('export-form');
const exportDimensions = byId('export-dimensions');
exportForm.onchange = ()=>{
  exportDimensions.hidden = exportDimensions.disabled = exportForm.elements.format.value!=='image';
};
byId('export').onclick = ()=>exportDialog.showModal();
byId('export-cancel').onclick = ()=>exportDialog.close();
exportForm.onsubmit = async event=>{
  event.preventDefault();
  const asImage = exportForm.elements.format.value==='image';
  const width = byId('export-width').valueAsNumber/2.54;
  const height = byId('export-height').valueAsNumber/2.54;
  exportDialog.close();
  const button = byId('export');
  button.disabled = true;
  try {
    message = '正在生成 PPTX…';
    updateStatus();
    const snapshot = structuredClone(pages);
    const title = deckTitle;
    const fileName = safeDeckName(title)+(asImage ? '-图片型' : '');
    const file = asImage
      ? await imagePresentation(snapshot,title,width,height)
      : await packagePresentation(makePresentation(PptxGenJS,snapshot,originalBackground,materials,{title,author:deckAuthor,fontRoles,fontMetrics:viFontMetrics}),PptxZip,embeddedFonts,fontLicenses,'blob',glassRadius);
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName+'.pptx';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
    message = '已导出 PPTX';
  } catch (error) {
    message = '导出失败：'+error.message;
  } finally {
    button.disabled = false;
    updateStatus();
  }
};
const newSlideDialog = byId('new-slide-dialog');
const layoutSelect = byId('new-slide-layout');
layoutSelect.replaceChildren(...Object.entries(layouts).filter(([value])=>(value==='blocks')===Boolean(initialPages[0]?.visual.vi)).map(([value,label])=>{
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  return option;
}));
function renderLayoutHint() {
  const sample = layoutSamples[layoutSelect.value] || {};
  const rows = Array.isArray(sample.body) ? sample.body.length : 0;
  byId('new-slide-hint').textContent = rows
    ? '会先放入 '+rows+' 项占位内容，创建后双击文字修改。'
    : '创建后双击文字修改内容。';
}
layoutSelect.onchange = renderLayoutHint;
renderLayoutHint();
byId('new-slide-cancel').onclick = ()=>newSlideDialog.close();
byId('new-slide-create').onclick = ()=>{ newSlideDialog.close(); addSampleSlide(layoutSelect.value); };

const notesInput = byId('notes-input');
notesInput.addEventListener('focus',()=>{
  if (!notesEdit) notesEdit = {page:pages[current],before:structuredClone(pages[current])};
});
notesInput.addEventListener('input',()=>{ pages[current].notes = notesInput.value; });
notesInput.addEventListener('blur',commitNotes);
byId('notes-toggle').onclick = ()=>{
  renderNotes();
  byId('notes-dialog').showModal();
};
byId('notes-close').onclick = ()=>byId('notes-dialog').close();
byId('notes-dialog').addEventListener('close',()=>{
  commitNotes();
  updateStatus();
});

byId('images').onclick = ()=>openImageDialog();
byId('background-file').addEventListener('change',event=>{
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) applyBackgroundImage(file);
});
byId('portrait-file').addEventListener('change',event=>{
  const file = event.target.files?.[0];
  event.target.value = '';
  if (file) applyPortraitImage(file);
});
byId('background-reset').onclick = ()=>resetBackgroundImage();
byId('portrait-reset').onclick = ()=>resetPortraitImage();
byId('image-done').onclick = ()=>byId('image-dialog').close();

renderDeckDetails();
select(0);
fitFrame();
