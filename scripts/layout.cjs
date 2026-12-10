const layouts = {blocks:'弹性区块',cover:'课程封面',hero:'核心结论',recap:'课程回顾',question:'课堂提问',list:'节点拓扑',compare:'双区对照',cards:'放射模块',orbit:'环形关系',steps:'递进路径',loop:'行动闭环',case:'案例拆解',metric:'关键数字',matrix:'逐项对照',swimlane:'双路径',stack:'分层拆解',iceberg:'冰山模型',network:'教练网络',worksheet:'作业清单',tree:'决策分支',roadmap:'组织增长路径'};
const layoutSamples = {
  cover:{title:'新封面',coverDay:'工作坊'},
  hero:{title:'一句话结论'},
  recap:{title:'回顾三个问题',body:['问题一｜说明','问题二｜说明','问题三｜说明']},
  question:{title:'这一页要问什么？'},
  list:{title:'三个要点',body:['要点一｜说明','要点二｜说明','要点三｜说明']},
  compare:{title:'前后对照',diagramCenter:'当前｜变化',body:['现状｜说明','目标｜说明']},
  cards:{title:'三个模块',body:['模块一｜说明','模块二｜说明','模块三｜说明']},
  orbit:{title:'模块之间的关系',section:'核心主题',body:['模块一｜说明','模块二｜说明','模块三｜说明','模块四｜说明','模块五｜说明']},
  steps:{title:'三步推进',body:['准备｜说明','行动｜说明','复盘｜说明']},
  loop:{title:'行动闭环',body:['记录｜说明','确认｜说明','检验｜说明','支持｜说明']},
  case:{title:'案例拆解',body:['背景｜说明','动作｜说明','结果｜说明']},
  metric:{title:'关键数字'},
  matrix:{title:'逐项对照',diagramCenter:'当前｜变化',body:['维度一｜左栏｜右栏','维度二｜左栏｜右栏']},
  swimlane:{title:'两条路径',diagramCenter:'阶段一｜阶段二｜阶段三',body:['路径一｜阶段一｜阶段二｜阶段三','路径二｜阶段一｜阶段二｜阶段三']},
  stack:{title:'分层拆解',body:['模块一｜要点一｜要点二','模块二｜要点一｜要点二','模块三｜要点一｜要点二']},
  iceberg:{title:'冰山模型',body:['水面之上｜现象一｜现象二','水面之下｜原因一｜原因二｜原因三｜原因四']},
  network:{title:'协作网络',body:['协作网络｜谁在推动这件事','—｜角色一｜角色二｜角色三','—｜协作一｜协作二｜协作三','—｜产出一｜产出二｜产出三']},
  worksheet:{title:'行动清单',body:['任务一｜负责人与时间','任务二｜负责人与时间','任务三｜负责人与时间']},
  tree:{title:'判断分支',body:['需要判断的问题','分支一｜说明','分支二｜说明']},
  roadmap:{title:'发展路径',diagramCenter:'阶段｜周期｜关键动作｜说明｜步骤｜阶段目标｜下一步',body:[
    '现状盘点｜第 1 月｜对齐目标｜明确范围｜访谈｜梳理｜共识｜问题清单',
    '试点验证｜第 2 月｜小范围试行｜收集真实反馈｜设计｜试行｜复盘｜试点记录',
    '流程固化｜第 3 月｜沉淀做法｜形成标准动作｜提炼｜培训｜确认｜操作手册',
    '规模推广｜第 4 月｜复制到更多团队｜跟踪执行质量｜排期｜推广｜抽查｜推广计划',
    '持续迭代｜第 5 月｜复盘数据｜更新下轮目标｜评估｜调整｜固化｜复盘报告',
  ]},
};
const darkPalette = {white:'#F2FAFF',muted:'#CFDEEE',mint:'#79F5D3',ice:'#83DBFF',blue:'#78A9FF',navy:'#08182A'};
const convert = 96;
const glassRadius = 14;
const darkAccents = {blue:'#75A0FF',cyan:'#69DAFC',mint:'#72F0CD',indigo:'#AAABFF'};
const lightPalette = {white:'#182333',muted:'#425167',mint:'#176948',ice:'#17647B',blue:'#234F9E',navy:'#F2F5FA'};
const lightAccents = {blue:'#234F9E',cyan:'#17647B',mint:'#176948',indigo:'#55418E'};
const lineHeight = 1.22;
const iconThemes = [
  [/没完成|卡在|不行动|困难|追问|原因|照见|区分|差距/,'search'],
  [/完成了|完成行动|验收|检查|完成情况/,'check'],
  [/时间|当天|次日|晚总结|持续/,'clock'],
  [/训练|学习|学过|培训|培养/,'book'],
  [/管理者|员工|人才|团队|参与人|推客|用户/,'people'],
  [/业绩|销售|市场|增长|规模化|经营成果/,'trend'],
  [/责任|制度|边界|文化|风险/,'shield'],
  [/协作|组织|合力|能力留存/,'network'],
  [/目标分解|计划|考核|承诺|定果卡/,'plan'],
  [/定果|结果|目标|愿景|成效/,'target'],
  [/协同|阶段|调整|行动|执行|落实|推进|交付|转型|接手/,'route'],
  [/方向|出发|发展方向|企业使命|组织地图/,'compass'],
  [/激发|奖金|奖惩|教练动作|早宣告/,'spark'],
  [/他说|反馈|沟通|讨论|表达|陪跑/,'chat'],
  [/企业|创业|经营|业务/,'briefcase'],
  [/流程|模式|资源|分层/,'layers'],
];

const semanticIcon = label=>iconThemes.find(([pattern])=>pattern.test(label))?.[1];

function peerIcons(entries) {
  const icons = entries.map(([label])=>semanticIcon(label));
  if (!icons.some(Boolean)) return icons;
  return icons.map((icon,index)=>icon || semanticIcon(entries[index][1] || '') || 'layers');
}

const isRecap = page=>page.layout==='recap';

function pageBodyRows(page) {
  if (isRecap(page) && !page.body.includes('\n')) {
    const questions = page.body.match(/[^？?]+[？?]?/gu)?.map(question=>question.trim());
    if (questions?.length===3) return questions;
  }
  return page.body.split('\n');
}

const widthUnits = token=>[...token].reduce((sum,char)=>sum+(/[^\x00-\x7f]/.test(char) ? 1 : /[MW@%]/.test(char) ? .86 : /[\s.,:;ilI]/.test(char) ? .35 : .65),0);

function wrapPanelText(value,width,size,measure=widthUnits) {
  const maxUnits = (width-4)/size;
  return value.split(/[\n\u2028]/).flatMap(paragraph=>{
    const tokens = paragraph.match(/[A-Za-z0-9]+(?:[.\-–][A-Za-z0-9]+)*|./gu) || [];
    const result = [];
    let line = '';
    let used = 0;
    for (const token of tokens) {
      const units = measure(token);
      if (line && used+units>maxUnits && !/^[，。！？、：；）％]/u.test(token)) {
        result.push(line.trimEnd());
        line = '';
        used = 0;
      }
      if (!line && token===' ') continue;
      line += token;
      used += units;
    }
    return [...result,line.trimEnd()];
  }).join('\n');
}

function slideObjects(page,fontMetrics) {
  if (page.layout==='blocks' && page.visual?.vi) return blockObjects(page,wrapPanelText,widthUnits,fontMetrics);
  const objects = [];
  const visual = page.visual || {};
  const flat = visual.style==='flat';
  const palette = {...(flat ? lightPalette : darkPalette),...visual.colors};
  const accents = {...(flat ? lightAccents : darkAccents),...visual.accents};
  const tone = Object.hasOwn(accents,page.tone) ? page.tone : 'blue';
  const accent = accents[tone];
  const shape = (type,x,y,w,h,fill,line=null,rotate=0,opacity=1)=>{
    if (flat && fill && ['roundRect','ellipse','hexagon'].includes(type)) {
      fill = palette.navy;
      opacity = 1;
      if (line) line = visual.border || '#B8C5D7';
    }
    objects.push({type,x,y,w,h,fill,line,rotate,opacity});
  };
  const rect = (x,y,w,h,fill,line=null,opacity=1)=>shape('rect',x,y,w,h,fill,line,0,opacity);
  const circle = (cx,cy,size,fill,line=null,opacity=1)=>shape('ellipse',cx-size/2,cy-size/2,size,size,fill,line,0,opacity);
  const material = (key,x,y,w,h)=>{
    if (flat && !key.startsWith('icon-')) return;
    objects.push({type:'material',key,x,y,w,h});
  };
  const grouped = (id,draw)=>{
    const start = objects.length;
    draw();
    const group = objects.slice(start);
    group.forEach(object=>{ object.elementId = id; object.selectable = false; });
    const base = group.find(object=>object.type!=='material');
    if (base) base.selectable = true;
  };
  const halo = (cx,cy,size,key=tone)=>material('halo-'+key,cx-size/2,cy-size/2,size,size);
  const orb = (cx,cy,size,key=tone,lit=true)=>grouped('orb:'+cx+':'+cy,()=>{
    if (lit) halo(cx,cy,size*1.78,key);
    circle(cx,cy,size,'#10263A',accents[key]);
    material('orb-'+key,cx-size/2+1,cy-size/2+1,size-2,size-2);
  });
  const glyph = (name,cx,cy,size,key=tone)=>{
    if (name) {
      material('icon-'+name+'-'+key,cx-size/2,cy-size/2,size,size);
      Object.assign(objects[objects.length-1],{elementId:'glyph:'+cx+':'+cy,selectable:true});
    }
  };
  const badge = (name,cx,cy,size,key=tone,lit=false)=>grouped('orb:'+cx+':'+cy,()=>{
    orb(cx,cy,size,key,lit);
    if (!name) return;
    circle(cx,cy,size*.81,'#071932',null,.48);
    glyph(name,cx,cy,size*.88,key);
  });
  const glass = (x,y,w,h,key=tone,highlight=false)=>grouped('panel:'+x+':'+y,()=>{
    shape('roundRect',x,y,w,h,'#081A2E',highlight ? accents[key] : '#315775',0,.68);
    material('glass-'+key,x+1,y+1,w-2,h-2);
  });
  const segment = (x1,y1,x2,y2,color='#5680AA',width=1)=>{
    const length = Math.hypot(x2-x1,y2-y1);
    if (length<1) return;
    shape('rect',(x1+x2-length)/2,(y1+y2-width)/2,length,width,color,null,Math.atan2(y2-y1,x2-x1)*180/Math.PI,.66);
  };
  const arrow = (cx,cy,angle=0,key=tone,size=39)=>grouped('arrow:'+cx+':'+cy,()=>{
    shape('chevron',cx-size/2,cy-size*.38,size,size*.76,'#203D70',null,angle,.9);
    shape('chevron',cx-size*.36,cy-size*.29,size*.72,size*.58,accents[key],null,angle,.73);
  });
  const rings = (cx,cy,sizes)=>sizes.forEach((size,index)=>circle(cx,cy,size,null,index===0 ? '#446987' : '#2C4767'));
  const copy = (value,x,y,w,h,size,options={})=>{
    if (!value) return;
    const original = value.replaceAll('\u2028','\n');
    const chars = [...original];
    const splitAt = options.splitFour && /^\p{Script=Han}{4}$/u.test(original) ? 2 : options.wrapAt;
    const display = options.display?.replaceAll('\u2028','\n') ?? (splitAt && !original.includes('\n') && chars.length>splitAt
      ? chars.slice(0,splitAt).join('')+'\n'+chars.slice(splitAt).join('') : original);
    objects.push({type:'text',value:display,original,x,y,w,h,size,color:palette.white,align:'left',face:'body',...options});
  };
  const title = (x,y,w,h,size,options={})=>copy(page.title,x,y,w,h,page.titleSize || size,{
    color:page.titleColor || palette.white,face:'title',...options,edit:{field:'title'},
  });
  const subtitle = (x,y,w,h,size,options={})=>copy(page.body,x,y,w,h,Math.max(page.bodySize || 0,size),{
    color:palette.muted,face:'sub',...options,edit:{field:'body'},
  });
  const central = (value,cx,cy,diameter,size)=>copy(page.diagramCenter ?? value,cx-diameter*.36,cy-diameter*.32,diameter*.72,diameter*.64,size,{
    face:'title',align:'center',valign:'middle',splitFour:true,edit:{field:'diagramCenter'},
  });
  const rows = pageBodyRows(page).map((row,index)=>{
    const divider = row.indexOf('｜');
    return {index,heading:divider<0 ? '' : row.slice(0,divider),detail:divider<0 ? row : row.slice(divider+1),split:divider>=0};
  });
  const rowText = (row,part,x,y,w,h,size,options={})=>copy(row[part],x,y,w,h,size,{
    ...options,edit:{field:'body',row:row.index,part,split:row.split},
  });
  const panelPair = (row,x,y,w,h,{color=accent,headSize=26,textSize=23,align='center',padding=10,gap=6,icon,balancedDetail=false,wrapInset=0}={})=>{
    const gapBeforeIcon = icon ? 10 : 0;
    const iconHeight = icon ? icon.size+gapBeforeIcon : 0;
    const parts = [
      {part:'heading',size:headSize,face:'title',color},
      {part:'detail',size:textSize,face:'body',color:palette.muted},
    ];
    let total = 0;
    do {
      for (const part of parts) {
        const value = row[part.part].replaceAll('\u2028','\n');
        const chars = [...value];
        const half = Math.ceil(chars.length/2);
        const source = part.part==='detail' && balancedDetail && !value.includes('\n') && chars.length>=6
          ? chars.slice(0,half).join('')+'\n'+chars.slice(half).join('') : value;
        part.display = wrapPanelText(source,w-wrapInset,part.size);
        part.lines = part.display.split('\n').length;
        part.height = Math.ceil(part.lines*part.size*lineHeight);
      }
      total = iconHeight+parts[0].height+gap+parts[1].height;
      if (total<=h-2*padding || parts[1].size<=16) break;
      parts[1].size -= 1;
    } while (true);
    let top = y+(h-total)/2;
    if (icon) {
      icon.draw(x+w/2,top+icon.size/2);
      top += iconHeight;
    }
    parts.forEach(part=>{
      rowText(row,part.part,x,top,w,part.height,part.size,{
        display:part.display,autoWrap:true,color:part.color,face:part.face,align,valign:'middle',lineSpacing:lineHeight,
      });
      top += part.height+gap;
    });
  };

  if (page.layout==='cover') {
    const hasPortrait = Boolean(page.portraitKey);
    const textWidth = hasPortrait ? 702 : 1136;
    const heading = page.coverCourse || page.title;
    const headingField = page.coverCourse ? 'coverCourse' : 'title';
    const headingSize = page.titleSize || 70;
    if (hasPortrait) {
      const height = Math.min(620,395/page.portraitRatio);
      const width = height*page.portraitRatio;
      objects.push({
        type:'material',key:page.portraitKey,elementId:'cover-speaker',selectable:true,
        x:815+(395-width)/2,y:720-height,w:width,h:height,
      });
    }
    copy(heading,72,120,textWidth,168,headingSize,{
      display:wrapPanelText(heading,textWidth-headingSize,headingSize),
      autoWrap:true,face:'title',valign:'middle',edit:{field:headingField},
    });
    copy(page.coverEnglish,72,296,textWidth,48,27,{
      color:palette.muted,letterSpacing:1.5,valign:'middle',edit:{field:'coverEnglish'},
    });
    if (page.coverDay) {
      const labelWidth = Math.min(textWidth,Math.max(100,Math.ceil(widthUnits(page.coverDay)*28+34)));
      grouped('panel:cover-day',()=>glass(72,365,labelWidth,53,tone));
      copy(page.coverDay,82,365,labelWidth-20,53,28,{
        face:'title',align:'center',valign:'middle',edit:{field:'coverDay'},
      });
    }
    if (page.coverCourse && page.coverTopicSingleLine) {
      const topic = page.title.replace(/[\n\u2028]+/g,'');
      const topicSize = Math.min(35,Math.floor((textWidth-32)/Math.max(1,widthUnits(topic))));
      copy(topic,72,431,textWidth,105,topicSize,{
        color:page.titleColor || palette.white,face:'title',singleLine:true,valign:'middle',edit:{field:'title'},
      });
    } else if (page.coverCourse) {
      const size = page.titleSize || 42;
      title(72,431,textWidth,105,size,{
        display:wrapPanelText(page.title,textWidth-size,size),autoWrap:true,valign:'middle',
      });
    }
    subtitle(72,page.coverCourse ? 544 : 446,textWidth,122,33,{
      display:wrapPanelText(page.body,textWidth-34,Math.max(page.bodySize || 0,33)),autoWrap:true,
    });
    return objects;
  }

  const isRoadmap = page.layout==='roadmap';
  if (!isRoadmap) segment(74,82,1206,82,'#34587A');
  const badgeFont = 23;
  const badgeTextWidth = Math.max(...page.section.split(/[\n\u2028]/).map(widthUnits))*badgeFont*.91;
  const badgeWidth = Math.max(48,Math.min(320,Math.ceil(badgeTextWidth+24)));
  const badgeText = wrapPanelText(page.section,badgeWidth-18,badgeFont*.91);
  const badgeHeight = Math.max(43,Math.ceil(badgeText.split('\n').length*badgeFont*lineHeight+12));
  if (!isRoadmap && page.section) {
    glass(79,98,badgeWidth,badgeHeight,tone);
    copy(page.section,88,98,badgeWidth-18,badgeHeight,badgeFont,{
      display:badgeText,autoWrap:true,color:accent,face:'sub',align:'center',valign:'middle',edit:{field:'section'},
    });
  }

  if (['hero','recap','question','metric'].includes(page.layout)) {
    const question = page.layout==='question';
    const metric = page.layout==='metric';
    const size = question ? 264 : 312;
    const cy = 338;
    rings(640,cy,[size+138,size+86,size+40]);
    halo(640,cy,675,tone);
    if (question) {
      grouped('orb:640:'+cy,()=>{
        circle(640,cy,size,'#0D2642','#487296',.8);
        material('orb-'+tone,640-size/2,cy-size/2,size,size);
      });
    } else {
      orb(640,cy,size,tone,false);
    }
    glass(171,278,938,181,tone,!question);
    title(194,289,892,159,metric ? 85 : question ? 57 : 61,{align:'center',valign:'middle'});
    if (isRecap(page) && rows.length===3) {
      rows.forEach((row,index)=>{
        const x = 107+index*360;
        const y = 487;
        const key = ['blue','cyan','mint'][index];
        glass(x,y,346,103,key);
        rowText(row,'detail',x+26,y+12,294,79,30,{face:'title',align:'center',valign:'middle',color:accents[key]});
      });
    } else if (page.body) {
      subtitle(116,478,1048,136,38,{color:question ? palette.ice : palette.mint,align:'center'});
    }
    return objects;
  }

  if (!isRoadmap) title(87,Math.max(158,98+badgeHeight+10),1106,100,43);
  const bodySize = page.bodySize || 23;
  const table = pageBodyRows(page).map(row=>row.split('｜'));
  const cell = (row,column,x,y,w,h,size,options={})=>copy(table[row][column] || '',x,y,w,h,size,{
    ...options,edit:{field:'body',row,column},
  });
  const groupLabel = (column,fallback,x,y,w,valign)=>copy(page.diagramCenter?.split('｜')[column] || fallback,x,y,w,36,24,{
    face:'sub',align:'center',valign,color:accent,edit:{field:'diagramCenter',column},
  });

  if (page.layout==='roadmap' && table.length===5) {
    const keys = ['blue','indigo','cyan','blue','mint'];
    const glyphs = ['target','search','people','trend','layers'];
    const labels = page.diagramCenter.split('｜');
    const label = (column,x,y,w,h,size,face,color)=>copy(labels[column],x,y,w,h,size,{
      face,color,align:'center',valign:'middle',edit:{field:'diagramCenter',column},
    });
    const track = [[43,232],[174,225],[418,209],[658,195],[898,174],[1099,156],[1200,118]];
    track.slice(1).forEach(([x,y],index)=>{
      const [previousX,previousY] = track[index];
      segment(previousX,previousY,x,y,'#295985',10);
      segment(previousX,previousY,x,y,'#72D9F2',2);
    });
    shape('triangle',1182,103,36,30,'#7DEBF1','#C3F9FF',69,.95);
    title(335,65,610,61,49,{align:'center',valign:'middle'});
    glass(399,130,482,32,'blue',true);
    label(0,408,130,464,32,22,'title',palette.ice);
    label(5,365,165,550,24,18,'sub',palette.muted);
    table.forEach((row,index)=>{
      const x = 44+index*240;
      const y = [371,356,341,326,309][index];
      const key = keys[index];
      const color = accents[key];
      for (let step=0;step<3;step++) {
        const top = y-130+step*42;
        glass(x+10,top,214,38,key,true);
        cell(index,step+4,x+17,top,200,38,15,{align:'center',valign:'middle'});
      }
      glass(x,y,234,574-y,key,true);
      badge(glyphs[index],x+56,y+28,35,key,index===4);
      cell(index,0,x+84,y+9,133,36,26,{face:'title',color,valign:'middle'});
      shape('roundRect',x+91,y+45,84,20,'#0B2238',color,0,.86);
      cell(index,1,x+95,y+45,76,20,14,{face:'sub',color,align:'center',valign:'middle'});
      segment(x+19,y+70,x+215,y+70,color);
      cell(index,2,x+13,y+73,208,41,16.5,{face:'title',align:'center',valign:'middle'});
      cell(index,3,x+13,y+117,208,36,14,{color:palette.muted,align:'center',valign:'middle'});
      shape('roundRect',x+10,539,214,29,'#103C4A',color,0,.86);
      cell(index,7,x+16,537,202,33,13.5,{face:'title',color,align:'center',valign:'middle'});
      copy('阶段产出',x+14,525,206,13,10.5,{face:'sub',color,align:'center',valign:'middle'});
    });
    segment(52,578,1230,578,'#70DDEA',3);
    segment(46,589,1236,589,'#3596B2',2);
    glass(48,600,1184,69,'mint');
    label(1,61,600,283,69,35,'title',palette.mint);
    [349,643,933].forEach((x,index)=>{
      segment(x,619,x,650,'#70E0C3',1);
      glyph(['trend','people','layers'][index],x+32,635,30,'mint');
      label(index+2,x+46,600,222,69,19,'body',palette.white);
    });
    label(6,345,678,590,27,17,'sub',palette.muted);
  } else if (page.layout==='matrix' && table.length<=6) {
    const icons = peerIcons(table);
    halo(876,451,465,tone);
    glass(295,233,388,395,'blue');
    glass(757,233,436,395,'mint',true);
    groupLabel(0,'当前',314,251,352);
    groupLabel(1,'变化',776,251,397);
    const stride = Math.min(78,332/table.length);
    table.forEach((row,index)=>{
      const y = 293+index*stride;
      const height = stride-5;
      const icon = icons[index];
      badge(icon,106,y+height/2,icon ? 36 : 23,index%2 ? 'blue' : tone);
      cell(index,0,129,y,155,height,24,{face:'title',color:accent,valign:'middle'});
      shape('roundRect',309,y,360,height,'#102742','#38577C',0,.68);
      shape('roundRect',771,y,408,height,'#123838','#437977',0,.72);
      cell(index,1,326,y+4,328,height-8,23,{color:palette.muted,valign:'middle'});
      arrow(719,y+height/2,0,'mint',31);
      cell(index,2,789,y+4,372,height-8,23,{valign:'middle'});
    });
  } else if (page.layout==='swimlane' && table.length===2) {
    const icons = peerIcons(table);
    const stepCenters = [380,473,566];
    const oldColumns = [342,630,919];
    stepCenters.forEach((cy,index)=>groupLabel(index,'阶段 '+(index+1),563,cy-18,154,'middle'));
    table.forEach((row,index)=>{
      const x = index===0 ? 87 : 724;
      const key = index===0 ? 'blue' : 'mint';
      const oldY = 294+index*161;
      const oldAxis = oldY+143/2;
      grouped('panel:88:'+oldY,()=>glass(x,240,469,389,key,true));
      grouped('orb:130:'+oldAxis,()=>badge(icons[index],x+56,290,48,key));
      cell(index,0,x+91,259,333,62,31,{color:accents[key],face:'title',align:'center',valign:'middle'});
      stepCenters.forEach((cy,column)=>{
        const oldCell = 'roundRect:'+oldColumns[column]+':'+(oldAxis-44)+':239:88:0';
        grouped(oldCell,()=>shape('roundRect',x+26,cy-34,417,68,'#091F33',accents[key],0,.8));
        const detailSize = page.bodySize || 24;
        cell(index,column+1,x+44,cy-34,381,68,detailSize,{
          display:wrapPanelText(table[index][column+1] || '',381,detailSize),autoWrap:true,align:'center',valign:'middle',
        });
        if (column<stepCenters.length-1) {
          grouped('arrow:'+(oldColumns[column]+263)+':'+oldAxis,()=>arrow(x+234.5,cy+46.5,90,key,24));
        }
      });
    });
  } else if (page.layout==='network') {
    glass(334,228,612,84,tone,true);
    cell(0,0,360,237,560,34,28,{face:'title',align:'center',valign:'middle'});
    cell(0,1,354,275,572,25,20,{color:palette.muted,align:'center',valign:'middle'});
    segment(640,312,640,340,accent,2);
    segment(266,340,1014,340,accent,2);
    [266,640,1014].forEach((cx,column)=>{
      segment(cx,340,cx,365,accent,2);
      ['cyan','blue','mint'].forEach((key,row)=>{
        const y = 367+row*93;
        glass(cx-153,y,306,63,key,row===0);
        cell(column+1,row,cx-137,y+8,274,47,25,{
          color:row===0 ? accents[key] : palette.white,face:'title',align:'center',valign:'middle',
        });
        if (row<2) arrow(cx,y+78,90,key,22);
      });
    });
  } else if (page.layout==='worksheet') {
    const left = 87;
    const top = 231;
    const width = 1106;
    const rowHeight = 54;
    glass(left,top,width,rowHeight*table.length,tone);
    table.forEach((row,index)=>{
      const y = top+index*rowHeight;
      if (index>0) segment(left+29,y,left+width-29,y,'#44628A',1);
      cell(index,0,left+28,y+3,230,rowHeight-6,25,{face:'title',color:accent,valign:'middle'});
      const detail = row[1] || '';
      cell(index,1,left+279,y+3,791,rowHeight-6,25,{
        display:wrapPanelText(detail,766,25),autoWrap:true,color:palette.white,valign:'middle',
      });
    });
  } else if (page.layout==='iceberg') {
    material('behavior-iceberg',85,192,1110,490);
    cell(0,0,109,301,196,43,27,{face:'title',color:palette.ice,valign:'middle'});
    cell(1,0,109,374,196,43,27,{face:'title',color:palette.mint,valign:'middle'});
    for (const [row, positions] of [[0,[268,311]],[1,[381,425,469,513,557]]]) {
      positions.forEach((top,index)=>{
        cell(row,index+1,496,top,288,38,30,{
          face:'title',align:'center',valign:'middle',color:darkPalette.white,
        });
      });
    }
  } else if (page.layout==='stack' && table.length<=5) {
    const icons = peerIcons(table);
    const height = Math.min(109,391/table.length);
    const start = 239;
    const x = 392;
    halo(353,429,412,tone);
    segment(120,start+(height-8)/2,120,start+(table.length-.5)*height-4,'#598FB2',3);
    table.forEach((row,index)=>{
      const y = start+index*height;
      const final = index===table.length-1;
      const key = final ? 'mint' : index%2 ? 'blue' : tone;
      const count = Math.max(row.length-1,1);
      const width = (774-(count-1)*14)/count;
      const axis = y+(height-8)/2;
      const chipHeight = height-31;
      glass(144,y,1047,height-8,key,final);
      badge(icons[index],120,axis,41,key,final);
      cell(index,0,172,axis-chipHeight/2,210,chipHeight,27,{face:'title',color:accents[key],valign:'middle'});
      for (let column=1;column<=count;column++) {
        const left = x+(column-1)*(width+14);
        shape('roundRect',left,axis-chipHeight/2,width,chipHeight,'#0B2237','#416386',0,.86);
        cell(index,column,left+13,axis-chipHeight/2,width-26,chipHeight,23,{align:'center',valign:'middle'});
      }
      if (!final) arrow(120,y+height-4,90,key,26);
    });
  } else if (page.layout==='tree' && table.length===3) {
    halo(268,425,425,'blue');
    rings(268,425,[296,255,208]);
    orb(268,425,179,'blue',false);
    glass(92,370,350,110,'blue');
    cell(0,0,109,370,316,110,30,{face:'title',align:'center',valign:'middle'});
    const outcomes = [{y:263,key:'mint'},{y:471,key:'cyan'}];
    outcomes.forEach(({y,key},index)=>{
      const row = index+1;
      arrow(488,y+71,index ? 29 : -29,key,59);
      glass(550,y,636,148,key,index===0);
      badge(index===0 ? 'check' : 'search',583,y+38,38,key);
      cell(row,0,611,y+16,514,44,28,{face:'title',color:accents[key],align:'center',valign:'middle'});
      shape('roundRect',581,y+70,248,57,'#0B2235','#4A6B8B',0,.86);
      shape('roundRect',892,y+70,265,57,'#102E40',accents[key],0,.83);
      cell(row,1,593,y+70,224,57,25,{align:'center',valign:'middle'});
      arrow(860,y+98,0,key,38);
      cell(row,2,903,y+70,242,57,25,{align:'center',valign:'middle'});
    });
  } else if (page.layout==='orbit' && [5,7].includes(rows.length)) {
    const cy = 440;
    const radius = 183;
    const points = rows.slice(0,5).map((row,index)=>{
      const angle = (-90+index*72)*Math.PI/180;
      return [640+radius*Math.cos(angle),cy+radius*Math.sin(angle)];
    });
    halo(640,cy,490,tone);
    rings(640,cy,[408,366,302]);
    orb(640,cy,203,'blue',false);
    central(page.section || '核心主题',640,cy,203,35);
    points.forEach(([cx,cy],index)=>{
      const [nx,ny] = points[(index+1)%points.length];
      arrow((cx+nx)/2,(cy+ny)/2,Math.atan2(ny-cy,nx-cx)*180/Math.PI,index===0 ? 'mint' : 'cyan',46);
    });
    rows.slice(0,5).forEach((row,index)=>{
      const [cx,cy] = points[index];
      const nodeTone = index===0 ? 'mint' : 'blue';
      const diameter = index===0 ? 127 : 107;
      orb(cx,cy,diameter,nodeTone,index===0);
      panelPair(row,cx-diameter*.42,cy-diameter/2,diameter*.84,diameter,{
        color:palette.white,headSize:index===0 ? 30 : 26,textSize:page.bodySize || 15,padding:7,gap:3,balancedDetail:true,
      });
    });
    rows.slice(5).forEach((row,index)=>{
      const x = index===0 ? 84 : 922;
      const y = 421;
      const key = index===0 ? 'mint' : 'blue';
      glass(x,y,273,161,key,index===0);
      panelPair(row,x+22,y,229,161,{color:accents[key],headSize:28,textSize:page.bodySize || 21});
    });
  } else if (page.layout==='steps' && rows.length<=5) {
    const width = 224;
    const centers = rows.map((row,index)=>78+(index+.5)*1124/rows.length);
    glass(80,282,1120,315,tone);
    centers.forEach((cx,index)=>{
      if (index<centers.length-1) arrow((cx+centers[index+1])/2,386,0,index===centers.length-2 ? 'mint' : tone,51);
    });
    rows.forEach((row,index)=>{
      const cx = centers[index];
      const final = index===rows.length-1;
      const key = final ? 'mint' : index%2===0 ? 'blue' : tone;
      const size = final ? 140 : 109;
      orb(cx,386,size,key,final);
      rowText(row,'heading',cx-size*.39,386-size*.34,size*.78,size*.68,final ? 29 : 24,{
        face:'title',color:palette.white,align:'center',valign:'middle',splitFour:true,
      });
      rowText(row,'detail',cx-width/2+17,472,width-34,98,page.bodySize || 22,{color:palette.muted,align:'center',valign:'middle'});
    });
  } else if (page.layout==='loop' && rows.length===4) {
    const axis = 640;
    const nodeY = 258;
    const cardY = 326;
    const cardWidth = 346;
    const cardHeight = 204;
    const centers = [261,axis,1019];
    const oldCards = ['panel:775:245','panel:864:459','panel:94:459'];
    const oldIcons = ['orb:640:306.5','orb:842:520.5','orb:438:520.5'];
    halo(axis,nodeY,188,'cyan');
    rings(axis,nodeY,[118,103]);
    grouped('orb:640:433',()=>orb(axis,nodeY,88,'cyan',false));
    central('行动训练',axis,nodeY,88,23);

    const returnY = 557;
    const cardBottom = cardY+cardHeight;
    const linkColor = '#69B8CC';
    segment(centers[0],cardBottom,centers[0],returnY,linkColor,2);
    segment(centers[0],returnY,axis-20,returnY,linkColor,2);
    segment(axis+20,returnY,centers[2],returnY,linkColor,2);
    segment(centers[2],returnY,centers[2],cardBottom,linkColor,2);
    grouped('arrow:640:589',()=>arrow(axis,returnY,180,'cyan',31));
    grouped('arrow:741:407',()=>arrow((centers[0]+axis)/2,cardY+cardHeight/2,0,'cyan',25));
    grouped('arrow:516:402',()=>arrow((axis+centers[2])/2,cardY+cardHeight/2,0,'cyan',25));

    rows.slice(0,3).forEach((row,index)=>{
      const cx = centers[index];
      const x = cx-cardWidth/2;
      const key = index===1 ? 'blue' : 'cyan';
      grouped(oldCards[index],()=>glass(x,cardY,cardWidth,cardHeight,key));
      grouped(oldIcons[index],()=>badge(['chat','clock','route'][index],cx,cardY+41,42,key));
      rowText(row,'heading',x+20,cardY+70,cardWidth-40,36,27,{
        color:accents[key],face:'title',align:'center',valign:'middle',
      });
      const textWidth = cardWidth-48;
      const size = page.bodySize || 22;
      rowText(row,'detail',x+24,cardY+111,textWidth,82,size,{
        display:wrapPanelText(row.detail,textWidth-size,size),autoWrap:true,
        color:palette.muted,align:'center',valign:'middle',lineSpacing:lineHeight,
      });
    });
    grouped('panel:301:619',()=>glass(324,588,632,90,'mint',true));
    panelPair(rows[3],346,588,588,90,{color:palette.mint,headSize:25,textSize:23,gap:4});
  } else if (page.layout==='compare' && rows.length===2) {
    halo(640,425,453,tone);
    rings(640,425,[244,194]);
    orb(640,425,150,tone,false);
    central(page.section,640,425,150,25);
    rows.forEach((row,index)=>{
      const x = index===0 ? 86 : 784;
      const key = index===0 ? 'blue' : 'mint';
      glass(x,309,410,254,key,index===1);
      panelPair(row,x+26,309,358,254,{
        color:accents[key],headSize:28,textSize:page.bodySize || 22,gap:9,
        icon:{size:51,draw:(cx,cy)=>{
          shape('hexagon',cx-26.5,cy-25.5,53,51,'#244D70',accents[key],0,.94);
          badge(semanticIcon(row.heading) || (index===0 ? 'target' : 'network'),cx,cy,37,key);
        }},
      });
      shape('triangle',index===0 ? 514 : 731,409,34,32,accents[key],null,index===0 ? -90 : 90,.76);
    });
  } else if (rows.length===3 && ['list','cards','case'].includes(page.layout)) {
    const stacked = page.layout==='list';
    const sequence = page.layout==='case';
    const icons = stacked ? ['search','plan','clock'] : peerIcons(rows.map(row=>[row.heading,row.detail]));
    const oldPanels = [[87,279],[87,464],[819,357]];
    const panelHeight = sequence ? 150 : 125;
    const centerText = page.diagramCenter ?? page.section;
    const centerSize = 25;
    grouped('orb:640:431',()=>glass(469,239,342,45,tone,true));
    copy(centerText,483,239,314,45,centerSize,{
      face:'sub',color:accent,align:'center',valign:'middle',edit:{field:'diagramCenter'},
    });
    rows.forEach((row,index)=>{
      const x = stacked ? 174 : 87+index*379;
      const y = stacked ? 306+index*106 : 324;
      const w = stacked ? 932 : 348;
      const h = stacked ? 87 : 268;
      const key = ['blue',tone==='blue' ? 'cyan' : tone,'mint'][index];
      const [oldX,oldY] = oldPanels[index];
      grouped('panel:'+oldX+':'+oldY,()=>glass(x,y,w,h,key,sequence && index===2));
      const iconSize = stacked ? 43 : 55;
      const drawIcon = (cx,cy)=>grouped('orb:'+(index===2 ? oldX : oldX+374)+':'+(oldY+panelHeight/2),
        ()=>badge(icons[index],cx,cy,iconSize,key));
      if (stacked) drawIcon(x+58,y+h/2);
      const inset = stacked ? 106 : 22;
      const textWidth = w-inset-(stacked ? 38 : 22);
      if (row.split) {
        panelPair(row,x+inset,y,textWidth,h,{
          color:accents[key],headSize:29,textSize:page.bodySize || 24,gap:9,wrapInset:24,
          icon:!stacked && icons[index] ? {size:iconSize,draw:drawIcon} : undefined,
        });
      } else {
        const copySize = page.bodySize || 31;
        const iconOffset = !stacked && icons[index] ? 68 : 0;
        if (iconOffset) drawIcon(x+w/2,y+77);
        rowText(row,'detail',x+inset,y+iconOffset,textWidth,h-iconOffset,copySize,{
          display:wrapPanelText(row.detail,textWidth,copySize),autoWrap:true,
          color:palette.white,align:'center',valign:'middle',
        });
      }
      if (sequence && index<2) arrow(x+w+15.5,y+h/2,0,key,25);
    });
  } else {
    const cy = 431;
    const leftCount = Math.ceil(rows.length/2);
    const rightCount = rows.length-leftCount;
    const band = count=>count===1 ? [357] : count===2 ? [279,464] : [246,389,532];
    const positions = [...band(leftCount).slice(0,leftCount).map(y=>[87,y,true]),...band(rightCount).slice(0,rightCount).map(y=>[819,y,false])];
    const isCase = page.layout==='case';
    const isList = page.layout==='list';
    const panelHeight = isCase && rows.length<=3 ? 150 : 125;
    const icons = peerIcons(rows.slice(0,6).map(row=>[row.heading,row.detail]));
    halo(640,cy,510,tone);
    rings(640,cy,[377,324,282]);
    rows.slice(0,6).forEach((row,index)=>{
      const [x,y,left] = positions[index];
      const linkX = left ? x+374 : x;
      const linkY = y+panelHeight/2;
      const joint = left ? 510 : 772;
      segment(left ? 545 : 735,cy,joint,linkY,accent,2);
      segment(joint,linkY,linkX,linkY,accent,2);
    });
    orb(640,cy,208,tone,false);
    central(page.section,640,cy,208,32);
    rows.slice(0,6).forEach((row,index)=>{
      const [x,y,left] = positions[index];
      const key = index%2===0 ? tone : 'blue';
      glass(x,y,374,panelHeight,key);
      const icon = icons[index];
      badge(icon,left ? x+374 : x,y+panelHeight/2,icon ? 36 : 26,key);
      if (row.split) {
        panelPair(row,x+25,y,324,panelHeight,{color:accents[key],textSize:bodySize,align:isList ? 'left' : 'center'});
      } else {
        rowText(row,'detail',x+25,y+10,324,panelHeight-20,29,{color:palette.muted,align:isList ? 'left' : 'center',valign:'middle'});
      }
    });
  }
  return objects;
}

function elementId(object) {
  if (object.layoutId) return object.layoutId;
  if (object.edit) {
    const {field,row,column,part,block,item} = object.edit;
    if (field==='blocks') return ['text',field,block,item,part].join(':');
    return ['text',field,row,column,part].join(':');
  }
  if (object.elementId) return object.elementId;
  if (object.type!=='material' && object.type!=='text' && object.selectable!==false) {
    return [object.type,object.x,object.y,object.w,object.h,object.rotate].join(':');
  }
}

function visibleObjects(page,fontMetrics) {
  const hidden = new Set(page.hiddenElements || []);
  const detachedGroups = Object.entries(page.detachedGroups || {});
  const detachedParents = new Map(detachedGroups.flatMap(([id,group])=>group.members.map(member=>[member,id])));
  const frozenWidths = Object.assign({},...detachedGroups.map(([,group])=>group.textWidths));
  const objects = slideObjects(page,fontMetrics).filter(object=>!hidden.has(elementId(object)) || detachedParents.has(elementId(object)));
  const bases = new Map(objects.filter(object=>object.selectable!==false && elementId(object)).map(object=>[elementId(object),object]));
  const frames = [...bases].filter(([,object])=>object.type==='roundRect' || (object.type==='ellipse' && object.elementId?.startsWith('orb:')))
    .sort(([,left],[,right])=>left.w*left.h-right.w*right.h);
  const parent = object=>frames.find(([,frame])=>{
    if (frame.w*frame.h<=object.w*object.h && object.type!=='text') return false;
    const pointOnly = object.type==='ellipse' && object.w<=64 && object.elementId?.startsWith('orb:');
    const padX = pointOnly ? object.w/2 : 0;
    const padY = pointOnly ? object.h/2 : 0;
    return object!==frame && object.x+padX>=frame.x-2 && object.y+padY>=frame.y-2
      && object.x+object.w-padX<=frame.x+frame.w+2 && object.y+object.h-padY<=frame.y+frame.h+2;
  });
  const findGroup = (id,object)=>{
    if (detachedParents.has(id)) return detachedParents.get(id);
    if (!(object.type==='text' || object.type==='roundRect' || object.elementId?.startsWith('orb:') || object.elementId?.startsWith('glyph:'))) return id;
    const container = parent(object);
    return container ? findGroup(...container) : id;
  };
  const groups = new Map([...bases].map(([id,object])=>[id,findGroup(id,object)]));
  const fittedPanels = new Map();
  for (const [id,object] of bases) {
    const width = detachedParents.has(id) ? frozenWidths[id] : page.textWidths?.[id];
    const groupId = groups.get(id);
    const frame = bases.get(groupId);
    if (object.type!=='text' || !width || width<=object.w || frame?.type!=='roundRect') continue;
    const anchor = object.align==='center' ? .5 : object.align==='right' ? 1 : 0;
    const left = Math.min(Math.max(8,object.x+(object.w-width)*anchor),1272-width);
    const current = fittedPanels.get(groupId) || {left:frame.x,right:frame.x+frame.w};
    fittedPanels.set(groupId,{left:Math.max(0,Math.min(current.left,left-10)),right:Math.min(1280,Math.max(current.right,left+width+10))});
  }
  const fitPanel = (object,id)=>{
    const limits = fittedPanels.get(id);
    if (!limits) return object;
    const inset = object.key?.startsWith('glass-') ? 1 : 0;
    return {...object,x:limits.left+inset,w:limits.right-limits.left-2*inset};
  };
  const moveObject = (object,base,transform,keepGlassInset=true)=>{
    if (!transform || !base) return object;
    const {dx=0,dy=0,sx=1,sy=1} = transform;
    const next = {
      ...object,
      x:base.x+(object.x-base.x)*sx+dx,
      y:base.y+(object.y-base.y)*sy+dy,
      w:object.w*sx,h:object.h*sy,
    };
    if (keepGlassInset && object.key?.startsWith('glass-') && elementId(base)===elementId(object)) {
      next.x = base.x+dx+1;
      next.y = base.y+dy+1;
      next.w = base.w*sx-2;
      next.h = base.h*sy-2;
    }
    if (object.type==='text') {
      next.size = object.size*sx;
      if (object.letterSpacing) next.letterSpacing = object.letterSpacing*sx;
      next.textScale = (object.textScale || 1)*sx;
    }
    return next;
  };
  const movedBases = new Map([...bases].map(([id,object])=>{
    const fitted = fitPanel(object,id);
    return [id,moveObject(fitted,fitted,page.elementTransforms?.[id])];
  }));
  const rendered = objects.filter(object=>!hidden.has(elementId(object))).map(object=>{
    const id = elementId(object);
    if (!id) return object;
    const groupId = groups.get(id) || id;
    const detached = detachedParents.has(id);
    let next = {...fitPanel(object,id),layoutId:id,groupId:detached ? id : groupId,detached};
    const textWidth = object.singleLine ? undefined : page.textWidths?.[id];
    if (object.type==='text' && textWidth) {
      const anchor = object.align==='center' ? .5 : object.align==='right' ? 1 : 0;
      const height = Math.max(object.h,object.original.split('\n').length*object.size*lineHeight+2);
      next = {...next,value:object.original,x:object.x+(object.w-textWidth)*anchor,w:textWidth,h:height,
        y:object.y+(object.h-height)*(object.valign==='middle' ? .5 : 0)};
    }
    next = moveObject(next,bases.has(id) ? fitPanel(bases.get(id),id) : undefined,page.elementTransforms?.[id]);
    next = moveObject(next,movedBases.get(groupId),page.groupTransforms?.[groupId]);
    if (detached) next = moveObject(next,next,page.detachedTransforms?.[id],false);
    if (object.type==='text' && textWidth) {
      next.w = Math.min(next.w,1264);
      next.x = Math.min(Math.max(8,next.x),1272-next.w);
    }
    return next;
  });
  const origin = {x:0,y:0};
  const manualGroups = new Map(Object.entries(page.manualGroups || {}).flatMap(([group,members])=>members.map(id=>[id,group])));
  const pasted = (page.pastedObjects || []).filter(object=>!hidden.has(elementId(object))).map(object=>{
    const id = elementId(object);
    const width = page.textWidths?.[id];
    const sized = object.type==='text' && width ? {...object,w:Math.max(object.w,width)} : object;
    return {...moveObject(sized,sized,page.detachedTransforms?.[id],false),groupId:id,detached:true};
  });
  return [...rendered,...pasted].map(object=>{
    const id = elementId(object);
    if (!id) return object;
    const positioned = moveObject(object,origin,page.independentTransforms?.[id]);
    const groupId = manualGroups.get(id);
    return groupId ? {...moveObject(positioned,origin,page.manualTransforms?.[groupId]),groupId} : positioned;
  });
}

function safeDeckName(title) {
  const safe = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').trim().replace(/[. ]+$/,'');
  const short = [...safe].slice(0,60).join('').replace(/[. ]+$/,'');
  return short || '课件';
}

function makePresentation(PptxGenJS,pages,background,materials,{title,author,fontRoles,fontMetrics}) {
  const faces = Object.fromEntries(Object.entries(fontRoles).map(([role,font])=>[role,font.typeface]));
  const deck = new PptxGenJS();
  deck.defineLayout({name:'ECT',width:1280/convert,height:720/convert});
  deck.layout = 'ECT';
  deck.title = title;
  if (author) deck.author = author;
  deck.lang = 'zh-CN';
  deck.theme = {headFontFace:faces.title,bodyFontFace:faces.body,lang:'zh-CN'};
  deck.defineSlideMaster({title:'ECT',background:{data:background},objects:[]});
  for (const [index,entry] of pages.entries()) {
    const page = entry.layout==='blocks' ? {...entry,pageNumber:String(index+1)} : entry;
    const slide = deck.addSlide(page.background ? {} : {masterName:'ECT'});
    if (page.background) slide.background = {data:page.background};
    for (const object of visibleObjects(page,fontMetrics)) {
      const {x,y,w,h} = Object.fromEntries(['x','y','w','h'].map(key=>[key,object[key]/convert]));
      if (object.type==='material') {
        const altText = object.key.startsWith('portrait-') ? '主讲人照片' : object.key.startsWith('glass-') ? '玻璃面板材质' : object.key.startsWith('icon-') ? '独立图标' : '独立材质叠层';
        slide.addImage({data:materials[object.key],x,y,w,h,altText});
      } else if (object.type!=='text') {
        slide.addShape(deck.ShapeType[object.type],{
          x,y,w,h,rotate:((object.rotate || 0)+360)%360,rectRadius:glassRadius/convert,
          fill:object.fill ? {color:object.fill.slice(1),transparency:Math.round(100*(1-object.opacity))} : {color:'000000',transparency:100},
          line:object.line ? {color:object.line.slice(1),width:0.7} : {type:'none'},
        });
      } else if (object.value) {
        slide.addText(object.value,{x,y,w,h,fontFace:faces[object.face],fontSize:object.size*.75,color:object.color.slice(1),bold:object.face==='title',italic:object.face==='sub' && fontRoles.sub.style==='italic',align:object.align,margin:0,valign:object.valign || 'top',lineSpacingMultiple:object.lineSpacing,charSpacing:object.letterSpacing && object.letterSpacing*.75,fit:'shrink',lang:'zh-CN'});
      }
    }
    slide.addNotes(page.notes ? [page.notes] : []);
  }
  return deck;
}

const {blockObjects} = require('./block-layout.cjs');

module.exports = {slideObjects,makePresentation,layouts,layoutSamples,lightAccents,glassRadius,safeDeckName};
