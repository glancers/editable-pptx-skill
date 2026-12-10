const paths = {
  target:'M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2Zm0 3a7 7 0 1 1-7 7 7 7 0 0 1 7-7Zm0 3a4 4 0 1 0 4 4 4 4 0 0 0-4-4Zm0 2.4a1.6 1.6 0 1 1-1.6 1.6 1.6 1.6 0 0 1 1.6-1.6Z',
  shield:'M12 2 3.5 5.3v6.3c0 4.7 3.2 8.4 8.5 10.4 5.3-2 8.5-5.7 8.5-10.4V5.3L12 2Zm-1.2 14.1-3.4-3.4 1.5-1.5 1.9 1.9 4.3-4.3 1.5 1.5-5.8 5.8Z',
  network:'M12 2a3.4 3.4 0 0 1 1.2 6.6v2.2h3.4a2.4 2.4 0 0 1 2.4 2.4v2.2a3.4 3.4 0 1 1-2.4 0v-2.1H7.4v2.1a3.4 3.4 0 1 1-2.4 0v-2.2a2.4 2.4 0 0 1 2.4-2.4h3.4V8.6A3.4 3.4 0 0 1 12 2Z',
  people:'M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm7.3 1.1a3.5 3.5 0 1 1 .1 6.8 5.8 5.8 0 0 0-.1-6.8ZM2 18.3a5.8 5.8 0 0 1 5.8-5.8h2.4a5.8 5.8 0 0 1 5.8 5.8V21H2v-2.7Zm14.6-5.6H18a4.3 4.3 0 0 1 4 4.3v4h-4.3v-2.7a7.9 7.9 0 0 0-1.1-5.6Z',
  check:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1.5 15-4-4 1.6-1.6 2.4 2.4 5.5-5.5 1.6 1.6-7.1 7.1Z',
  clock:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm1 4.6h-2.1v6.1l4.4 2.7 1.1-1.8-3.4-2.1V6.6Z',
  trend:'M3 21V3h2.5v15.5H21V21H3ZM7 15.5l4.7-5.4 3.4 2.5 3.4-4.6h-3V5.5H23v7.2h-2.4V9.9l-5 6.4-3.5-2.6-3.2 3.6L7 15.5Z',
  book:'M3 3.5h5.4c1.4 0 2.7.6 3.6 1.6.9-1 2.2-1.6 3.6-1.6H21v15.8h-5.6c-1.2 0-2.4.5-3.4 1.3-1-.8-2.2-1.3-3.4-1.3H3V3.5Zm2.6 3v1.6h4.3V6.5H5.6Zm0 3.4v1.6h4.3V9.9H5.6Zm8.5-3.4v1.6h4.3V6.5h-4.3Zm0 3.4v1.6h4.3V9.9h-4.3Z',
  spark:'M12 1.9 14.5 9l7.6 3-7.6 2.8L12 22.1l-2.6-7.3L2 12l7.4-3 2.6-7.1ZM20 2v2h2v1.6h-2v2h-1.6v-2h-2V4h2V2H20Z',
  compass:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm5.5 4.5-2.7 8.3-8.3 2.7 2.7-8.3 8.3-2.7ZM12 10.6a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
  search:'M10.3 2.7a7.6 7.6 0 1 0 4.2 13.9l5.1 5.1 2.1-2.1-5.1-5.1a7.6 7.6 0 0 0-6.3-11.8Zm0 3a4.6 4.6 0 1 1 0 9.2 4.6 4.6 0 0 1 0-9.2Z',
  layers:'M12 2 2 7.2 12 12.4 22 7.2 12 2Zm-8.5 9.5L2 12.3l10 5.2 10-5.2-1.5-.8-8.5 4.4-8.5-4.4Zm0 5L2 17.3l10 5.2 10-5.2-1.5-.8-8.5 4.4-8.5-4.4Z',
  chat:'M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-6l-5.8 4.1V17H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm1.5 5v1.8h11V8h-11Zm0 3.8v1.8h7v-1.8h-7Z',
  plan:'M8 3h8v2h3.5a1.5 1.5 0 0 1 1.5 1.5v14A1.5 1.5 0 0 1 19.5 22h-15A1.5 1.5 0 0 1 3 20.5v-14A1.5 1.5 0 0 1 4.5 5H8V3Zm1.7 1.8V7h4.6V4.8H9.7Zm-3 6.4v1.7h10.6v-1.7H6.7Zm0 4v1.7h10.6v-1.7H6.7Z',
  route:'M7.3 2.5a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 3.2-2.2h4.3a2.1 2.1 0 0 1 0 4.2H9.2a4.3 4.3 0 1 0 0 8.6h4.2a3.4 3.4 0 1 0 0-2.4H9.2a1.9 1.9 0 1 1 0-3.8h5.6a4.5 4.5 0 0 0 0-9h-4.3a3.4 3.4 0 0 0-3.2-2.2Z',
  briefcase:'M8 3h8a2 2 0 0 1 2 2v2h2a2 2 0 0 1 2 2v3H2V9a2 2 0 0 1 2-2h2V5a2 2 0 0 1 2-2Zm0 2v2h8V5H8Zm-6 9h8.5v1.6h3V14H22v5a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-5Z',
};

const tints = {blue:'#5C9DFF',cyan:'#55D6F2',mint:'#4DEAB5',indigo:'#A0A1FF'};

async function makeIcons(sharp,solidColors) {
  const variants = Object.entries(paths).flatMap(([name,path])=>
    Object.entries(tints).map(async([tone,tint])=>{
      const glyph = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
<defs><linearGradient id="face" x2="0.86" y2="1"><stop stop-color="#fff" stop-opacity=".99"/><stop offset=".52" stop-color="#eafbff" stop-opacity=".94"/><stop offset="1" stop-color="${tint}" stop-opacity=".9"/></linearGradient></defs>
<g transform="translate(4 4)" fill-rule="evenodd"><path d="${path}" fill="#040c26" opacity=".53" transform="translate(0 1.1)"/><path d="${path}" fill="url(#face)"/></g></svg>`;
      const source = solidColors
        ? `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path transform="translate(4 4)" fill="${solidColors[tone]}" fill-rule="evenodd" d="${path}"/></svg>`
        : glyph;
      const png = await sharp(Buffer.from(source),{density:280}).resize(128,128).png().toBuffer();
      return ['icon-'+name+'-'+tone,'data:image/png;base64,'+png.toString('base64')];
    }));
  return Object.fromEntries(await Promise.all(variants));
}

module.exports = {makeIcons};
