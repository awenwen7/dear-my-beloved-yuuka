"""Run from the repository root with Python and Playwright. No external server or login."""
import json
import mimetypes
import os
import re
import shutil
import subprocess
from pathlib import Path
from urllib.parse import unquote, urlsplit

from playwright.sync_api import sync_playwright

SITE = 'https://music.test/dear-my-beloved-yuuka/'
ROOT = Path.cwd()
WIDTHS = [(320, 640), (375, 812), (390, 844), (430, 932), (768, 1024), (1024, 768), (1440, 900)]
OUTPUT = Path(os.environ['MUSIC_SHOTS']) if 'MUSIC_SHOTS' in os.environ else None

def render(path):
    html = Path(path).read_text()
    if html.startswith('---'):
        html = html.split('---', 2)[2]
    return re.sub(r'{% include_relative ([\w./-]+) %}', lambda m: render(m[1]), html)

def tracks():
    return json.loads(subprocess.check_output(['node','-e',Path('js/songs.js').read_text()+';console.log(JSON.stringify(tracks))']))

def exercise(pw, engine):
    data = tracks()
    assert len({s['id'] for s in data}) == len(data)
    for s in data:
        assert all(s[k] for k in 'id title artist album year type language src cover'.split())
        assert s['cover'].endswith('.webp') and Path(s['cover']).is_file() and Path(s['src']).is_file()
    webkit = engine == "webkit"
    browser = (pw.webkit.launch(executable_path=pw.webkit.executable_path) if webkit else
               pw.chromium.launch(executable_path=shutil.which('chromium') or None))
    ctx=browser.new_context(has_touch=True, viewport={'width':390,'height':844})
    errors=[]
    missing=set()
    def intercept(route):
        req=route.request
        url=unquote(urlsplit(req.url).path)
        if req.url.startswith('https://fonts.googleapis.com/'):
            return route.fulfill(content_type='text/css',body='')
        if not req.url.startswith(SITE):
            return route.abort()
        path=url.removeprefix('/dear-my-beloved-yuuka/')
        if path in missing:
            return route.fulfill(status=404)
        if path=='music.html':
            return route.fulfill(body=render(path),content_type='text/html; charset=utf-8')
        if not Path(path).is_file() or not Path(path).resolve().is_relative_to(ROOT):
            errors.append('missing '+path)
            return route.fulfill(status=404)
        if path.endswith('.mp3'):
            body=Path(path).read_bytes()
            headers={'Accept-Ranges':'bytes'}
            status=200
            if 'range' in req.headers:
                lo,hi=req.headers['range'][6:].split('-')
                a,b=int(lo),min(int(hi or len(body)-1),len(body)-1)
                headers['Content-Range']=f'bytes {a}-{b}/{len(body)}'
                body=body[a:b+1]
                status=206
            return route.fulfill(content_type="audio/mpeg",body=body,status=status,headers=headers)
        return route.fulfill(path=path,content_type=mimetypes.guess_type(path)[0])
    ctx.route('**/*',intercept)
    page=ctx.new_page()
    page.set_default_timeout(15000)
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text[:140]) if m.type=='error' and not missing else None)
    ev=page.evaluate
    loc=page.locator
    click=lambda s: loc(s).click()
    wait=page.wait_for_timeout
    page.goto(SITE+'music.html')
    a='document.querySelector("audio")'
    print(engine,'ready',ev('document.title'),loc('.row').count(),errors,flush=True)
    for width,height in (WIDTHS if not os.getenv('QUICK') else WIDTHS[-1:]):
        page.set_viewport_size(dict(width=width,height=height))
        wait(730)
        if OUTPUT and not os.getenv("QUICK"):
            page.screenshot(path=OUTPUT/f'{engine}-{width}.png',full_page=True)
            if width in (390,1440):
                page.screenshot(path=OUTPUT/f'{engine}-{width}-player.png')
        metrics=ev("""()=>{
          const q=s=>document.querySelector(s).getBoundingClientRect();
          const c=q('.music-disc[data-distance="0"]'),b=q('#play-button');
          const edge=['.counter div','.buttons','.volume'].map(q);
          return [document.documentElement.scrollWidth, c.left+c.width/2, c.width, b.left+b.width/2, edge[0].right,edge[1].left,edge[1].right,edge[2].left,edge[2].right, q('.nav-title').left+q('.nav-title').width/2];
        }""")
        print(width,[round(x,1) for x in metrics],flush=True)
        full,x,size,playx,l,bl,br,r,end,logo=metrics
        assert full<=width and max(abs(t-width/2) for t in (x,logo,playx))<1
        assert l<=bl and br<=r and end<=width and size>=155
        assert ev("document.querySelectorAll('.buttons button').length") == 5
        assert ev("""()=>{
            const targets=[...document.querySelectorAll('#stage button:not(:disabled)')];
            const main=targets.find(b=>b.dataset.distance==='0').getBoundingClientRect();
            return targets.filter(b=>b.dataset.distance==='1').every(b=>{
                const r=b.getBoundingClientRect(),d=Math.sign(+b.style.getPropertyValue('--offset'));
                const transform=new DOMMatrix(getComputedStyle(b).transform);
                return Math.abs(Math.hypot(transform.a, transform.b)-.76)<.01 && (r.x+r.width/2-innerWidth/2)*d>0 &&
                       (r.y+r.height/2-main.y-main.height/2)*d<0;
            });
        }""")
    print('PASS responsive',errors,flush=True)
    from lyrics import exercise_lyrics
    exercise_lyrics(page, data, WIDTHS if not os.getenv("QUICK") else WIDTHS[-1:], engine, OUTPUT)
    assert not errors,errors
    def expect_index(i, settle=705):
        wait(settle)
        track=data[i]
        assert loc('#current-title').inner_text()==track['title'],(i,loc('#current-title').inner_text())
        assert loc('#current-artist').inner_text()==track['artist']
        assert loc('#current-album').inner_text()==track['album']
        assert loc('#current-year').inner_text()==str(track['year'])
        assert loc('.music-disc[data-distance="0"]').get_attribute('data-id')==track['id']
        assert loc('.row[aria-current]').get_attribute('data-id')==track['id']
        assert loc('audio').get_attribute('src')==track['src']
    def plays():
        try:
            page.wait_for_function(a+".currentTime>0.05&&!"+a+".paused")
        except Exception:
            print(ev("""()=>{const m=document.querySelector('audio');return [m.currentSrc,m.currentTime,m.duration,m.readyState,m.networkState,m.paused,m.loop,m.ended,m.error?.code,document.querySelector('#status').textContent]}"""))
            raise
    def goto_end():
        page.wait_for_function('Number.isFinite('+a+'.duration)')
        try:
            # WebKit can keep HAVE_CURRENT_DATA while playing a seekable stream.
            page.wait_for_function("""() => {
                const a = document.querySelector('audio');
                return a.readyState >= 2 && !a.seeking && a.seekable.length &&
                    a.seekable.end(a.seekable.length-1) >= a.duration - .45;
            }""")
        except Exception:
            print(ev("""()=>{const m=document.querySelector('audio');return [m.currentSrc,m.currentTime,m.duration,m.readyState,m.networkState,m.paused,m.loop,m.ended,m.seeking,m.error?.code]}"""))
            raise
        ev(a+'.currentTime='+a+'.duration-.45')
        wait(1490)
    def filter_by(group,value):
        click('#'+group+'-filter [data-value="'+value+'"]')
    expect_index(0)
    assert ev(a+'.paused') and ev(a+'.duration')>0
    click('#menu-toggle')
    assert loc('#side-menu').get_attribute('aria-hidden')=='false'
    assert loc('#side-menu a[href="music.html"]').get_attribute('aria-current')=='page'
    click('#menu-close')
    click('#language-toggle')
    assert loc('#language-menu').is_visible()
    click('#language-toggle')
    click('#member-toggle')
    assert loc('#login').is_visible()
    page.keyboard.press('Escape')
    print("PASS shared navigation",flush=True)
    page.mouse.move(720,350)
    page.mouse.wheel(0,110)
    ev("""async ()=>{
      const s=document.querySelector('#stage');
      for(let i=0;i<34;i++){
        await new Promise(resolve=>setTimeout(resolve,25));
        s.dispatchEvent(new WheelEvent('wheel',{deltaY:35-i,cancelable:true}));
      }
    }""")
    expect_index(1,380)
    assert ev("window.scrollY")==0
    page.mouse.wheel(0,-120)
    expect_index(0)
    assert ev(a+'.paused')
    click('.music-disc[data-id="'+data[1]['id']+'"]')
    expect_index(1)
    page.keyboard.press("ArrowLeft")
    expect_index(0)
    page.mouse.move(200,850)
    page.mouse.wheel(0,190);wait(350)
    assert ev("window.scrollY")>0
    ev("scrollTo(0,0)")
    print('PASS wheel, momentum lock, reverse, selection, keyboard, page scroll',flush=True)
    page.set_viewport_size(dict(width=390,height=844));wait(730)
    if not webkit:
        cdp=ctx.new_cdp_session(page)
        for kind,y in [('Start',462),('Move',400),('Move',322),('End',0)]:
            cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[dict(x=200,y=y)] if y else []))
    else:
        ev("""()=>{
          const s=document.querySelector('#stage');
          for(const [type,y] of [['touchstart',462],['touchend',322]]){
            const event=new Event(type,{bubbles:true});
            const pts=[{clientX:200,clientY:y}];
            Object.assign(event,{touches:type==='touchstart'?pts:[],changedTouches:pts});
            s.dispatchEvent(event);
          }
        }""")
    expect_index(1)
    print('PASS swipe',flush=True)
    click('#play-button');plays()
    before=ev(a+'.currentTime');wait(300)
    assert ev(a+'.currentTime')>before
    click('#play-button');wait(180)
    assert ev(a+'.paused')
    face=loc('.music-disc[data-distance="0"] .disc-face')
    stop=face.evaluate('e=>getComputedStyle(e).transform')
    wait(180)
    assert stop==face.evaluate('e=>getComputedStyle(e).transform')
    click('#play-button');plays();wait(190)
    assert stop!=face.evaluate('e=>getComputedStyle(e).transform')
    rect=loc('#progress-bar').bounding_box()
    x,y=rect['x']+7,rect['y']+rect['height']/2
    page.mouse.move(x,y);page.mouse.down()
    page.mouse.move(rect['x']+.58*rect['width'],y,steps=6);page.mouse.up()
    wait(320)
    assert 0.51<ev(a+'.currentTime/'+a+'.duration')<0.66,ev(a+'.currentTime')
    click('#next-button');plays();expect_index(2)
    click('#previous-button');plays();expect_index(1)
    print('PASS playback, pause/resume, rotation, drag seeking, next/previous',flush=True)
    loc('#volume-bar').fill('0.38');click('#mute-button')
    assert ev(a+'.muted')
    click('#mute-button')
    assert not ev(a+'.muted') and abs(float(loc('#volume-bar').input_value())-.38)<.001
    assert ev("Math.abs("+a+".volume-.38)<.001 || "+a+".volume===1")
    click('#shuffle-button')
    click('#repeat-button')
    page.reload()
    assert loc('#shuffle-button').get_attribute('aria-pressed')=='true'
    assert loc('#repeat-button').get_attribute('title')=='全曲リピート'
    assert loc('#volume-bar').input_value()=='0.38'
    assert ev(a+'.paused')
    click('#shuffle-button');click('#repeat-button')
    assert loc('#repeat-button').get_attribute('title')=='1曲リピート'
    click('#play-button');plays()
    old=loc('.music-disc[data-distance="0"]').element_handle()
    goto_end()
    assert old.evaluate('e=>e.isConnected&&e.dataset.distance==="0"')
    plays();assert ev(a+'.currentTime')<4
    click('#repeat-button')
    goto_end();expect_index(1,130);plays()
    click('.row[data-id="'+data[-1]['id']+'"]');plays();goto_end()
    assert ev(a+'.ended') and ev(a+'.paused')
    expect_index(-1,30)
    click('#repeat-button');click('#play-button');plays()
    goto_end();expect_index(0,200);plays()
    click('#repeat-button');click('#repeat-button')
    print('PASS real media endings, repeat modes, volume, mute, preferences',flush=True)
    loc('#search-input').fill('mINor')
    expect_index(2,60)
    assert ev(a+'.paused') and loc('.row').count()==1
    loc('#search-input').fill('vAuNDY')
    expect_index(0,60)
    loc('#search-input').fill('')
    filter_by('language','en');filter_by('type','vocal')
    assert loc('.row').count()==4 and loc('#total').inner_text()=='04'
    loc('.row').first.click()
    plays()
    click('#shuffle-button')
    prev_id=loc('.row[aria-current]').get_attribute('data-id')
    goto_end();plays()
    new=loc('.row[aria-current]').get_attribute('data-id')
    assert new!=prev_id and new in [s['id'] for s in data if s['language']=='en']
    filter_by("type","instrumental")
    assert loc('.empty').is_visible() and ev(a+'.paused') and loc('#play-button').is_disabled()
    click('#reset')
    assert loc('.row').count()==len(data)
    filter_by('language','none')
    expect_index(5,0)
    filter_by('language','all')
    print('PASS search, filter intersection, reset, shuffle, empty',flush=True)
    for i,track in enumerate(data):
        b='.row[data-id="'+track['id']+'"]'
        click(b);plays()
        page.wait_for_function('Number.isFinite('+a+'.duration)')
        expect_index(i)
        assert loc(b+' img').evaluate('e=>e.naturalWidth>0')
        assert ev(a+'.readyState')>=2
        click(b);assert ev(a+'.paused')
    assert not errors,errors
    print('PASS all 8 audio tracks, images, list, console',flush=True)
    missing.update([data[0]['src'],data[0]['cover']])
    page.reload()
    loc('#status:not(:empty)').wait_for()
    assert loc('.music-disc[data-distance="0"] img.missing').count()==1
    click('#shuffle-button')
    click('#next-button');plays()
    assert loc('#status').inner_text()==''
    assert not errors,errors
    print('PASS missing image, audio and recovery',flush=True)
    browser.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        exercise(pw,os.getenv("BROWSER","chromium"))
