const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {mkdtempSync,readFileSync,rmSync,writeFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');
const Zip = require('jszip');

async function verify() {
  const directory = mkdtempSync(join(tmpdir(),'editable-blocks-'));
  let browser;
  try {
    const spec = JSON.parse(readFileSync(join(__dirname,'../examples/block-workshop.json'),'utf8'));
    spec.vi.colors.text = '#090909';
    const fixture = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><circle cx="16" cy="16" r="12" fill="black"/></svg>';
    writeFileSync(join(directory,'fixture.svg'),fixture);
    spec.slides.push({
      role:'content',title:'扩展区块',blocks:[
        {type:'timeline',items:[{title:'周一',text:'发布',icon:'fixture.svg'},{title:'周二',text:'跟进'}]},
        {type:'matrix',columns:2,items:['现状','目标','等待','响应']},
      ],
    });
    spec.slides.push({role:'content',title:'协作关系',blocks:[
      {type:'relation',edges:[[0,1]],items:['店员','顾客']},
      {type:'image',src:'fixture.svg',text:'配图说明'},
    ]});
    const draft = join(directory,'deck.json');
    writeFileSync(draft,JSON.stringify(spec));
    execFileSync(process.execPath,[join(__dirname,'build.cjs'),draft,directory]);
    const html = join(directory,spec.title+'.html');
    assert.ok(readFileSync(html).length<40_000_000);
    const direct = await Zip.loadAsync(readFileSync(join(directory,spec.title+'.pptx')));
    const cover = await direct.file('ppt/slides/slide1.xml').async('string');
    assert.match(cover,/<a:t>服务从第一次回应开始<\/a:t>/);
    assert.match(cover,/val="FFFFFF"/);
    assert.equal(Object.keys(direct.files).filter(key=>/^ppt\/fonts\/font\d+\.fntdata$/.test(key)).length,2);
    const executablePath = process.argv[2];
    browser = await chromium.launch(executablePath ? {executablePath} : {});
    const page = await browser.newPage({offline:true,viewport:{width:1200,height:900}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(pathToFileURL(html).href);
    await page.evaluate(()=>document.fonts.ready);
    const geometry = await page.evaluate(()=>{
      const objects = initialPages.flatMap(entry=>visibleObjects(entry,viFontMetrics));
      return objects.every(o=>o.w>0 && o.h>0 && o.x>=72 && o.y>=72 && o.x+o.w<=1208.01 && o.y+o.h<=648.01);
    });
    assert.equal(geometry,true);
    const edit = page.locator('#canvas [data-element-id="text:blocks:0::text"]');
    await edit.dblclick();
    await page.locator('#canvas .inline-edit').fill('测试离线区块编辑');
    await page.locator('#canvas .inline-edit').press('Control+Enter');
    assert.equal(await edit.textContent(),'测试离线区块编辑');
    await page.reload();
    assert.equal(await edit.textContent(),'测试离线区块编辑');
    const downloadEvent = page.waitForEvent('download');
    await page.locator('#export').click();
    await page.locator('#export-form button[type=submit]').click();
    const download = await downloadEvent;
    const exported = await Zip.loadAsync(readFileSync(await download.path()));
    assert.match(await exported.file('ppt/slides/slide1.xml').async('string'),/<a:t>测试离线区块编辑<\/a:t>/);
    assert.deepEqual(errors,[]);
    console.log('VI 区块回归通过');
  } finally {
    await browser?.close();
    rmSync(directory,{recursive:true,force:true});
  }
}

verify().catch(error=>{console.error(error);process.exitCode = 1;});
