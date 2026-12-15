"""Run after preview.py. Requires Playwright, Chromium and cryptography.
The comparison document stays in RAM. No screenshots or credentials are saved.
"""
from getpass import getpass
import hashlib
import shutil
from urllib.request import urlopen
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3000"
GEOMETRY = """() => {
 const root = document.querySelector('main section.active');
 const origin = root.getBoundingClientRect();
 return [root, ...root.querySelectorAll('*')].map(n=>{
    const b=n.getBoundingClientRect(), s=getComputedStyle(n);
    return [n.localName, ...[b.x-origin.x,b.y-origin.y,b.width,b.height].map(v=>Math.round(v*10)),
            s.color,s.fontFamily,s.fontSize,s.backgroundColor,s.opacity,s.transform];
 });
}"""
INDEX = """() => {
 const map=window.v36Objects;
 const entries=Array.from(map.entries());
 const images=Array.from(document.querySelectorAll('.spread img, .reference-stage image'));
 const missing=images.filter(n=>!map.forNode(n).some(e=>e.kind==='image'));
 const leaves=Array.from(document.querySelectorAll('.sheet, .leaf'));
 const unmapped=leaves.flatMap(leaf=>{
    const walker=document.createTreeWalker(leaf,NodeFilter.SHOW_TEXT), list=[];
    while(walker.nextNode()){
      const n=walker.currentNode;
      if(n.data.trim() && !map.forNode(n).some(e=>e.kind==='text')) list.push(n);
    }
    return list;
 });
 return {
    ids:entries.map(e=>e.id).sort(),
    folders:entries.filter(e=>e.kind==='folder').length,
    pages:entries.filter(e=>e.kind==='page').length,
    missing:missing.length+unmapped.length,
    broken:images.filter(n=>n instanceof HTMLImageElement && !n.naturalWidth).length,
    attached:entries.every(e=>e.node.isConnected && map.get(e.id)===e),
    measured:entries.filter(e=>e.kind==='page' && map.bounds(e.id)).length,
    pictures:entries.filter(e=>e.kind==='image' && e.surface.matches('.leaf,.sheet')).length,
    texts:entries.filter(e=>e.kind==='text' && e.surface.matches('.leaf,.sheet')).length
 };
}"""


def run(pw, password):
    encrypted = urlopen(URL + "/archive").read()
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), encrypted[:16], 600000)
    original = AESGCM(key).decrypt(encrypted[16:28], encrypted[28:], None)
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    context = browser.new_context(viewport=dict(width=1120, height=944), reduced_motion="reduce", has_touch=True)
    errors = []

    def intercept(route):
        if route.request.url == URL + "/reference":
            return route.fulfill(body=original, content_type="text/html; charset=utf-8")
        if route.request.url.startswith(URL + "/"):
            return route.continue_()
        return route.abort()

    context.route("**/*", intercept)
    page = context.new_page()
    page.on("pageerror", lambda error: errors.append(error.name))
    page.set_default_timeout(9000)
    page.goto(URL)
    page.locator("#code").fill("wrong")
    page.locator("form button").click()
    page.locator("#error").wait_for()
    assert not page.locator("#code").input_value()
    page.locator("#code").fill(password)
    page.locator("form button").click()
    page.frame_locator("#device").frame_locator("#original").locator(".folder-unit").first.wait_for()
    view = next(f for f in page.frames if "/notebook/index" in f.url)
    reader = view.parent_frame
    view.wait_for_load_state("domcontentloaded")
    page.wait_for_timeout(400)
    assert view.evaluate("!!window.v36Objects"),errors
    reference = context.new_page()
    records = {}
    cover_ids = None
    for width in (1120,390):
        page.set_viewport_size(dict(width=width,height=944))
        page.wait_for_timeout(400)
        w,h = view.evaluate("[innerWidth,innerHeight]")
        assert w == width
        reference.set_viewport_size(dict(width=w,height=h))
        reference.goto(URL + "/reference")
        for frame in [reference,view]:
            frame.evaluate("location.hash='home'")
        page.wait_for_timeout(480)
        header = reader.locator(".nav-title").bounding_box()
        assert abs(header['x']+header['width']/2-width/2)<1
        for frame in [reference,view]:
            frame.evaluate("document.querySelectorAll('.folder-unit').forEach(n=>n.classList.remove('wait'))")
        page.wait_for_timeout(400)
        for frame in [reference,view]:
            frame.evaluate("document.getAnimations().forEach(a => {a.pause();a.currentTime=0;})")
        front = reference.evaluate(GEOMETRY)
        copy = view.evaluate(GEOMETRY)
        assert front==copy, (width, len(front),len(copy),next(((a,b) for a,b in zip(front,copy) if a!=b),None))
        cover = view.evaluate(INDEX)
        ids = [i for i in cover["ids"] if i.startswith("v36/home") or i.count("/")<=1]
        if cover_ids is not None:
            assert cover_ids == ids
        cover_ids = ids
        assert cover["folders"] == 3 and not cover["missing"],(cover["folders"], cover["missing"])
        print("cover",width,cover["folders"],"folders",flush=True)
        for folder, tabs in enumerate(((0,1,2),(3,4,5),(6,7))):
            for frame in [reference,view]:
                frame.evaluate("i=>document.querySelectorAll('.folder-unit')[i].dispatchEvent(new MouseEvent('click',{bubbles:true}))", folder)
            mobile = folder==0 and width<=760
            for n in range(len(tabs) * (2 if mobile else 1)):
                if n:
                    for frame in [reference,view]:
                        frame.evaluate("document.querySelector('.turns button:last-child,.bookfoot button:last-child').click()")
                page.wait_for_timeout(320)
                for frame in [reference,view]:
                    frame.evaluate("()=>Promise.all(Array.from(document.querySelectorAll('.spread img'), i=>i.decode()))")
                a,b = reference.evaluate(GEOMETRY),view.evaluate(GEOMETRY)
                assert a==b,(width,folder,n,len(a),len(b),next(((x,y) for x,y in zip(a,b) if x!=y),None))
                current=view.evaluate(INDEX)
                ids=current.pop('ids')
                spread=folder,n//2 if mobile else n
                assert current['pages']==2 and current['attached'] and not current['missing'] and not current['broken'],current
                assert current['measured']==(1 if mobile else 2)
                assert ids==records.setdefault(spread,ids),(spread,set(ids)^set(records[spread]))
                print("match",width,folder,n,len(a),len(ids),current['pictures'],current['texts'],flush=True)
                if n==0 and folder==0:
                    view.evaluate("document.querySelector('.sheet .zoom-photo').click()")
                    assert view.locator('.archive-lightbox.open').count()==1
                    view.evaluate("document.querySelector('.archive-lightbox button').click()")
            for frame in [reference,view]:
                frame.evaluate("document.querySelector('.archive-top button,.booknav button').click()")
            page.wait_for_timeout(280)
        assert len(records)==8
    reference.close()
    page.bring_to_front()
    page.locator('[data-width="1120px"]').click()
    page.wait_for_timeout(500)
    assert view.evaluate('innerWidth')==1120
    page.locator('[data-width="390px"]').click()
    page.wait_for_timeout(500)
    assert view.evaluate('innerWidth')==390
    view.evaluate("location.hash='folder-0-1'")
    page.wait_for_timeout(450)
    assert view.evaluate(INDEX)['ids']==records[0,1]
    reader.locator('#menu-toggle').click()
    reader.locator('.menu-link[data-collection="little-things"]').click()
    page.wait_for_timeout(1200)
    assert view.locator('.archive-home.active').count()==1
    page.emulate_media(reduced_motion="no-preference")
    view.locator(".folder-group").first.tap(timeout=14000)
    view.locator(".personal-book").wait_for(state="visible")
    page.wait_for_timeout(950)
    view.locator(".turns button").last.tap(timeout=14000)
    assert view.locator(".sheet").nth(1).is_visible()
    view.locator(".turns button").last.tap(timeout=14000)
    page.wait_for_timeout(950)
    assert view.evaluate(INDEX)["ids"]==records[0,1]
    for device, count in (("1120px",2),("390px",1)):
        page.locator(f'[data-width="{device}"]').tap()
        page.wait_for_timeout(600)
        after = view.evaluate(INDEX)
        assert after["ids"] == records[0,1] and after["measured"] == count
    assert not errors,errors
    print('PASS',len(records),'spreads, stable object IDs, device switch, lightbox and menu',flush=True)
    browser.close()


if __name__=="__main__":
    with sync_playwright() as playwright:
        run(playwright,getpass('V36: '))
