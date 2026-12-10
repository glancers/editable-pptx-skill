const colors = {
  blue:[52,120,254], cyan:[30,212,247], mint:[31,229,173], indigo:[126,103,255],
};

const clamp = value=>Math.max(0,Math.min(1,value));

function makeMaterials(PNG) {
  const result = {};
  function make(key,width,height,paint) {
    const picture = new PNG({width,height});
    for (let row=0;row<height;row++) {
      for (let column=0;column<width;column++) {
        paint(picture.data,(row*width+column)*4,column/(width-1),row/(height-1));
      }
    }
    result[key] = 'data:image/png;base64,'+PNG.sync.write(picture).toString('base64');
  }
  const rgba = (buffer,offset,color,alpha)=>{
    buffer[offset] = color[0];
    buffer[offset+1] = color[1];
    buffer[offset+2] = color[2];
    buffer[offset+3] = Math.round(255*clamp(alpha));
  };
  for (const [key,color] of Object.entries(colors)) {
    make('halo-'+key,192,192,(buffer,offset,x,y)=>{
      const radius = Math.hypot(2*x-1,2*y-1);
      rgba(buffer,offset,color,0.55*Math.max(0,1-radius*radius)**3);
    });
    make('orb-'+key,256,256,(buffer,offset,x,y)=>{
      const nx = (x-.5)*2;
      const ny = (y-.5)*2;
      const radius = Math.hypot(nx,ny);
      if (radius>=1) return;
      const z = Math.sqrt(1-radius*radius);
      const diffuse = clamp(z*.55-nx*.47-ny*.67);
      const edge = (1-z)**2.4;
      const reflection = Math.exp(-((nx-.19)**2/.31+(ny-.73)**2/.078));
      const rgb = color.map((channel,index)=>(index===2 ? 22 : 11)+channel*(.14+.47*diffuse+.24*edge+.22*reflection));
      rgba(buffer,offset,rgb,clamp((1-radius)*115)*(.77+.20*diffuse+.12*edge));
    });
    make('glass-'+key,384,144,(buffer,offset,x,y)=>{
      const stream = Math.exp(-((y-.28-.18*Math.sin(x*4.2))**2)/.022);
      const highlight = Math.exp(-y*12)*(.28+.32*(1-x));
      const dust = Math.sin(x*1689+y*2993)*.007;
      const rgb = color.map((channel,index)=>Math.min(255,(index===2 ? 23 : 9)+channel*(.20+.25*stream)+highlight*84));
      rgba(buffer,offset,rgb,.48+.23*stream+.19*highlight+dust);
    });
  }
  return result;
}

module.exports = {makeMaterials};
