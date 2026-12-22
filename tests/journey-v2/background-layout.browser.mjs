import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const {chromium} = await import(process.env.JOURNEY_PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.JOURNEY_BASE_URL || 'http://127.0.0.1:4173/Outdated/';
const output = process.env.JOURNEY_SCREENSHOT_DIR || join(tmpdir(), 'journey-v2-taste-drafts');
const browser = await chromium.launch({channel:'chrome', headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const modes = ['deep-field','signal-trail','celestial-atlas'];
const samples = [.06,.25,.45,.68,.94];
const progress = u => .48 + .085*u;
const fixture = count => Array.from({length:count}, (_,i) => ({
  id:`Background_${i}`, name:`Background Project ${i}`, description:`Project ${i} summary.`,
  subhead:`Project ${i} story.`, thumbnail:`thumbnail-${i}.svg`, order:count-i, media:[],
}));

async function open({viewport={width:1440,height:900}, reducedMotion='no-preference', count=null, javaScriptEnabled=true, instrumentMotion=false}={}) {
  const context = await browser.newContext({viewport,reducedMotion,javaScriptEnabled});
  const page = await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
  if(instrumentMotion) await page.addInitScript(()=>{
    window.__mqlTrace=[];
    const nativeMatchMedia=window.matchMedia.bind(window);
    window.matchMedia=query=>{
      const list=nativeMatchMedia(query);
      if(query==='(prefers-reduced-motion: reduce)' && !window.__appMotionMql) window.__appMotionMql=list;
      return list;
    };
    const original=MediaQueryList.prototype.addEventListener;
    MediaQueryList.prototype.addEventListener=function(type,listener,options){
      window.__mqlTrace.push({kind:'registered',media:this.media,type});
      return original.call(this,type,event=>{
        window.__mqlTrace.push({kind:'called',media:this.media,matches:event.matches});
        try { listener(event); window.__mqlTrace.push({kind:'returned',media:this.media}); }
        catch(error) { window.__mqlTrace.push({kind:'threw',message:String(error)}); throw error; }
      },options);
    };
  });
  if(count!==null) {
    await page.route('**/assets/journey-v2/settings.json',route=>route.fulfill({json:{orbitCount:Math.min(count,3)}}));
    await page.route('**/projects.json',route=>route.fulfill({json:{projects:fixture(count)}}));
    await page.route('**/projects/**',route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"/>'}));
  }
  await page.goto(`${base}#background`);
  if(javaScriptEnabled) {
    await page.waitForFunction(()=>window.__journeyScene && window.__journeyProjects && !document.body.classList.contains('preflight-pending'));
    await page.waitForFunction(()=>document.activeElement?.id==='background');
  }
  return {page,context,errors};
}

// Only root scrolling drives the app. Binary search the actual scroll metrics,
// including the measured dwell extensions, rather than injecting scene progress.
async function scrollToProgress(page,target) {
  await page.evaluate(async target=>{
    const tick=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    let low=0, high=document.documentElement.scrollHeight-innerHeight;
    for(let i=0;i<17;i++) {
      const y=(low+high)/2;
      scrollTo({top:y,behavior:'instant'});
      await tick();
      if(window.__journeyScene.targetProgress<target) low=y; else high=y;
    }
    scrollTo({top:(low+high)/2,behavior:'instant'});
    await tick();
  },target);
  const final=await page.evaluate(()=>({target:window.__journeyScene.targetProgress,scrollY,max:document.documentElement.scrollHeight-innerHeight}));
  assert.ok(Math.abs(final.target-target)<.0008,
    `root scroll reached ${final.target.toFixed(5)} for ${target.toFixed(5)} at y=${final.scrollY}/${final.max}`);
}

async function state(page) {
  return page.evaluate(()=>{
    const scene=window.__journeyScene;
    const debug=scene.getDebugState();
    const records=[...document.querySelectorAll('#background .background-record')].map(node=>{
      const pre=node.querySelector('pre');
      const style=getComputedStyle(node);
      const textStyle=getComputedStyle(pre);
      const rect=node.getBoundingClientRect();
      return {visible:style.visibility==='visible' && Number(style.opacity)>.9,
        inert:node.inert, hidden:node.getAttribute('aria-hidden'), font:parseFloat(textStyle.fontSize),
        rect:[rect.left,rect.top,rect.right,rect.bottom], text:pre.textContent,
        preOverflow:textStyle.overflowX, preWidth:pre.scrollWidth};
    });
    const center=scene.solarSun.getWorldPosition(new scene.camera.position.constructor());
    const scale=scene.solarSun.getWorldScale(new scene.camera.position.constructor());
    const radius=scene.solarSun.geometry.parameters.radius*Math.max(scale.x,scale.y,scale.z);
    const right=new scene.camera.position.constructor(1,0,0).applyQuaternion(scene.camera.quaternion);
    const centerNdc=center.clone().project(scene.camera);
    const edgeNdc=center.clone().addScaledVector(right,radius).project(scene.camera);
    const diameter=Math.abs(edgeNdc.x-centerNdc.x)*innerWidth;
    const field=scene.backgroundFields.get(debug.backgroundMode);
    const layerPositions=field.userData.layers.map(({points})=>points.getWorldPosition(new scene.camera.position.constructor()).project(scene.camera).toArray());
    return {progress:debug.targetProgress, scrollY,hash:location.hash,focus:document.activeElement?.id||document.activeElement?.value,
      mode:debug.backgroundMode, beat:document.querySelector('#background').dataset.beat,
      records, diameter,camera:debug.camera,look:scene.look.toArray(),reveal:debug.backgroundReveal,
      layerPositions,fieldVisible:field.visible,projectCount:debug.projectCount,
      projectIds:window.__journeyProjects.presentation.details.map(item=>item.id),
      width:document.documentElement.scrollWidth,viewport:innerWidth,
      pickerVisible:(()=>{const node=document.querySelector('#background-layout');const css=getComputedStyle(node);return !node.hidden && css.display!=='none' && css.visibility==='visible' && Number(css.opacity)>.01;})(),
      reducedMotion:debug.reducedMotion,animationRunning:debug.animationRunning};
  });
}

async function select(page,mode) {
  const before=await state(page);
  await page.locator(`label:has(input[name="background-layout"][value="${mode}"])`).click();
  await page.waitForFunction(mode=>window.__journeyScene.getDebugState().backgroundMode===mode,mode);
  const after=await state(page);
  assert.equal(after.focus,mode,'radio retains keyboard focus');
  assert.equal(after.hash,before.hash,'mode preserves hash');
  assert.ok(Math.abs(after.scrollY-before.scrollY)<2,'mode preserves root scroll');
  assert.deepEqual(after.projectIds,before.projectIds,'mode preserves manifest');
  return after;
}

function assertBeat(s,u,label) {
  assert.ok(Math.abs(s.progress-progress(u))<.0008,`${label}: actual root progress`);
  assert.ok(s.width<=s.viewport,`${label}: no horizontal page overflow`);
  if(u===.45 || u===.68) {
    const active=u===.45?0:1;
    assert.equal(s.records.filter(r=>r.visible).length,1,`${label}: one visible record`);
    assert.equal(s.records[active].visible,true,`${label}: intended record visible`);
    assert.equal(s.records[active].hidden,'false',`${label}: intended record accessible`);
    assert.equal(s.records[1-active].inert,true,`${label}: inactive record inert`);
    assert.ok(s.records[active].font>=14,`${label}: readable record font`);
  } else assert.equal(s.records.filter(r=>r.visible).length,0,`${label}: no full record outside reading beat`);
  if(u===.94) assert.equal(s.pickerVisible,false,`${label}: selector yields to Projects convergence`);
}

try {
  await mkdir(output,{recursive:true});
  if(process.env.JOURNEY_FALLBACK_ONLY!=='1') {
  for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:844,height:390}]) {
    const size=`${viewport.width}x${viewport.height}`;
    const {page,context,errors}=await open({viewport});
    const first=await state(page);
    assert.equal(first.mode,'deep-field');
    assert.equal(first.hash,'#background');
    assert.equal(first.focus,'background');
    assert.equal(first.pickerVisible,true);
    assert.ok(first.records.every(r=>r.text.trim().length>0));
    const titles = new Set();
    for(let i=0;i<6;i++) {
      const title = await page.evaluate(i=>{
        const scene = window.__journeyScene;
        scene.setProgress(.48 + .085 * (.34 + .46 * (i+.5)/6), true);
        scene.frame(performance.now());
        const current = document.querySelector('.background-record.is-current');
        const rect = current.getBoundingClientRect();
        if(rect.bottom>innerHeight || rect.right>innerWidth || getComputedStyle(current.querySelector('pre')).display!=='none') return null;
        if(scene.milestoneStars.length!==6 || scene.milestoneStars[i].material.opacity<.95) return null;
        return current.querySelector('h4').textContent;
      },i);
      assert.ok(title, 'milestone '+i+' visible and linked');
      titles.add(title);
      if (i===2) await page.screenshot({path:join(output,'degree-'+size+'.png')});
    }
    assert.equal(titles.size,6);
    if(process.env.JOURNEY_STARS_ONLY==='1'){
      const endpoints = await page.evaluate(modes=>modes.map(mode=>{
        const scene=window.__journeyScene;
        scene.setBackgroundScene(mode);
        scene.setProgress(.565,true);
        scene.frame(performance.now());
        return scene.camera.position.toArray();
      }),modes);
      assert.deepEqual(endpoints[0],endpoints[1]);
      assert.deepEqual(endpoints[0],endpoints[2]);
      console.log('PASS six milestones and camera convergence',size);
      await context.close();
      continue;
    }
    const modeSamples=[];
    for(const mode of modes) {
      await page.reload();
      await page.waitForFunction(()=>window.__journeyScene && window.__journeyProjects && !document.body.classList.contains('preflight-pending'));
      await scrollToProgress(page,progress(.25));
      await select(page,mode);
      const forward=[];
      for(const u of samples) {
        await scrollToProgress(page,progress(u));
        const s=await state(page);
        assertBeat(s,u,`${size} ${mode} forward ${u}`);
        forward.push(s);
        if(viewport.width!==844) {
          const path=join(output,`${mode}-${size}-u${u}-forward.png`);
          await page.screenshot({path});
          console.log(`SCREENSHOT ${path}`);
        }
      }
      await scrollToProgress(page,progress(.34));
      const withdrawn=await state(page);
      console.log(`PROJECTION ${size} ${mode}: overview=${forward[0].diameter.toFixed(1)}px withdrawal=${withdrawn.diameter.toFixed(1)}px ratio=${(withdrawn.diameter/forward[0].diameter).toFixed(3)}`);
      assert.ok(withdrawn.diameter<=forward[0].diameter*.28,
        `${size} ${mode}: solar projected diameter shrinks to <=28% by u=.34`);
      assert.ok(forward[1].fieldVisible,`${size} ${mode}: visible layered field at withdrawal`);
      for(const u of [...samples].reverse()) {
        await scrollToProgress(page,progress(u));
        assertBeat(await state(page),u,`${size} ${mode} reverse ${u}`);
        if(viewport.width!==844) {
          const path=join(output,`${mode}-${size}-u${u}-reverse.png`);
          await page.screenshot({path});
        }
      }
      await scrollToProgress(page,.565);
      // Pixel rounding can land just before the boundary. Compare all modes at exactly .565.
      await page.evaluate(()=>{const scene=window.__journeyScene;scene.setProgress(.565,true);scene.frame(performance.now());});
      modeSamples.push({mode,forward,endpoint:await state(page)});
    }
    for(const sampleIndex of [1,2,3]) {
      const cameras=modeSamples.map(item=>item.forward[sampleIndex].camera.map(x=>x.toFixed(2)).join(','));
      assert.equal(new Set(cameras).size,3,`${size}: distinct camera paths at u=${samples[sampleIndex]}`);
    }
    const endpoints=modeSamples.map(item=>item.endpoint.camera);
    assert.ok(endpoints.slice(1).every(camera=>Math.hypot(...camera.map((value,i)=>value-endpoints[0][i]))<.001),
      `${size}: camera converges by .565`);
    if(viewport.width===1440) {
      await page.reload();
      await page.waitForFunction(()=>window.__journeyScene && window.__journeyProjects && !document.body.classList.contains('preflight-pending'));
      await scrollToProgress(page,progress(.45));
      await page.setViewportSize({width:1024,height:768});
      const resized=await state(page);
      assert.ok(Math.abs(resized.progress-progress(.45))<.001,`${size}: resize preserves Background progress`);
      assert.equal(resized.records[0].visible,true,`${size}: Education remains visible after resize`);
      assert.ok(resized.width<=resized.viewport,`${size}: resize avoids horizontal overflow`);
    }
    await page.reload();
    await page.waitForFunction(()=>window.__journeyScene && window.__journeyProjects && !document.body.classList.contains('preflight-pending'));
    await page.locator('input[name="background-layout"][value="celestial-atlas"]').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal((await state(page)).mode,'deep-field',`${size}: native radio keyboard switch`);
    assert.deepEqual(errors,[],`${size}: console/page errors`);
    await context.close();
    console.log(`PASS ${size}: three modes, five forward/reverse root-scroll beats, selector, projection, convergence`);
  }

  for(const count of [0,1,8]) {
    const {page,context,errors}=await open({count});
    await scrollToProgress(page,progress(.68));
    const reading=await state(page);
    assert.equal(reading.projectIds.length,count);
    assertBeat(reading,.68,`${count} projects Experience`);
    await scrollToProgress(page,.565);
    assert.ok(Math.abs((await state(page)).progress-.565)<.0008,`${count} projects: Projects handoff`);
    assert.deepEqual(errors,[]);
    await context.close();
  }
  console.log('PASS zero/one/many project manifests through Projects handoff');
  }

  {
    const {page,context,errors}=await open({viewport:{width:390,height:844},reducedMotion:'reduce'});
    const s=await state(page);
    assert.equal(s.reducedMotion,true);
    assert.equal(s.animationRunning,false);
    assert.equal(s.pickerVisible,false);
    assert.ok(s.records.every(r=>r.visible && !r.inert && r.font>=14));
    assert.deepEqual(errors,[]);
    await context.close();
  }
  if(process.env.JOURNEY_SKIP_RUNTIME!=='1') {
    const {page,context,errors}=await open({viewport:{width:390,height:844},instrumentMotion:true});
    await scrollToProgress(page,progress(.45));
    await page.emulateMedia({reducedMotion:'reduce'});
    // Chrome's headless emulation updates the MQL but omits its early listener.
    // Dispatch on the app-owned MQL to exercise the actual runtime handler.
    await page.evaluate(()=>window.__appMotionMql.dispatchEvent(new MediaQueryListEvent('change',{
      media:'(prefers-reduced-motion: reduce)',matches:true,
    })));
    await page.waitForFunction(()=>document.body.classList.contains('is-reading'),null,{timeout:3000}).catch(async()=>{
      const actual=await page.evaluate(()=>({media:matchMedia('(prefers-reduced-motion: reduce)').matches,
        trace:window.__mqlTrace,body:document.body.className,scene:window.__journeyScene.getDebugState()}));
      throw new Error(`runtime reduced-motion did not switch to reading: ${JSON.stringify(actual)}`);
    });
    const s=await state(page);
    assert.equal(s.reducedMotion,true,'runtime reduction updates renderer');
    assert.equal(s.pickerVisible,false,'runtime reduction removes cinematic controls');
    assert.ok(s.records.every(r=>r.visible && !r.inert && r.hidden==='false'),'runtime reduction exposes both records');
    assert.deepEqual(errors,[]);
    await context.close();
  }
  {
    const {page,context,errors}=await open();
    await page.evaluate(()=>document.querySelector('#world canvas').dispatchEvent(new Event('webglcontextlost',{cancelable:true})));
    await page.waitForFunction(()=>document.body.classList.contains('is-fallback'));
    const s=await state(page);
    assert.equal(s.pickerVisible,false);
    assert.ok(s.records.every(r=>r.visible && !r.inert));
    assert.deepEqual(errors,[]);
    await context.close();
  }
  {
    const {page,context}=await open({viewport:{width:390,height:844},javaScriptEnabled:false});
    const s=await page.evaluate(()=>({text:[...document.querySelectorAll('#background pre')].map(n=>n.textContent),
      visible:[...document.querySelectorAll('#background .background-record')].every(n=>getComputedStyle(n).visibility==='visible' && !n.inert),
      picker:document.querySelector('#background-layout').hidden,
      width:document.documentElement.scrollWidth,viewport:innerWidth}));
    assert.ok(s.text.every(value=>value.trim().length>0));
    assert.equal(s.visible,true);
    assert.equal(s.picker,true);
    assert.ok(s.width<=s.viewport);
    await context.close();
  }
  console.log('PASS reduced-motion, WebGL, and no-JavaScript fallback');
} finally { await browser.close(); }
