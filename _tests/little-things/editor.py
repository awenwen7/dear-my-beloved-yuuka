"""Headless tests against the branch Jekyll output. The browser has no live network access."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit,parse_qs
import os,base64,hashlib,json,shutil
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from getpass import getpass
if 'raw' not in globals():
    import sys
    from preview import resources
    raw=resources(sys.argv[1])['/archive'][1]
    pwd=getpass("V36: ")
build=Path(os.getenv("LT_BUILD","_site"))
key=hashlib.pbkdf2_hmac("sha256",pwd.encode(),raw[:16],600000)
original=AESGCM(key).decrypt(raw[16:28],raw[28:],None)
parts=[dict(body='notebook-v1-part-%04d-'%(i//3600)+base64.b64encode(raw[i:i+3600]).decode()) for i in range(0,len(raw),3600)]
ready=[dict(body='notebook-v1-ready-'+str(len(raw))+':'+base64.b64encode(key).decode())]
site="https://notebook.test/"
db=dict(revision=0,document=None)
storage={}
errors=[]
archive=[]
art=dict(format="little-1",title="作品テスト",paper=0,layers=[dict(kind="note",x=300,y=100,size=100,angle=0,text="前の作品",color="#60463d")])
who=1
fail=False
def mock(route):
    req=route.request
    u=urlsplit(req.url)
    path=u.path
    if u.scheme in ("blob","data"):return route.continue_()
    if u.hostname=='notebook.test':
        if path=='/reference':return route.fulfill(body=original,content_type='text/html; charset=utf-8')
        file=build/path.lstrip('/')
        if not file.is_file():return route.fulfill(status=404)
        return route.fulfill(path=file)
    if u.hostname=="fonts.googleapis.com":return route.fulfill(content_type="text/css",body="",headers={"Access-Control-Allow-Origin":"*"})
    if not u.hostname.endswith(".supabase.co"):return route.abort()
    headers={'Access-Control-Allow-Origin':site[:-1],'Access-Control-Allow-Headers':'authorization, apikey, content-type','Access-Control-Allow-Methods':'GET, POST, PATCH, OPTIONS'}
    def send(data):return route.fulfill(json=data,headers=headers)
    if req.method=='OPTIONS':return route.fulfill(status=204,headers=headers)
    if path=='/auth/v1/token':return send(dict(access_token='test',refresh_token='test',expires_in=3600))
    if path=='/auth/v1/logout':return send({})
    if path=='/auth/v1/user':return send(dict(user_metadata={}))
    if path.endswith('duo_members'):return send([dict(slot=who)] if who in [1,2] else [])
    if path.endswith('our_days'):return send([dict(first_met='2002-01-01',next_date='2029-01-01')])
    if path.endswith('lt_members'):return send([dict(can_edit=who==1)])
    if path.endswith('lt_notebooks'):
        if req.method=='GET':return send([db])
        assert who==1
        if fail:return route.fulfill(status=500,headers=headers)
        db.update(req.post_data_json,edited_at="2026-12-15T12:42:00Z",editor_name='Wen',avatar=None)
        return send({})
    if path.endswith('lt_archive') or path.endswith('memories'):
        old=path.endswith('memories')
        if 'not.like' in u.query:
            assert old and req.method=="GET"
            return send([dict(body=json.dumps(art),photo=None)])
        if req.method=='POST':
            assert not old and who==1
            rows=req.post_data_json
            if isinstance(rows,list):
                assert rows==parts[len(archive):len(archive)+len(rows)]
                archive.extend(rows)
            else:
                assert rows==ready[0] and archive==parts
                archive.append(rows)
            return send({})
        if 'ready' in u.query:return send(ready if old or len(archive)>len(parts) else [])
        args=parse_qs(u.query)
        off=int(args["offset"][0])
        limit=int(args["limit"][0])
        return send((parts if old else archive[:len(parts)])[off:off+limit])
    if path.startswith('/storage/'):
        name=path.split('/')[-1]
        if req.method=='POST':
            assert who==1
            storage[name]=req.post_data_buffer
            return send({})
        return route.fulfill(headers=headers,content_type="image/webp",body=storage[name])
    return route.abort()
with sync_playwright() as pw:
    webkit=os.getenv('LT_BROWSER')=='webkit'
    if webkit:archive.extend(parts+ready)
    browser=pw.webkit.launch(executable_path=pw.webkit.executable_path) if webkit else pw.chromium.launch(executable_path=shutil.which('chromium'))
    ctx=browser.new_context(viewport=dict(width=390,height=844),has_touch=True,reduced_motion="reduce")
    if webkit:
        # WebKit omits Blob bodies from intercepted network requests.
        ctx.add_init_script("""const originalFetch=window.fetch;
          window.fetch=async (url,options)=>{
            if(options?.body instanceof Blob)options.body=await options.body.arrayBuffer();
            return originalFetch(url,options);
          };""")
    ctx.route('**/*',mock)
    page=ctx.new_page()
    page.set_default_timeout(12000)
    page.on('pageerror',lambda e:(errors.append(e.name),print("ERROR",e.name,str(e)[:84],e.stack.splitlines()[1][:100] if len(e.stack.splitlines())>1 else '',flush=True)))
    page.on('console',lambda m:print(m.type,m.text[:112],flush=True) if m.type=='error' else None)
    loc=page.locator
    def login():
        loc('#open-login').click()
        loc('#email').fill('tester@example.org')
        loc('#password').fill('fake')
        loc('#submit-login').click()
    page.goto(site+'little-things.html')
    assert not loc('#original').count()
    login()
    def loaded():
        page.frame_locator('#original').locator('.folder-unit').first.wait_for(timeout=55000)
        page.wait_for_timeout(500)
        return next(f for f in page.frames if '/notebook/index' in f.url)
    frame=loaded()
    print("ready",loc('#edit').is_visible(),frame.evaluate('[typeof window.route,typeof window.v36Objects,document.querySelectorAll(".folder-unit").length]'),flush=True)
    loc('#edit').wait_for()
    assert archive==parts+ready
    print("V36 complete",flush=True)
    assert page.evaluate("""async ()=>{
      const {prepare,webp,animatedGIF}=await import('./memories/little-things/cloud/media.js');
      const c=document.createElement("canvas");c.width=8;c.height=4;
      c.toBlob=cb=>cb(new Blob(["png"],{type:"image/png"}));
      const b=await webp(c),i=await createImageBitmap(b);
      const video=new Blob(["test"],{type:"video/mp4"});
      const gif=new Blob([Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwALAAAAAABAAEAAAIBTAA7"),q=>q.charCodeAt(0))],{type:"image/gif"});
      c.getContext("2d").drawImage(i,0,0);
      return i.width===8&&i.height===4&&c.getContext("2d").getImageData(0,0,1,1).data[3]===0&&b.type==="image/webp"&&(await prepare(b)).blob===b&&(await prepare(video)).blob===video&&(await prepare(gif)).blob===gif;
    }""")
    print("WebP fallback, alpha, dimensions, GIF & video pass",flush=True)
    ref=ctx.new_page()
    def wait(ms=350):page.wait_for_timeout(ms)
    def jump(path):
        frame.evaluate("hash=>location.hash=hash",path);wait(380)
    def goto(n):jump("folder-0-"+str(n))
    def geo(f,selector):
        return f.evaluate("""s=>Array.from(document.querySelectorAll(s)).filter(n=>n.offsetWidth).map(n=>{
          const p=n.getBoundingClientRect();
          return [n,...n.querySelectorAll('*')].map(e=>{
           const r=e.getBoundingClientRect(),css=getComputedStyle(e);
           return [e.localName,...[r.x-p.x,r.y-p.y,r.width,r.height].map(Math.round),css.fontSize,css.fontFamily,css.color,css.backgroundColor,css.transform]
          })})""",selector)
    for i in range(3):
        jump("home")
        frame.evaluate("i=>document.querySelectorAll('.folder-unit')[i].dispatchEvent(new MouseEvent('click',{bubbles:true}))",i)
        wait(950)
        assert frame.evaluate("location.hash")=="#folder-"+str(i)
        assert frame.locator(".sheet:visible,.leaf:visible").count()==1
        frame.locator(".turns button:last-child,.bookfoot button:last-child").click()
        wait(400)
        assert frame.locator(".sheet:visible,.leaf:visible").count()==1
        assert frame.evaluate("location.hash")=="#folder-"+str(i)+"-1"
    jump("home")
    for w in (390,1120):
        page.set_viewport_size(dict(width=w,height=850));wait()
        ref.close();ref=ctx.new_page()
        ref.set_viewport_size(dict(width=w,height=frame.evaluate("innerHeight")))
        ref.goto(site+"reference")
        for i,count in enumerate([6,6,4]):
            for n in range(0,count,1 if w==390 else 2):
                ref.evaluate("hash=>location.hash=hash","folder-%s-%s"%(i,[0,3,6][i]+n//2))
                jump("folder-%s-%s"%(i,n))
                if w==390 and not i and n%2:
                    ref.evaluate("document.querySelector('.turns button:last-child').click()");wait(200)
                for f in [ref,frame]:
                    f.evaluate("()=>Promise.all([...document.querySelectorAll('.sheet img,.leaf img')].map(n=>n.decode()))")
                q=".sheet" if not i else ".leaf"
                expected,actual=geo(ref,q),geo(frame,q)
                assert len(actual)==(1 if w==390 else 2)
                if i and w==390:expected=[expected[n%2]]
                if actual!=expected:
                    print('mismatch',w,i,n,[(a[:5],b[:5]) for x,y in zip(expected,actual) for a,b in zip(x,y) if a!=b][:3],flush=True)
                assert actual==expected
                assert frame.evaluate("document.documentElement.scrollWidth<=innerWidth")
        print('layout',w,flush=True)
    ref.close()
    page.bring_to_front()
    page.set_viewport_size(dict(width=390,height=850));goto(0)
    def click(label):
        frame.get_by_role("button",name=label,exact=True).first.click(timeout=4500)
    def ctl(key):return frame.locator('[data-control="'+key+'"]')
    loc('#edit').click()
    click('文字');ctl('text').fill("雲のノート");ctl('size').fill("34")
    ctl('angle').fill("19");ctl('opacity').fill("75");ctl('font').select_option('Yomogi')
    click("複製");click("ロック")
    assert frame.locator(".lt-added").count()==2
    click("ロック解除");click("削除")
    loc("#undo").click();wait()
    assert frame.locator(".lt-added").count()==2
    loc("#redo").click();wait()
    assert frame.locator(".lt-added").count()==1
    if not webkit:
        box=frame.locator(".lt-added").first.bounding_box()
        x,y=box["x"]+box["width"]/2,box["y"]+box["height"]/2
        cdp=ctx.new_cdp_session(page)
        def touch(kind,*coords):
            cdp.send("Input.dispatchTouchEvent",dict(type="touch"+kind,touchPoints=[dict(x=a,y=b,id=i+1) for i,(a,b) in enumerate(coords)]))
        touch("Start",(x,y))
        touch("Move",(x+22,y-28));touch("End");wait()
        assert abs(frame.locator(".lt-added").first.bounding_box()["x"]-box["x"]-22)<3
        touch("Start",(x+22,y-28),(x+52,y-26))
        touch("Move",(x+22,y-28),(x+70,y-6));touch("End");wait()
        assert float(ctl('scale').input_value())>140 and float(ctl("angle").input_value())>25
        print("Touch drag, pinch & rotation pass",flush=True)
    click('レイヤー')
    frame.locator(".lt-entry").filter(has=frame.locator('img')).first.click()
    ctl("angle").fill("26")
    frame.locator("summary").first.click()
    ctl("crop-left").fill("10")
    click('前面')
    click('レイヤー')
    frame.locator('.lt-entry').filter(has_not=frame.locator('img')).last.click()
    ctl('text').fill("原稿の変更")
    assert frame.locator('.sheet:not(.mobile-hidden) .lt-text').filter(has_text="原稿の変更").count()==1
    click("写真・素材")
    png=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAYAAAD+Bd/7AAAAFUlEQVR4nGP8z8DQxIAHMOGTHCwKACw4AY2ECO2uAAAAAElFTkSuQmCC")
    frame.locator('input[type=file]').first.set_input_files(dict(name="test.png",mimeType="image/png",buffer=png))
    wait(1500)
    print("upload",loc('#feedback').inner_text(),frame.locator("img.lt-added").evaluate_all("els=>els.map(e=>[e.src.slice(0,5),e.complete,e.naturalWidth,e.offsetWidth])"),flush=True)
    frame.locator("img.lt-added").first.wait_for()
    click("写真・素材")
    frame.locator(".lt-library button").first.click()
    assert frame.locator("img.lt-added").count()==2
    click("削除")
    click("ページ")
    click("HTML に書き出す")
    with page.expect_download() as event:
        click("書き出す")
    export=event.value
    source=export.path().read_text()
    export.delete()
    assert "原稿の変更" in source and "data:image/webp" in source
    assert "<script" not in source and "notebook-v1" not in source and "blob:" not in source
    print("Sheet HTML pass",flush=True)
    click("複製")
    assert frame.locator(".sheet:not(.mobile-hidden) img.lt-added").count()==1
    click("横罫");click("ページを追加")
    click("方眼")
    frame.locator('input[placeholder="タブを追加"]').fill("試験")
    click("タブを追加")
    click('フォルダ')
    frame.locator('input[placeholder="フォルダを追加"]').fill("テスト用")
    click("フォルダを追加")
    assert frame.locator('.lt-folders button').count()==1
    click("閉じる")
    print("new folder",frame.evaluate("[document.querySelector('.archive-home').className,document.querySelector('.lt-folders').offsetHeight,location.hash]"),flush=True)
    frame.locator(".lt-folders button").first.click()
    wait(600)
    click("文字");ctl("text").fill("新しいページ")
    assert frame.locator(".sheet:visible .lt-added").count()==1
    frame.evaluate("""()=>{for(let i=0;i<17;i++)[...document.querySelectorAll('.lt-bar button')].find(n=>n.textContent==='文字').click()}""")
    assert frame.locator(".sheet:visible .lt-added").count()==18
    click("ページ");click("ページを追加")
    frame.locator('select[aria-label="移動先"]').select_option("0")
    click("ここへ移動");click("削除")
    frame.locator("dialog .lt-accent").click()
    assert frame.locator(".sheet:visible .lt-added").count()==18
    fail=True
    loc('#save').click();wait(700)
    assert loc('#save').is_visible() and '残って' in loc('#feedback').inner_text()
    fail=False
    loc('#save').click()
    loc('#edit').wait_for()
    assert '21:42' in loc('#credit').inner_text()
    assert db["revision"]==1 and len(db["document"]["folders"])==4
    assert len(storage)==1 and next(iter(storage.values()))[8:12]==b'WEBP'
    print('save and retry pass',flush=True)
    page.reload()
    frame=loaded();goto(0);wait(650)
    assert frame.locator(".sheet:not(.mobile-hidden) .lt-added").count()==2
    assert frame.locator('.sheet:not(.mobile-hidden) .lt-text').filter(has_text="原稿の変更").count()==1
    loc("#works").click()
    loc("#album article button").click()
    assert frame.locator(".sheet:visible .lt-added").filter(has_text="前の作品").count()==1
    click("文字");ctl("text").fill("保存待ち")
    db["revision"]+=1
    loc("#save").click();wait(550)
    assert "別の端末" in loc("#feedback").inner_text()
    assert "保存待ち" in frame.locator(".sheet:not(.mobile-hidden)").inner_text()
    page.once("dialog",lambda dialog:dialog.accept())
    loc("#cancel").click();wait()
    loc("#member-toggle").click();loc("#account-logout").click()
    assert not loc('#original').count()
    who=2
    login();frame=loaded();goto(0)
    assert not loc('#edit').is_visible() and not frame.locator('.lt-bar button').count()
    assert frame.locator(".sheet:not(.mobile-hidden) .lt-added").count()==2
    loc("#member-toggle").click();loc("#account-logout").click()
    who=3
    login();wait(650)
    assert not loc("#original").count()
    assert not errors,errors
    print("PASS cross account, read-only, media, cloud, management",flush=True)
    browser.close()
