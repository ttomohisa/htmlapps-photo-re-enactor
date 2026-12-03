'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { gunzipSync } = require('node:zlib');
const file = process.env.PHOTO_EXPORT_HTML || path.join(__dirname, '..', 'src', 'index.template.html');
let html = fs.readFileSync(file, 'utf8');
if (file.endsWith('.self-extract.html')) html = gunzipSync(Buffer.from(html.match(/<script[^>]+id="self-extract-payload"[^>]*>([\s\S]*?)<\/script>/)[1].trim(), 'base64')).toString('utf8');
function chunk(a,b) { const i=html.indexOf(a), j=html.indexOf(b,i+a.length); assert.ok(i>=0&&j>i); return html.slice(i,j); }
function deferred() { let resolve,reject; const promise=new Promise((a,b)=>{resolve=a;reject=b}); return {promise,resolve,reject}; }
function harness() {
  const images=[], errors=[], revoked=[], nodes=new Map(), cameraRequests=[];
  const state={sourceGeneration:0,cameraGeneration:0,phase:'result',referenceFile:{name:'old.jpg'},referenceUrl:'blob:old',referenceImage:{},capturedBlob:{old:true},alignedBeforeBlob:{old:true},overlayMode:'ghost'};
  class Image { constructor(){this.pending=deferred();images.push(this);this.naturalWidth=100;this.naturalHeight=80;} decode(){return this.pending.promise;} }
  const node=()=>({style:{setProperty(){}},classList:{},textContent:'',disabled:false});
  const $=id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);};
  const video={srcObject:null,videoWidth:640,videoHeight:480,play:async()=>{}};
  const context={state,Image,$,cameraVideo:video,cameraStage:node(),switchCameraButton:node(),shutterButton:node(),referencePreview:node(),ghostOverlay:node(),outputFilename:node(),
    URL:{createObjectURL:f=>'blob:'+f.name,revokeObjectURL:u=>revoked.push(u)},safeRevoke:u=>{if(u)revoked.push(u)},
    validImageType:f=>f.type==='image/jpeg',formatBytes:()=>'',stopCameraStream(){state.cameraGeneration++;state.stream?.getTracks().forEach(t=>t.stop());state.stream=null;video.srcObject=null;},
    clearCameraError(){},clearCapture(){state.capturedBlob=null;state.alignedBeforeBlob=null;},clearOutline(){},resetOverlay(){},showScreen:p=>state.phase=p,showFileError:e=>errors.push(e),defaultFilenameBase:()=>'',translate:k=>k,
    requestCameraStream(){const d=deferred();cameraRequests.push(d);return d.promise;},navigator:{mediaDevices:{enumerateDevices:async()=>[]}},
    requestScreenWakeLock(){},setManualAdjust(){},renderOverlayMode(){},syncCaptureControls(){},showCameraError:e=>errors.push(e),cameraErrorKey:()=> 'cameraGeneric',startGuideLoop(){},AppToast:{show(){}},setTimeout,clearTimeout};
  vm.createContext(context);
  vm.runInContext(chunk('      async function loadReference(', '      function cameraErrorKey(')+chunk('      async function attachStream(', '      function visibleVideoCrop('),context);
  return {...context,images,errors,revoked,cameraRequests};
}
const photo=name=>({name,type:'image/jpeg',size:10});
test('late decode success or failure cannot replace the latest reference',async()=>{
  for(const fail of [false,true]){
    const h=harness(), a=h.loadReference(photo('a.jpg')), b=h.loadReference(photo('b.jpg'));
    h.images[1].pending.resolve();await b;
    if(fail) h.images[0].pending.reject(Error('old')); else h.images[0].pending.resolve();await a;
    assert.equal(h.state.referenceFile.name,'b.jpg');assert.deepEqual(h.errors,[]);assert.ok(h.revoked.includes('blob:a.jpg'));
  }
});
test('invalid replacement retains the previous result and invalidates pending decode',async()=>{
  const h=harness(),old=h.state.capturedBlob,a=h.loadReference(photo('a.jpg'));
  await h.loadReference({name:'bad.txt',type:'text/plain',size:10});
  h.images[0].pending.resolve();await a;
  assert.equal(h.state.referenceFile.name,'old.jpg');assert.equal(h.state.capturedBlob,old);assert.equal(h.state.phase,'result');assert.deepEqual(h.errors,['invalidType']);
});
test('late camera permission after leaving does not attach or reopen camera',async()=>{
  const h=harness();h.state.phase='ready';let stopped=0;
  const work=h.startCamera();h.stopCameraStream();h.showScreen('ready');
  h.cameraRequests[0].resolve({getTracks:()=>[{stop(){stopped++;}}]});await work;
  assert.equal(stopped,1);assert.equal(h.cameraVideo.srcObject,null);assert.equal(h.state.phase,'ready');
});
test('capture and wake lock check ownership after awaits',()=>{
  assert.match(html,/Promise\.all\(\[canvasToBlob\(captureCanvas\), canvasToBlob\(beforeCanvas\)\]\);\s*if \(generation !== state\.cameraGeneration \|\| state\.phase !== 'capturing'\) return;/);
  assert.match(html,/await navigator\.wakeLock\.request\('screen'\);\s*if \(generation !== state\.cameraGeneration/);
});
