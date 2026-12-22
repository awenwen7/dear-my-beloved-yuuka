"""Isolated two-context Supabase contract test. No real accounts or requests."""
from check import *
from urllib.parse import parse_qs
rows={}
objects={}
fail=[True]
out=OUTPUT
def intercept(route):
 r=route.request
 if r.url.startswith(("blob:","data:")):return route.continue_()
 path=unquote(urlsplit(r.url).path)
 if r.url.startswith(SITE):
  name=path.removeprefix('/dear-my-beloved-yuuka/')
  if name=='music.html':return route.fulfill(body=render(name),content_type='text/html')
  if Path(name).is_file() and Path(name).resolve().is_relative_to(ROOT):
   return route.fulfill(path=name,content_type=mimetypes.guess_type(name)[0])
 if '.supabase.co/' not in r.url:return route.abort()
 h={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'GET,POST,DELETE,PATCH,OPTIONS'}
 def reply(data,status=200):return route.fulfill(json=data,headers=h,status=status)
 if r.method=='OPTIONS':return reply({})
 slot=int(r.headers['authorization'][-1])
 if 'duo_members' in path:return reply([{'slot':slot}])
 if 'our_days' in path:return reply([dict(first_met='2024-06-29',next_date='2027-01-31')])
 if 'music_unused' in path:return reply([])
 if 'music_tracks' in path:
  key=parse_qs(urlsplit(r.url).query).get('id',['eq.'])[0][3:]
  if r.method=='GET':return reply([v for k,v in rows.items() if not key or k==key])
  if r.method=='DELETE':del rows[key]
  else:
   data=r.post_data_json
   key=key or data['id']
   old=rows.get(key,dict(creator=slot,revision=0,deleted=False))
   rows[key]={**old,**data,'editor':slot,'revision':old['revision']+1}
  return reply({})
 if 'music-duo' in path:
  key=path.split('/')[-1]
  if r.method=='POST':
   if fail[0] and key.endswith('.mp3'):
    fail[0]=False
    return route.abort()
   objects[key]=(r.post_data_buffer,r.headers['content-type'])
  elif r.method=='DELETE':
   for k in r.post_data_json['prefixes']:objects.pop(k,None)
  else:
   data,mime=objects[key]
   return route.fulfill(body=data,content_type=mime,headers=h)
 return reply({})
with sync_playwright() as pw:
 browser=pw.webkit.launch(executable_path=pw.webkit.executable_path) if os.getenv("BROWSER")=="webkit" else pw.chromium.launch(executable_path=shutil.which("chromium"))
 for slot,width in [(3,390),(1,1280),(2,390)]:
  ctx=browser.new_context(viewport=dict(width=width,height=844),has_touch=True)
  ctx.route('**/*',intercept)
  p=ctx.new_page()
  p.on('pageerror',lambda e:print('ERROR',e))
  p.set_default_timeout(22000)
  p.on('console',lambda m:print(m.type,m.text[:110]) if m.type=='error' else None)
  p.goto(SITE+'music.html')
  p.evaluate('(n)=>sessionStorage.setItem("dear-yuuka:auth:"+duoConfig.url,JSON.stringify({token:"test"+n,refresh:"test",expires:Date.now()+900000}))',slot)
  p.reload()
  l=p.locator
  if slot==3:
   p.wait_for_timeout(400)
   assert not l('#music-tools').is_visible()
   continue
  size='desktop' if slot==1 else 'mobile'
  if slot==2:p.wait_for_function('tracks.length===9')
  def shot(name):
   p.wait_for_timeout(380)
   if out:p.screenshot(path=out/(size+'-'+name+'.png'))
  assert p.evaluate("""async()=>{
   const {inspect}=await import('./music/library/media.js');
   const raw=new Uint8Array(await (await fetch('music/21.mp3')).arrayBuffer());
   const tag=[73,68,51,3,0,0,0,0,0,15,84,73,84,50,0,0,0,5,0,0,3,84,101,115,116];
   const off=10+raw.slice(6,10).reduce((n,b)=>128*n+b,0);
   const result=await inspect(new File([new Uint8Array(tag),raw.slice(off)],'test.mp3',{type:'audio/mpeg'}));
   return result.fields.title==='Test'&&result.duration>180
  }""")
  print("PASS ID3 and duration")
  shot('player')
  l('#add-track').click()
  shot('add')
  l('[name=image]').set_input_files('images/music-covers/21.webp')
  p.wait_for_timeout(1400);print("image",l("#library p").text_content())
  l('[name=mp3]').set_input_files('music/21.mp3')
  p.wait_for_timeout(1400);print("input",l("#library p").text_content(),l("[name=lengthLabel]").input_value(),p.evaluate("document.querySelector('canvas').toDataURL().length"))
  l('#music-form [name=title]').fill('21 · '+str(slot))
  l('#save-track').click()
  if slot==1:
   l('#library p:not(:empty)').wait_for()
   assert not rows and not objects
   l('#save-track').click()
  p.wait_for_timeout(950);print('status',l('#library p').text_content(),len(rows),len(objects))
  l('#library').wait_for(state='hidden')
  p.wait_for_function('tracks.length==='+str(8+slot))
  assert list(rows.values())[-1]['creator']==slot
  print("received", [len(v[0] or b"") for v in objects.values()])
  assert any(v[0]==Path('music/21.mp3').read_bytes() for v in objects.values())
  print('PASS add',slot)
  if slot==1:continue
  l('.row').last.click()
  p.wait_for_timeout(1000);print(p.evaluate("()=>{const a=document.querySelector('audio');return [a.error?.code,a.paused,a.readyState,a.duration,document.querySelector('#status').textContent]}"))
  p.wait_for_function("document.querySelector('audio').currentTime>.1")
  l('#progress-bar').press('ArrowRight')
  assert p.evaluate("document.querySelector('audio').currentTime")>4
  l('#edit-tracks').click()
  l('.edit-actions').last.scroll_into_view_if_needed()
  shot('edit')
  l('.edit-actions').last.locator('button').first.click()
  l('#music-form [name=artist]').fill('QA')
  l('#save-track').click()
  p.wait_for_timeout(950);print('status',l('#library p').text_content(),len(rows),len(objects))
  l('#library').wait_for(state='hidden')
  p.wait_for_function("tracks.at(-1).artist==='QA'")
  l('.edit-actions').last.locator('button').last.click()
  p.wait_for_function('tracks.length===9')
  l('#music-trash').click()
  shot('trash')
  l('.bin-row button').first.click()
  p.wait_for_function('tracks.length===10')
  shot('restored')
  print('PASS sync playback seek edit delete restore')
 browser.close()
