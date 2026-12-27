const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN || '/usr/bin/google-chrome',headless:true,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
  for(const size of [{width:390,height:844},{width:1280,height:720},{width:320,height:568}]){
   const context=await browser.newContext({viewport:size,hasTouch:size.width<600}); const page=await context.newPage();
   let errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>Math.random=()=>0.5);
   await page.goto(process.env.MINER_TEST_URL || 'http://127.0.0.1:41881/'); await page.locator('canvas').waitFor();
   const data=await page.evaluate(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON();return {canvas:rect('canvas'),hud:rect('.hud'),controls:rect('.controls'),overflow:document.documentElement.scrollWidth>innerWidth, buttons:[...document.querySelectorAll('button')].map(x=>x.getBoundingClientRect().toJSON())}});
   assert(!data.overflow); assert(data.canvas.width>0&&data.canvas.height>0); assert(data.buttons.every(x=>x.width>=44&&x.height>=44)); assert(data.canvas.bottom<=data.controls.top+1);
   assert(size.width<600?data.hud.bottom<=data.canvas.top+1:data.hud.right<=data.canvas.left+1);
   // The nearest asteroid indicator must agree with the actual mining rule.
   await page.waitForFunction(()=>document.querySelector('#nearby')?.textContent==='Ao alcance', {}, {timeout:3000});
   const nearbyVisible=await page.locator('#nearby').evaluate(el=>{
     const b=el.getBoundingClientRect(), hud=el.closest('.hud').getBoundingClientRect();
     return b.left>=hud.left && b.right<=hud.right && b.top>=hud.top && b.bottom<=hud.bottom;
   });
   assert(nearbyVisible, 'Asteroid hint must fit inside the visible HUD');
   // The initial field has deterministic center rocks; movement away from them
   // must make the mining action fail, before resetting to the initial scene.
   if (size.width < 600) {
    const touch=await context.newCDPSession(page);
    const right=await page.getByRole('button',{name:'Direita'}).boundingBox();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:right.x+right.width/2,y:right.y+right.height/2}]});
    await page.waitForTimeout(4000);
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await page.getByRole('button',{name:'Minerar'}).tap();
   } else {
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(4000);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.press('Space');
   }
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Chegue mais perto'),{},{timeout:10000});
   assert.equal(await page.locator('#nearby').textContent(),'Fora · esquerda');
   await page.getByRole('button',{name:'Reiniciar'}).click();
   await page.locator('canvas').waitFor();
   let cdp;
   if(size.width<600){
    cdp=await context.newCDPSession(page);
    const mine=page.getByRole('button',{name:'Minerar'}); const b=await mine.boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
   }else await page.keyboard.down(' ');
   await page.waitForFunction(()=>Number(document.querySelector('#ore').textContent)>=5,{},{timeout:30000});
   if(size.width<600)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});else await page.keyboard.up(' ');
   // The pause must preserve the live combo and all mining progress while
   // the player reads the HUD. Both keyboard and pointer/accessible button
   // activation are exercised on every viewport.
   const pause=page.getByRole('button',{name:'Pausa da missão'});
   // Losing focus must suspend an active mission even if still visible.
   await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
   assert.equal(await pause.getAttribute('aria-pressed'),'true');
   assert.equal(await pause.textContent(),'Retomar');
   const interrupted=await page.locator('#combo').textContent();
   await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
   await page.waitForTimeout(1200);
   assert.equal(await pause.getAttribute('aria-pressed'),'true');
   assert.equal(await page.locator('#combo').textContent(),interrupted);
   await pause.click();
   assert.equal(await pause.getAttribute('aria-pressed'),'false');
   assert.equal(await pause.textContent(),'Pausa');
   if(size.width<600) await pause.tap(); else await page.keyboard.press('p');
   assert.equal(await pause.getAttribute('aria-pressed'),'true');
   const paused={ore:await page.locator('#ore').textContent(),total:await page.locator('#total').textContent(),
     combo:await page.locator('#combo').textContent(),laser:await page.locator('#laser').textContent(),
     nearby:await page.locator('#nearby').textContent()};
   assert(await page.getByRole('button',{name:'Minerar'}).isDisabled());
   assert(await page.getByRole('button',{name:'Direita'}).isDisabled());
   assert(await page.locator('#upgrade').isDisabled());
   await page.locator('canvas').click();
   await page.keyboard.press('Space');await page.keyboard.press('u');await page.keyboard.press('ArrowRight');
   await page.waitForTimeout(2200);
   for(const [field,value] of Object.entries(paused)) assert.equal(await page.locator('#'+field).textContent(),value);
   // Restarting an unfinished mission with mined ore must not discard it
   // without consent. Exercise a cancelled keyboard or touch request.
   const restart=page.getByRole('button',{name:'Reiniciar'});
   await Promise.all([
     page.waitForEvent('dialog',{timeout:2000}).then(dialog=>dialog.dismiss()),
     size.width<600 ? restart.tap() : page.keyboard.press('r')
   ]);
   assert.equal(await pause.getAttribute('aria-pressed'),'true');
   assert.equal(await pause.textContent(),'Retomar');
   for(const [field,value] of Object.entries(paused)) assert.equal(await page.locator('#'+field).textContent(),value);
   if(size.width<600) await pause.tap(); else { await pause.focus(); await page.keyboard.press('Enter'); }
   assert.equal(await pause.getAttribute('aria-pressed'),'false');
   assert(!(await page.getByRole('button',{name:'Minerar'}).isDisabled()));
   await page.waitForTimeout(350);
   assert.equal(await page.locator('#ore').textContent(),paused.ore);
   await page.locator('#upgrade').click();
   assert.equal(await page.locator('#laser').textContent(),'Nível 2');
   await page.keyboard.press('Control+u');
   assert.equal(await page.locator('#laser').textContent(),'Nível 2');
   // Clicking Upgrade focuses it, so move focus off button for global keyboard.
   await page.locator('canvas').click(); await page.keyboard.down(' ');
   await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('MISSÃO CONCLUÍDA'),{},{timeout:30000});
   await page.keyboard.up(' ');
   const ore=await page.locator('#ore').textContent(), total=await page.locator('#total').textContent();
   await page.keyboard.press('u');await page.keyboard.press('Space');await page.waitForTimeout(350);
   assert.equal(await page.locator('#ore').textContent(),ore);assert.equal(await page.locator('#total').textContent(),total);
   assert(await page.locator('#upgrade').isDisabled());assert(await pause.isDisabled());assert.deepEqual(errors,[]);
   await page.getByRole('button',{name:'Reiniciar'}).click(); await page.locator('canvas').waitFor();
   assert.equal(await page.locator('#ore').textContent(),'0');assert.equal(await page.locator('#total').textContent(),'0 / 25');assert.equal(await pause.getAttribute('aria-pressed'),'false');
   // Confirm an unfinished mission restart after collecting ore again.
   if(size.width===390){
    const touch=await context.newCDPSession(page);
    const b=await page.getByRole('button',{name:'Minerar'}).boundingBox();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});
    await page.waitForFunction(()=>Number(document.querySelector('#ore').textContent)>0,{},{timeout:30000});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await Promise.all([page.waitForEvent('dialog').then(d=>d.accept()),restart.tap()]);
    await page.locator('canvas').waitFor();
    assert.equal(await page.locator('#total').textContent(),'0 / 25');
    assert.equal(await pause.getAttribute('aria-pressed'),'false');
   }
   console.log(size.width,size.height,'PASS', data.canvas.width,data.canvas.height);
   await context.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
