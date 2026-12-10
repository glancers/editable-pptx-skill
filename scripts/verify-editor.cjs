const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const {mkdtempSync,writeFileSync,readFileSync,rmSync} = require('node:fs');
const {createRequire} = require('node:module');
const {tmpdir} = require('node:os');
const {dirname,join,resolve} = require('node:path');
const {pathToFileURL} = require('node:url');

const [modules,executablePath,styleName='flat'] = process.argv.slice(2);
const runtime = modules ? createRequire(join(dirname(resolve(modules)),'editor-test.cjs')) : require;
const {chromium} = runtime('playwright');
const Zip = runtime('jszip');
const spec = {
  id:'editor-verification',title:'服务演练',timeZone:'Asia/Shanghai',visual:{style:styleName},
  slides:[
    {layout:'cover',title:'场景演练',body:'顾客服务回顾'},
    {layout:'question',title:'你会怎样记录顾客反馈？',section:'课堂提问'},
    {layout:'loop',title:'跟进顾客反馈',section:'复盘',body:[
      '记录反馈｜保存原话与发生场景','确认原因｜对照流程找到卡点',
      '检验改动｜跟踪下一轮的反馈','负责人支持｜安排团队复盘时间',
    ],notes:'先听团队观察，再核对现场记录。'},
  ],
};

async function verify() {
  const directory = mkdtempSync(join(tmpdir(),'editable-pptx-verify-'));
  let browser;
  try {
    const specFile = join(directory,'deck.json');
    writeFileSync(specFile,JSON.stringify(spec));
    execFileSync(process.execPath,[join(__dirname,'build.cjs'),specFile,directory,...(modules ? [modules] : [])]);
    browser = await chromium.launch(executablePath ? {executablePath} : {});
    const page = await browser.newPage({offline:true,viewport:{width:1161,height:836}});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(pathToFileURL(join(directory,spec.title+'.html')).href);
    await page.evaluate(()=>document.fonts.ready);
    const find = selector=>page.locator(selector);
    const style = (selector,property)=>find(selector).evaluate((el,prop)=>getComputedStyle(el)[prop],property);
    const count = ()=>find('#position').textContent();
    const stamp = ()=>find('#deck-modified').getAttribute('datetime');
    const element = id=>find('#canvas [data-element-id='+JSON.stringify(id)+']');
    assert.equal(await style('#canvas-workarea','backgroundColor'),'rgb(0, 0, 0)');
    assert.equal(await style('#canvas .face-title','color'),styleName==='flat' ? 'rgb(24, 35, 51)' : 'rgb(242, 250, 255)');
    assert.equal(await find('#sidebar-toggle svg rect').count(),2);
    assert.equal(await style('.sidebar-indicator','opacity'),'1');
    assert.equal(await style('.workspace .page-nav','borderRadius'),'999px');
    assert.equal(await style('#zoom-in','borderTopWidth'),'0px');
    assert.equal(await style('#undo','borderTopWidth'),'0px');
    assert.match(await find('#deck-modified').textContent(),/\d{2}:\d{2}:\d{2}$/);
    const beforeRename = await stamp();
    const headingBox = await find('#deck-title').boundingBox();
    await find('#deck-title').hover();
    await find('#edit-deck-title').click();
    assert.deepEqual(await find('#deck-title-input').boundingBox(),headingBox);
    assert.equal(await style('#deck-title-input','outlineWidth'),'0px');
    await find('#deck-title-input').fill('服务演练新版');
    await find('#deck-title-input').press('Enter');
    assert.notEqual(await stamp(),beforeRename);

    const rail = find('#pages');
    await find('#sidebar-toggle').press('Space');
    assert.equal(await rail.isVisible(),false);
    assert.equal(await style('.sidebar-indicator','opacity'),'0.25');
    await page.keyboard.press('ArrowRight');
    assert.equal(await count(),'2 / 3');
    await find('#sidebar-toggle').click();
    assert.equal(await rail.locator('[aria-current=true]').innerText(),'02');
    const frame = find('#canvas-frame');
    await find('#zoom-fit').click();
    const base = await frame.boundingBox();
    const slider = find('#zoom-slider');
    await slider.fill(String(Number(await slider.inputValue())+10));
    assert.ok((await frame.boundingBox()).width>base.width);
    await page.keyboard.press('ArrowRight');
    assert.equal(await count(),'2 / 3');
    await find('#zoom-fit').click();
    const area = find('#canvas-workarea');
    await area.dispatchEvent('wheel',{ctrlKey:true,deltaY:-65,clientX:550,clientY:300,bubbles:true,cancelable:true});
    const zoomed = await frame.boundingBox();
    assert.ok(zoomed.width>base.width);
    await area.dispatchEvent('wheel',{deltaX:30,deltaY:20,bubbles:true,cancelable:true});
    assert.ok(Math.abs((await frame.boundingBox()).x-zoomed.x+30)<1);
    const panned = await frame.boundingBox();
    const arena = await area.boundingBox();
    await page.mouse.move(arena.x+140,arena.y+170);
    await page.keyboard.down('Space');
    await page.mouse.down();
    await page.mouse.move(arena.x+170,arena.y+181);
    await page.mouse.up();
    await page.keyboard.up('Space');
    assert.ok(Math.abs((await frame.boundingBox()).x-panned.x-30)<1);
    await page.keyboard.press('Shift+Digit0');
    assert.equal(await find('#zoom-value').textContent(),'100%');
    await page.keyboard.press('Shift+Digit1');
    assert.ok(Math.abs((await frame.boundingBox()).width-base.width)<2);
    await find('#zoom-fit').click();

    const title = element('text:title:::');
    await title.dblclick();
    const input = find('.inline-edit');
    await input.fill('你会怎样收集顾客反馈');
    await input.press('End');
    await input.press('Enter');
    await input.type('并持续跟进？');
    assert.match(await input.inputValue(),/\n/);
    await input.press('Control+Enter');
    const thumbnail = rail.locator('.page[aria-current=true] .thumbnail-viewport');
    await thumbnail.getByText(/并持续跟进/).waitFor();
    await page.keyboard.press('ArrowDown');
    assert.equal(await count(),'3 / 3');

    const panel = element('panel:775:245');
    const icon = element('orb:640:306.5');
    const body = element('text:body:0::detail');
    const drag = async (box,dx,dy)=>{
      const x=box.x+box.width/2, y=box.y+box.height/2;
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.keyboard.down('Control');
      await page.mouse.move(x+dx,y+dy,{steps:5});
      await page.mouse.up();
      await page.keyboard.up('Control');
    };
    const original = await panel.boundingBox();
    const originalBody = await body.boundingBox();
    await drag(await icon.boundingBox(),18,12);
    const moved = await panel.boundingBox();
    assert.ok(Math.abs(moved.x-original.x-18)<2);
    assert.ok(Math.abs((await body.boundingBox()).x-originalBody.x-18)<2);
    await drag(await find('.resize-handle').boundingBox(),20,13);
    assert.ok((await panel.boundingBox()).width>moved.width);
    assert.ok((await body.boundingBox()).width>originalBody.width);
    await panel.click({button:'right',position:{x:9,y:9}});
    await page.getByRole('menuitem',{name:/删除元素/}).click();
    assert.equal(await panel.count(),0);
    assert.equal(await body.count(),0);
    await find('#undo').click();
    assert.equal(await panel.count(),1);
    await find('#redo').click();
    assert.equal(await panel.count(),0);
    await page.keyboard.press('Control+z');
    assert.equal(await panel.count(),1);
    await body.click({modifiers:['Alt']});
    await page.keyboard.press('Delete');
    assert.equal(await body.count(),0);
    assert.equal(await panel.count(),1);
    await page.keyboard.press('Control+z');
    assert.equal(await body.count(),1);

    await body.click({button:'right'});
    await page.getByRole('menuitem',{name:/解除组合/}).click();
    const bodyId = await body.getAttribute('data-element-id');
    assert.equal(await body.getAttribute('data-group-id'),bodyId);
    await body.click();
    await page.keyboard.press('Control+c');
    await page.keyboard.press('Control+v');
    const pasted = find('#canvas .editable[data-element-id^="pasted-"]');
    assert.equal(await pasted.count(),1);
    await pasted.click();
    const moving = await pasted.boundingBox();
    const slide = await find('#canvas').boundingBox();
    await page.mouse.move(moving.x+moving.width/2,moving.y+moving.height/2);
    await page.mouse.down();
    await page.mouse.move(slide.x+moving.width/2-3,moving.y+moving.height/2,{steps:6});
    await page.waitForFunction(()=>document.querySelector('.snap-guide-x')?.style.left==='0px',null,{timeout:5000});
    await page.mouse.up();
    assert.ok(Math.abs((await pasted.boundingBox()).x-slide.x)<1);
    assert.equal(await find('.snap-guide').count(),0);
    await pasted.click();
    await body.click({modifiers:['Shift']});
    await page.keyboard.press('Control+g');
    const group = await body.getAttribute('data-group-id');
    assert.match(group,/^group-/);
    assert.equal(await pasted.getAttribute('data-group-id'),group);
    await page.keyboard.press('Control+Shift+g');
    assert.equal(await body.getAttribute('data-group-id'),bodyId);

    await find('#present').click();
    await page.keyboard.press('ArrowUp');
    assert.equal(await find('#stage-count').textContent(),'2 / 3');
    assert.equal(await find('#stage-prev.page-feedback').count(),1);
    assert.equal(await style('#stage-prev','outlineWidth'),'0px');
    assert.equal(await style('#close-stage','borderTopWidth'),'0px');
    await page.mouse.move(494,300);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.stage-controls')).opacity==='0');
    await page.mouse.move(510,300);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.stage-controls')).opacity==='1');
    await page.keyboard.press('Escape');
    await page.waitForFunction(()=>document.querySelector('#position').textContent==='2 / 3');

    await page.reload();
    assert.equal(await find('#deck-title').textContent(),'服务演练新版');
    await rail.locator('.page').nth(1).click();
    assert.match(await title.innerText(),/并持续跟进/);
    const downloadEvent = page.waitForEvent('download');
    await find('#export').click();
    assert.equal(await find('#export-dimensions').isVisible(),false);
    await find('#export-form button[type=submit]').click();
    const download = await downloadEvent;
    assert.equal(download.suggestedFilename(),'服务演练新版.pptx');
    const file = await Zip.loadAsync(readFileSync(await download.path()));
    assert.match(await file.file('ppt/slides/slide2.xml').async('string'),/<a:t>并持续跟进？<\/a:t>/);
    assert.ok(Object.keys(file.files).some(name=>name.endsWith('.fntdata')));
    await find('#export').click();
    await find('#export-form input[value=image]').check();
    await find('#export-width').fill('25.40');
    await find('#export-height').fill('25.40');
    const imageDownload = page.waitForEvent('download');
    await find('#export-form button[type=submit]').click();
    const imageFile = await imageDownload;
    assert.equal(imageFile.suggestedFilename(),'服务演练新版-图片型.pptx');
    const imageZip = await Zip.loadAsync(readFileSync(await imageFile.path()));
    assert.match(await imageZip.file('ppt/presentation.xml').async('string'),/<p:sldSz cx="9144000" cy="9144000"/);
    for (const index of [1,2,3]) {
      const markup = await imageZip.file('ppt/slides/slide'+index+'.xml').async('string');
      assert.equal((markup.match(/<p:pic>/g)||[]).length,1);
      assert.doesNotMatch(markup,/<a:t>/);
      assert.match(markup,/<a:ext cx="9144000" cy="9144000"/);
    }
    assert.match(await imageZip.file('ppt/notesSlides/notesSlide3.xml').async('string'),/先听团队观察/);

    const total = ()=>find('#total').textContent();
    const openSlideMenu = async index=>{
      await rail.locator('.page').nth(index).click({button:'right'});
      await find('#slide-menu').waitFor({state:'visible'});
    };
    assert.equal(await total(),'3');
    await openSlideMenu(2);
    assert.equal(await find('#slide-menu button[data-command=move-down]').isDisabled(),true);
    await page.keyboard.press('Escape');
    assert.equal(await find('#slide-menu').isVisible(),false);
    await openSlideMenu(0);
    assert.equal(await find('#slide-menu button[data-command=move-up]').isDisabled(),true);
    await page.keyboard.press('Escape');
    await openSlideMenu(1);
    assert.equal(await rail.locator('.page').nth(1).getAttribute('aria-current'),'true');
    assert.equal(await find('#slide-menu button[data-command=move-up]').isDisabled(),false);
    assert.equal(await find('#slide-menu button[data-command=delete]').isDisabled(),false);
    await page.getByRole('menuitem',{name:/在此页后新建/}).click();
    assert.equal(await find('#new-slide-dialog').isVisible(),true);
    await find('#new-slide-layout').selectOption('steps');
    await find('#new-slide-create').click();
    assert.equal(await total(),'4');
    assert.equal(await count(),'3 / 4');
    const inserted = element('text:title:::');
    await inserted.dblclick();
    await find('.inline-edit').fill('新增页面标题');
    await find('.inline-edit').press('Control+Enter');
    await rail.locator('.page').nth(2).getByText('新增页面标题').waitFor();
    await openSlideMenu(2);
    await page.getByRole('menuitem',{name:/复制这一页/}).click();
    assert.equal(await total(),'5');
    assert.equal(await count(),'4 / 5');
    await page.keyboard.press('Alt+ArrowUp');
    assert.equal(await count(),'3 / 5');
    const order = await rail.locator('.page').evaluateAll(items=>items.map(item=>item.getAttribute('aria-label')));
    assert.equal(order.filter(label=>label.includes('新增页面标题')).length,2);
    assert.match(order[2],/新增页面标题/);
    await page.keyboard.press('Control+z');
    await page.keyboard.press('Control+z');
    assert.equal(await total(),'4');
    await openSlideMenu(2);
    await page.getByRole('menuitem',{name:/删除这一页/}).click();
    assert.equal(await total(),'3');

    await find('#notes-toggle').click();
    assert.equal(await find('#notes-dialog').isVisible(),true);
    const notesPosition = await find('#notes-position').textContent();
    assert.equal(notesPosition,await count());
    await find('#notes-input').fill('这一段先留给学员讨论。');
    await find('#notes-close').click();
    assert.equal(await find('#notes-dialog').isVisible(),false);
    const savedNotes = await page.evaluate(()=>{
      const key = Object.keys(localStorage).find(name=>name.startsWith('editable-pptx-v1:')&&!name.endsWith('-history')&&!name.endsWith('-details'));
      return JSON.parse(localStorage.getItem(key)).pages.map(page=>page.notes);
    });
    assert.ok(savedNotes.includes('这一段先留给学员讨论。'));

    await page.keyboard.press('ArrowLeft');
    await find('#images').click();
    assert.equal(await find('#image-dialog').isVisible(),true);
    assert.equal(await find('#portrait-group').isVisible(),false);
    assert.equal(await find('#background-reset').isDisabled(),true);
    await find('#image-done').click();
    while ((await count())!=='1 / 3') await page.keyboard.press('ArrowLeft');
    await find('#images').click();
    assert.equal(await find('#portrait-group').isVisible(),true);
    await find('#image-done').click();
    await page.reload();
    assert.equal(await total(),'3');
    const reloadedNotes = await page.evaluate(()=>{
      const key = Object.keys(localStorage).find(name=>name.startsWith('editable-pptx-v1:')&&!name.endsWith('-history')&&!name.endsWith('-details'));
      return JSON.parse(localStorage.getItem(key)).pages.map(page=>page.notes);
    });
    assert.ok(reloadedNotes.includes('这一段先留给学员讨论。'));

    assert.deepEqual(errors,[]);
    console.log('离线编辑器回归通过');
  } finally {
    if (browser) await browser.close();
    rmSync(directory,{recursive:true,force:true});
  }
}

verify().catch(error=>{console.error(error);process.exitCode=1;});
