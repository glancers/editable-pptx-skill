const {readFileSync} = require('node:fs');

function fontWidths(path) {
  const font = readFileSync(path);
  const tables = {};
  for (let i=0;i<font.readUInt16BE(4);i++) {
    const offset = 12+i*16;
    tables[font.toString('ascii',offset,offset+4)] = font.readUInt32BE(offset+8);
  }
  const upem = font.readUInt16BE(tables.head+18);
  const metricCount = font.readUInt16BE(tables.hhea+34);
  const advance = glyph=>font.readUInt16BE(tables.hmtx+4*Math.min(glyph,metricCount-1));
  const cmapTables = Array.from({length:font.readUInt16BE(tables.cmap+2)},(_,i)=>{
    const record = tables.cmap+4+i*8;
    return {platform:font.readUInt16BE(record),offset:tables.cmap+font.readUInt32BE(record+4)};
  }).filter(record=>record.platform===0 || record.platform===3);
  const offset12 = cmapTables.find(({offset})=>font.readUInt16BE(offset)===12)?.offset;
  const offset4 = cmapTables.find(({offset})=>font.readUInt16BE(offset)===4)?.offset;
  const widths = {};
  const add = (code,glyph)=>{
    if (glyph) widths[code] = Math.round(advance(glyph)/upem*1000)/1000;
  };
  if (offset12!==undefined) {
    const groups = font.readUInt32BE(offset12+12);
    for (let i=0;i<groups;i++) {
      const group = offset12+16+i*12;
      const start = font.readUInt32BE(group), end = font.readUInt32BE(group+4);
      const glyph = font.readUInt32BE(group+8);
      for (let code=start;code<=end;code++) add(code,glyph+code-start);
    }
  } else if (offset4!==undefined) {
    const count = font.readUInt16BE(offset4+6)/2;
    const ends = offset4+14, starts = ends+2*count+2, deltas = starts+2*count, offsets = deltas+2*count;
    for (let i=0;i<count;i++) {
      const start = font.readUInt16BE(starts+2*i), end = font.readUInt16BE(ends+2*i);
      const delta = font.readInt16BE(deltas+2*i), offset = font.readUInt16BE(offsets+2*i);
      for (let code=start;code<=end && code<0xffff;code++) {
        const glyph = offset ? font.readUInt16BE(offsets+2*i+offset+2*(code-start)) : code;
        add(code,glyph ? (glyph+delta)&0xffff : 0);
      }
    }
  }
  return widths;
}

module.exports = {fontWidths};
