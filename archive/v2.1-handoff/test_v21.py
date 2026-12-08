from playwright.sync_api import sync_playwright
from pathlib import Path
import json
p=Path(__file__).parent
out=[]
with sync_playwright() as pw:
 for mode,args in [('CPU',['--disable-webgl']),('SwiftShader',['--use-angle=swiftshader','--enable-unsafe-swiftshader'])]:
  b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox']+args);page=b.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  try:
   page.set_content((p/'MATTER_v2.1.html').read_text());page.wait_for_function('!!window.matter21',timeout=15000);page.evaluate('axiomWorld.freeze(true)')
   r=page.evaluate('''()=>{let t=12;let before=cameraAt(t);art21.click();let after=cameraAt(t);art21.click();return {engines:names.length,diagnostics:matter21.diagnostics(),before,after,restored:JSON.stringify(before)===JSON.stringify(cameraAt(t))}}''');assert r['engines']==23 and r['restored'];page.evaluate('axiomWorld.freeze(false)');page.wait_for_timeout(1500);r['stats']=page.evaluate('matter18.stats()');page.screenshot(path=str(p/(mode+'.png')));r['errors']=errors
  except Exception as e:r={'failure':str(e),'errors':errors}
  out.append({'mode':mode,**r});b.close()
(p/'test-v21.json').write_text(json.dumps(out,indent=2));print(json.dumps(out,indent=2))
