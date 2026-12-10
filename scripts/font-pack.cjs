const {readFileSync} = require('node:fs');

function eotFont(path) {
  const font = readFileSync(path);
  const tables = new Map();
  for (let index=0;index<font.readUInt16BE(4);index++) {
    const entry = 12+index*16;
    const start = font.readUInt32BE(entry+8);
    tables.set(font.toString('ascii',entry,entry+4),font.subarray(start,start+font.readUInt32BE(entry+12)));
  }
  const metrics = tables.get('OS/2');
  const name = tables.get('name');
  const head = tables.get('head');
  if (!metrics || !name || !head || tables.has('fvar')) throw Error('需要可嵌入的静态字体：'+path);
  const permissions = metrics.readUInt16BE(8);
  const embeddingLevel = permissions & 0x000f;
  if ((embeddingLevel!==0 && !(embeddingLevel&8)) || (permissions&0x0200)) throw Error('字体不允许可编辑嵌入：'+path);

  const nameBase = name.readUInt16BE(4);
  const names = new Map();
  for (let index=0;index<name.readUInt16BE(2);index++) {
    const entry = 6+12*index;
    const platform = name.readUInt16BE(entry);
    if (platform!==3 && platform!==0) continue;
    const id = name.readUInt16BE(entry+6);
    const start = nameBase+name.readUInt16BE(entry+10);
    if (!names.has(id) || name.readUInt16BE(entry+4)===0x0409) {
      names.set(id,Buffer.from(name.subarray(start,start+name.readUInt16BE(entry+8))).swap16());
    }
  }
  const header = Buffer.alloc(80);
  header.writeUInt32LE(font.length,4);
  header.writeUInt32LE(0x00020001,8);
  metrics.copy(header,16,32,42);
  header[26] = 1;
  header[27] = metrics.readUInt16BE(62)&1;
  header.writeUInt32LE(metrics.readUInt16BE(4),28);
  header.writeUInt16LE(permissions,32);
  header.writeUInt16LE(0x504c,34);
  for (let index=0;index<4;index++) header.writeUInt32LE(metrics.readUInt32BE(42+index*4),36+index*4);
  if (metrics.length>=86) {
    header.writeUInt32LE(metrics.readUInt32BE(78),52);
    header.writeUInt32LE(metrics.readUInt32BE(82),56);
  }
  header.writeUInt32LE(head.readUInt32BE(8),60);
  const entries = [1,2,5,4].map(id=>{
    const value = names.get(id);
    if (!value) throw Error('字体缺少必要名称：'+path);
    const part = Buffer.alloc(4);
    part.writeUInt16LE(value.length,2);
    return Buffer.concat([part,value]);
  });
  const embedded = Buffer.concat([header,...entries,Buffer.alloc(4),font]);
  embedded.writeUInt32LE(embedded.length,0);
  return {data:embedded.toString('base64'),typeface:names.get(1).toString('utf16le')};
}

module.exports = {eotFont};
