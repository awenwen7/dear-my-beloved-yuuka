"""Run with Python 3, Node.js and ffprobe. Only a disposable silent test recording is used."""
import json
import shutil
import subprocess
import tempfile
import wave
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    root = Path(tmp)
    tool = '_tools/music/lyrics.cjs'
    for name in [tool, 'js/lrc.js']:
        (root/name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(name, root/name)
    script = Path('js/songs.js').read_text()
    (root/'js/songs.js').write_text("""const tracks=[{id:'qa', title:'QA', artist:'test',
      album:'unit',year:2026,language:'en',type:'vocal',src:'silence.wav'}];
    """ + script[script.index('// _tools/'):])
    with wave.open(str(root/'silence.wav'),'wb') as wav:
        wav.setparams((1,2,8000,0,'NONE',''))
        wav.writeframes(bytes(48000))

    def run(*args, reject=None):
        res = subprocess.run(['node',tool,*args],cwd=root,capture_output=True,text=True)
        if reject:
            assert res.returncode and reject in res.stderr, res.stderr
        else:
            assert not res.returncode, res.stderr

    run('--sync')
    dest = root/'music/lyrics/qa'
    bundle = root/'inbox/qa'
    bundle.mkdir(parents=True)
    grant = json.loads((dest/'rights.json').read_text())
    payload = '[ti:QA]\n[00:01.0]1\n[00:02.200]2'
    for key in ['original','ja','zh-TW']:
        grant['files'][key] = dict(source='QA',license='test only',translation=True,
                                   publicRepository=True,websiteDisplay=True,versionVerified=True)
        (bundle/(key+'.lrc')).write_text(payload)
    def attempt(reject=None):
        (bundle/'rights.json').write_text(json.dumps(grant))
        run('--import','inbox',reject=reject)
        if reject:
            assert not list(dest.glob('*.lrc'))

    grant['files']['ja']['translation'] = False
    attempt('missing authorization')
    grant['files']['ja']['translation'] = True
    grant['recording']['durationMs'] += 1
    attempt('recording mismatch')
    grant['recording']['durationMs'] -= 1
    for data,error in [(b'\xff','encoded data'),(b'[00:61]0','timestamp'),(b'[00:05]5','out of range'),
                       (b'[ti:bad]\n[00:01]1','ti mismatch'),(b'[00:02]2','translation timestamp mismatch')]:
        (bundle/'ja.lrc').write_bytes(data)
        attempt(error)
    (bundle/'ja.lrc').write_text(payload)
    attempt()
    run('--check')
    attempt()
    assert len(list(dest.glob('*.lrc')))==3
    assert '"revision"' in (root/'js/songs.js').read_text()
    (bundle/'ja.lrc').write_text(payload+'3')
    run('--import','inbox',reject='refusing overwrite')
    assert (dest/'ja.lrc').read_text()==payload
    (dest/'ja.lrc').write_text(payload+'3')
    run('--check',reject='changed file')
    print('PASS offline import, UTF-8, permissions, recording, timing, metadata, revisions, no overwrite')
