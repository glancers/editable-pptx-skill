function roundedGlass(xml,radius) {
  return xml.replace(/<p:pic>[\s\S]*?<\/p:pic>/g,picture=>{
    if (!picture.includes('descr="玻璃面板材质"')) return picture;
    const extent = picture.match(/<a:ext cx="(\d+)" cy="(\d+)"\s*\/>/);
    if (!extent) return picture;
    const adjustment = Math.round((radius-1)*9525*100000/Math.min(Number(extent[1]),Number(extent[2])));
    return picture.replace('<a:prstGeom prst="rect"><a:avLst/></a:prstGeom>',
      '<a:prstGeom prst="roundRect"><a:avLst><a:gd name="adj" fmla="val '+adjustment+'"/></a:avLst></a:prstGeom>');
  });
}

const fontAttribute = value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');

async function packagePresentation(deck,Zip,fonts,licenses,outputType,radius) {
  const archive = await Zip.loadAsync(await deck.write({outputType:'arraybuffer'}));
  const mainPath = 'ppt/presentation.xml';
  const relPath = 'ppt/_rels/presentation.xml.rels';
  const typesPath = '[Content_Types].xml';
  let [presentation,relationships,types] = await Promise.all([mainPath,relPath,typesPath].map(path=>archive.file(path).async('string')));
  const slidePaths = Object.keys(archive.files).filter(path=>/^ppt\/slides\/slide\d+\.xml$/.test(path));
  const used = new Set();
  await Promise.all(slidePaths.map(async path=>{
    const slide = await archive.file(path).async('string');
    for (const match of slide.matchAll(/<a:(?:latin|ea) typeface="([^"]+)"/g)) used.add(match[1]);
    archive.file(path,roundedGlass(slide,radius));
  }));
  const addDefault = (extension,type)=>{
    if (!types.includes('Extension="'+extension+'"')) types = types.replace('</Types>','<Default Extension="'+extension+'" ContentType="'+type+'"/></Types>');
  };
  let nextId = Math.max(0,...Array.from(relationships.matchAll(/\bId="rId(\d+)"/g),match=>Number(match[1])))+1;
  const embedded = new Map();
  fonts.filter(font=>used.has(fontAttribute(font.typeface))).forEach((font,index)=>{
    const file = 'fonts/font'+(index+1)+'.fntdata';
    const id = 'rId'+nextId++;
    archive.file('ppt/'+file,font.data,{base64:true});
    const relationship = '<Relationship Id="'+id+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="'+file+'"/>';
    relationships = relationships.replace('</Relationships>',relationship+'</Relationships>');
    const variants = embedded.get(font.typeface) || {};
    variants[font.style] = '<p:'+font.style+' r:id="'+id+'"/>';
    embedded.set(font.typeface,variants);
  });
  if (embedded.size) {
    const families = [...embedded].map(([family,variants])=>'<p:embeddedFont><p:font typeface="'+fontAttribute(family)+'"/>'+
      ['regular','bold','italic','boldItalic'].map(style=>variants[style] || '').join('')+'</p:embeddedFont>');
    presentation = presentation.replace(/<p:presentation\b([^>]*)>/,(tag,attributes)=>
      '<p:presentation'+attributes.replace(/\s+(?:embedTrueTypeFonts|saveSubsetFonts)="[^"]*"/g,'')+' embedTrueTypeFonts="1" saveSubsetFonts="0">');
    presentation = presentation.replace('<p:defaultTextStyle>','<p:embeddedFontLst>'+families.join('')+'</p:embeddedFontLst><p:defaultTextStyle>');
    addDefault('fntdata','application/x-fontdata');
    addDefault('txt','text/plain');
    archive.file('docProps/FontLicenses.txt',licenses);
  }
  archive.file(mainPath,presentation);
  archive.file(relPath,relationships);
  archive.file(typesPath,types);
  return archive.generateAsync({type:outputType,compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
}

module.exports = {packagePresentation};
