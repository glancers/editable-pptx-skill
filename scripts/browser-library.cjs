const {readFileSync} = require('node:fs');
const {createRequire,isBuiltin} = require('node:module');
const {join,dirname} = require('node:path');

function browserLibrary(requireRuntime) {
  const modules = new Map();
  function addModule(path) {
    if (modules.has(path)) return modules.get(path).index;
    const requireHere = createRequire(path);
    const record = {index:modules.size,dependencies:{},content:readFileSync(path,'utf8')};
    modules.set(path,record);
    for (const match of record.content.matchAll(/\brequire\((['"])([^'"]+)\1\)/g)) {
      const name = match[2];
      if (name==='sizeof' || name==='package.json' || isBuiltin(name)) continue;
      const target = name==='readable-stream' ? join(dirname(requireRuntime.resolve('jszip')),'readable-stream-browser.js') : requireHere.resolve(name);
      record.dependencies[name] = addModule(target);
    }
    return record.index;
  }
  const generator = addModule(requireRuntime.resolve('pptxgenjs'));
  const zip = addModule(requireRuntime.resolve('jszip'));
  const entries = [...modules.values()].map(record=>'[function(require,module,exports){\n'+record.content+'\n},'+JSON.stringify(record.dependencies)+']');
  return 'const {PptxGenJS,PptxZip} = (()=>{const modules=['+entries.join(',\n')+'];const cache={};function get(index){if(cache[index])return cache[index].exports;const [load,deps]=modules[index];const module=cache[index]={exports:{}};load.call(window,name=>deps[name]===undefined?null:get(deps[name]),module,module.exports);return module.exports;}return {PptxGenJS:get('+generator+'),PptxZip:get('+zip+')};})();';
}

module.exports = {browserLibrary};
