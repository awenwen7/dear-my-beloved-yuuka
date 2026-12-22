"""V4 integration checks. Numeric markers are generated in memory, never shipped."""
def exercise_lyrics(page, data, widths, engine, output):
    loc = page.locator
    ev = page.evaluate
    wait = page.wait_for_timeout
    disc = loc('.music-disc[data-distance="0"]:not(:disabled)')
    close = loc('#lyrics-close')
    audio = 'document.querySelector("audio")'
    status = loc('#lyrics-message')
    for width,height in widths:
        page.set_viewport_size(dict(width=width,height=height))
        wait(700)
        before = [loc(s).bounding_box() for s in ['.controls','.volume','#progress-bar']]
        disc.tap()
        wait(780)
        assert status.inner_text() == '歌詞はまだ登録されていません'
        assert before == [loc(s).bounding_box() for s in ['.controls','.volume','#progress-bar']]
        assert ev("""()=>{
          const rect = s=>document.querySelector(s).getBoundingClientRect();
          const disc=rect('[data-distance="0"]'), panel=rect('#lyrics-panel');
          return document.documentElement.scrollWidth<=innerWidth && rect('#metadata').bottom<disc.top &&
            (innerWidth<=700 ? disc.bottom<panel.top : disc.right<panel.left) &&
            [...document.querySelectorAll('[data-distance="1"]')].every(b=>b.inert && +getComputedStyle(b).opacity===0);
        }"""), (width,disc.bounding_box(),loc('#lyrics-panel').bounding_box())
        if output:
            page.screenshot(path=output/f'{engine}-{width}-lyrics.png')
        close.click()
        wait(700)
        assert ev(audio+'.paused')
    bar=loc('#progress-bar')
    box=bar.bounding_box()
    bar.tap(position=dict(x=box['width']*.4,y=13))
    wait(200)
    assert abs(ev(audio+'.currentTime/'+audio+'.duration')-.4)<.01 and ev(audio+'.paused')
    initial=ev(audio+'.currentTime')
    bar.press('ArrowRight')
    wait(150)
    assert abs(ev(audio+'.currentTime')-initial-5)<.2
    page.mouse.move(box['x']+40,box['y']+13)
    page.mouse.down()
    page.mouse.move(box['x']+box['width']*.6,box['y']+13,steps=3)
    assert abs(ev(audio+'.currentTime')-initial-5)<.2 and loc('#current-time').inner_text()=='2:27'
    page.mouse.up()
    wait(250)
    assert abs(ev(audio+'.currentTime/'+audio+'.duration')-.6)<.01
    ev(audio+'.currentTime=0')
    wait(300)
    print('PASS touch seek, keyboard and drag preview')
    print('PASS V4 mobile/desktop, touch, fixed controls, labels and empty state')
    loc('#play-button').click()
    page.wait_for_function(audio+'.currentTime>.2')
    before=ev(audio+'.currentTime')
    ev("""()=>{window.probe=document.querySelector('[data-distance="0"] .disc-face');
      window.pauses=0;document.querySelector('audio').onpause=()=>pauses++}""")
    loc('.jump').click()
    wait(240)
    mid=ev('scrollY')
    wait(600)
    assert 0<mid<ev('scrollY') and ev("document.querySelector('#all-heading').getBoundingClientRect().top>46")
    assert ev('probe.isConnected && !pauses && probe.parentElement.dataset.distance==="0"')
    ev('history.replaceState(null,"",location.pathname); scrollTo(0,0)')
    print('PASS smooth library scroll during playback')
    disc.click()
    wait(720)
    assert ev('probe.isConnected && !pauses && !'+audio+'.paused')
    assert ev(audio+'.currentTime')>before
    loc('#play-button').click()
    wait(120)
    angle = ev('getComputedStyle(probe).transform')
    time = ev(audio+'.currentTime')
    disc.click()
    wait(720)
    assert ev('probe.isConnected && getComputedStyle(probe).transform')==angle
    assert ev(audio+'.currentTime')==time
    disc.click()
    for song in data:
        loc('#search-input').fill(song['title'])
        assert status.inner_text()==('歌詞のない音楽' if song['type']=='instrumental' else '歌詞はまだ登録されていません')
    loc('#search-input').fill('zzzz-no-match')
    assert loc('#lyrics-panel').get_attribute('aria-hidden')=='true'
    assert not ev("performance.getEntriesByType('resource').some(r=>r.name.includes('/lyrics/'))")
    print('PASS V4 continuous media/angle, all eight statuses, no requests for unavailable lyrics')
    # A separate test identity with generated timing markers, never part of the catalog.
    requests=[]
    def lrc(route):
        key=route.request.url.split('/')[-1][:-4]
        requests.append(key)
        src='\ufeff[ar:QA]\r\n[offset:+100]\r\n[00:00.10][00:01.1]'+key+'-0\n'
        src+='\n'.join('[%02d:%02d.100]%s-%d'%(i//60,i%60,key,i) for i in range(2,250) if i!=7 or key=='original')
        route.fulfill(body=src,content_type='text/plain')
    page.route('**/music/lyrics/qa/*.lrc',lrc)
    setup="""()=>{
      const lyrics={revision:'qa'};
      for(const key of ['original','ja','zh-TW']) lyrics[key]='music/lyrics/qa/'+key+'.lrc';
      tracks.splice(0,tracks.length,{...tracks[0],id:'qa',language:'en',title:'QA',lyrics});
      const input=document.querySelector('#search-input');input.value='';input.dispatchEvent(new Event('input'));
    }"""
    page.reload()
    ev(setup)
    wait(250)
    assert not requests
    disc.click()
    mode=loc('#lyrics-mode')
    mode.wait_for()
    wait(710)
    assert sorted(requests)==['ja','original','zh-TW']
    assert loc('#lyrics-mode option').count()==5
    active=loc('#lyrics-lines [aria-current] .lyric-seek')
    mode.select_option('original+zh-TW')
    assert active.text_content()=='original-0zh-TW-0'
    loc('#play-button').click()
    page.wait_for_function("document.querySelector('#lyrics-lines [aria-current] .lyric-seek')?.textContent==='original-2zh-TW-2'")
    loc('#play-button').click()
    ev(audio+'.currentTime=7.3')
    wait(100)
    assert active.text_content()=='original-7'
    loc('#lyrics-lines').dispatch_event('wheel',dict(deltaY=120))
    loc('#lyrics-lines').evaluate('e=>e.scrollTop=900')
    ev(audio+'.currentTime=9.3')
    wait(120)
    assert loc('#lyrics-return').is_visible() and loc('#lyrics-lines').evaluate('e=>e.scrollTop')>800
    loc('#lyrics-return').click()
    wait(650)
    assert loc('#lyrics-lines').evaluate('e=>e.scrollTop')<800
    print('PASS manual reading and return')
    mode.select_option('original+ja')
    loc('.lyric-seek').nth(8).click()
    wait(150)
    assert abs(ev(audio+'.currentTime')-8)<.1 and active.text_content()=='original-8ja-8'
    heart=loc('#lyrics-lines [aria-current] .lyric-heart')
    heart.click()
    assert heart.get_attribute('aria-pressed')=='true'
    mode.select_option('ja')
    assert active.text_content()=='ja-8' and heart.get_attribute('aria-pressed')=='true'
    mode.select_option('zh-TW')
    assert active.text_content()=='zh-TW-8'
    mode.select_option('original')
    box=loc('#progress-bar').bounding_box()
    y=box['y']+box['height']/2
    page.mouse.move(box['x']+10,y);page.mouse.down()
    page.mouse.move(box['x']+box['width']*.58,y,steps=4);page.mouse.up()
    wait(240)
    assert active.text_content()=='original-'+str(int(ev(audio+'.currentTime')))
    assert ev("""()=>{
      const a = document.querySelector('#lyrics-lines [aria-current]').getBoundingClientRect();
      const b = document.querySelector('#lyrics-lines').getBoundingClientRect();
      return Math.abs(a.y+a.height/2-b.y-b.height/2)<3
    }""")
    page.set_viewport_size(dict(width=320,height=640))
    wait(740)
    mode.select_option('original+zh-TW')
    assert ev('document.documentElement.scrollWidth===320')
    close.click()
    wait(690)
    disc.tap()
    mode.wait_for()
    assert len(requests)==3
    page.reload()
    ev(setup)
    disc.tap()
    mode.wait_for()
    page.wait_for_function('Number.isFinite('+audio+'.duration)')
    ev(audio+'.currentTime=8.1')
    wait(300)
    assert len(requests)==3 and heart.get_attribute('aria-pressed')=='true'
    heart.click()
    assert heart.get_attribute('aria-pressed')=='false'
    print('PASS V4 LRC, offsets, repeated tags, live sync, seeking, centering, translations, hearts, lazy/session cache')
    page.set_viewport_size(dict(width=1440,height=900))
    page.goto(page.url)
    ev("window.scrollTo({top:0,behavior:'instant'})")
