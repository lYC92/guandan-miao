"""Package our original Sound recordings into the self-contained app (NumPy)."""
import base64, io, json, wave
from pathlib import Path
import numpy as np

root=Path(__file__).resolve().parent
rate=24000
def read(name):
    with wave.open(str(root/'original'/name),'rb') as f:
        assert f.getsampwidth()==2 and f.getframerate()==rate*2
        stereo=np.frombuffer(f.readframes(f.getnframes()),'<i2').reshape(-1,f.getnchannels())
        x=stereo.mean(axis=1)/32768
        i=np.arange(-24,25)
        h=np.sinc(.455*i)*np.hanning(len(i))
        return np.convolve(x,h/h.sum(),'same')[::2]
def part(x,a,b):
    return x[round(rate*a):round(rate*b)].copy()
def wav(x,peak=.9,tail=.012):
    x=x.copy()
    n=int(rate*tail)
    x[:48]*=np.linspace(0,1,48)
    x[-n:]*=np.linspace(1,0,n)
    raw=io.BytesIO()
    with wave.open(raw,'wb') as f:
        f.setparams((1,2,rate,0,'NONE',''))
        f.writeframes(np.rint(x*(32766*peak/max(abs(x)))).astype('<i2').tobytes())
    return base64.b64encode(raw.getvalue()).decode()
groove=read('music-32s-abcb131d1e8b.wav')
fx=read('music-6s-87c9766f228e.wav')
punch=read('music-4.2s-09aebf86b5d1.wav')
# The same 8-second figure repeats. Crossfade the turnaround into its matching downbeat.
n=int(.14*rate)
w=np.linspace(0,1,n)
loop=groove[8*rate:].copy()
loop[-n:]=loop[-n:]*(1-w)+groove[8*rate-n:8*rate]*w
boom=part(punch,1.985,3.34)*.64
bass=part(fx,4.067,4.9)
boom[:len(bass)]+=bass
clips=dict(music=wav(loop,peak=.62,tail=.002),tap=wav(part(fx,.19,.34)),card=wav(part(fx,3.181,3.34)),deal=wav(part(punch,.57,1.31)),boom=wav(boom,tail=.09))
def rows(name,length):
    return read(name).reshape(-1,round(rate*length))
sing=rows("music-36s-62a4be5b8062.wav",1.5)
multi=rows("music-46.2s-6bce21b1a895.wav",1.65)
fix=rows("music-17s-f9479be89677.wav",1.7)
names=['one'+str(i) for i in range(15)]+['过','炸弹','四王炸','同花顺','三带二','连对','钢板','顺子','还贡']
takes=dict(zip(names,sing))
takes.update(zip(['pair'+str(i) for i in range(15)]+['three'+str(i) for i in range(13)],multi))
takes['还贡']=fix[7]
takes['四王炸']=fix[1]
takes['炸弹']=part(fix[1],.795,1.23)
# Timed takes from the three saved Mandarin voices. The second read
# includes complete single-card calls so short rank names are unambiguous.
def character(prefix,main,pickups,changes):
    source=list(rows(main,1.5))
    alt=rows(pickups,1.6)
    for dst,src in changes.items():
        source[dst]=alt[src]
    assert len(source)==len(keys)
    takes.update(zip((prefix+'_'+k for k in keys),source))
keys=list(takes)
character('sanhua','music-78s-a8fba50d9674.wav','music-35.2s-4719a64abd80.wav',{18:18})
character('daju','music-78s-f1557e8b12a9.wav','music-35.2s-5d7f0f2d8692.wav',{**{i:i for i in range(15)},15:15,16:17,18:18,20:20})
character('lanmao','music-78s-94bf9acb7f84.wav','music-35.2s-e299ebb99279.wav',{**{i:i for i in range(13) if i!=2},15:15,16:17})
# Compress the cadence without raising the pitch of the lower voice.
def fit(x,ratio,limit):
    y=np.interp(np.arange(0,len(x),ratio),np.arange(len(x)),x)
    length=min(round(limit*rate),len(y))
    if len(y)==length:return y
    hop,fade=480,360
    out=np.zeros(length)
    out[:hop+fade]=y[:hop+fade]
    for i in range(hop,length-fade,hop):
        n=min(hop+fade,length-i)
        center=round(i*(len(y)-n)/(length-n))
        if i+n==length:
            start=len(y)-n
        else:
            lo=max(0,center-170)
            z=y[lo:min(len(y)-n,center+170)+fade]
            a=out[i:i+fade]
            energy=np.cumsum(np.r_[0.,z*z])
            match=2*np.correlate(z,a)/(np.dot(a,a)+energy[fade:]-energy[:-fade]+1.e-8)
            start=lo+np.argmax(match-.0002*np.abs(np.arange(len(match))+lo-center))
        out[i:i+n]+=(y[start:start+n]-out[i:i+n])*np.minimum(1,np.arange(n)/fade)
    return out
# Trim gaps, reduce level differences and fit the longest calls between plays.
for name,x in takes.items():
    edges=np.flatnonzero(np.abs(x)>np.max(abs(x))*.014)
    x=x[max(0,edges[0]-840):edges[-1]+960]
    if '_' in name:
        ratio={'sanhua':1.085,'daju':.975,'lanmao':.805}[name.split('_')[0]]
        x=fit(x,ratio,.785)
    elif len(x)>rate*.855:
        x=np.interp(np.linspace(0,len(x)-1,round(rate*.855)),np.arange(len(x)),x)
    rms=np.sqrt(np.mean(x*x))
    peak=min(.89,.145*np.max(abs(x))/rms)
    clips[name]=wav(x,peak)
(root.parent/'audio-data.js').write_text('const TABLE_AUDIO='+json.dumps(clips,separators=(',',':'))+';\n',encoding='ascii')
print(len(clips),'audio clips packaged')
