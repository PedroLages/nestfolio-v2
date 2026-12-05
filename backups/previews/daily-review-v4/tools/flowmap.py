# Generates project/AuthFlow.dc.html: a flow map from separate placed elements (diagrams.md).
W,H=2880,1840; CW,CH=200,88; PITCH=336; X0=240
cx=lambda i: X0+PITCH*i
ROW=dict(A=210,B=390,C=570,D=850,E=1030,F=1210,G=1500,H=1680)
STROKE='#5B616B'
cards={}; els=[]; arrows=[]; labels=[]; n=[0]
def card(k,col,row,title,sub,kind='n'):
    l,t=cx(col),ROW[row]; cards[k]=(l,t,title)
    st={'n':'background: #FFFFFF; border: 1px solid #D3D6CE; color: #0E1013',
        'err':'background: #FFFFFF; border: 2px solid #B8300A; color: #0E1013',
        'wait':'background: #F7F8F5; border: 1.5px dashed #5B616B; color: #0E1013',
        'end':'background: #0E1013; border: 1px solid #0E1013; color: #F4F5F1',
        'note':'background: #F7F8F5; border: 1px solid #D3D6CE; color: #0E1013'}[kind]
    subc='#F4F5F1' if kind=='end' else '#3D424A'
    pre='<b style="color: #B8300A">Error · </b>' if kind=='err' else ''
    els.append(f'<div style="position: absolute; left: {l}px; top: {t}px; width: {CW}px; height: {CH}px; box-sizing: border-box; padding: 10px 14px; display: flex; align-items: center; text-align: left; border-radius: 14px; font-size: 14px; line-height: 18px; {st}"><span>{pre}<b>{title}</b><br><span style="font-size: 12.5px; color: {subc}">{sub}</span></span></div>')
def L(k): l,t,_=cards[k]; return l
def R(k): l,t,_=cards[k]; return l+CW
def T(k): return cards[k][1]
def Bm(k): return cards[k][1]+CH
def MY(k,f=.5): return cards[k][1]+round(CH*f)
def MX(k,f=.5): return cards[k][0]+round(CW*f)
def seg(x1,y1,x2,y2,head=False,aria=None,hidden=False):
    n[0]+=1; i=n[0]; hh=4 if head else 0
    if y1==y2:
        x,ln=min(x1,x2),abs(x2-x1); w,h=ln,8; left,top=x,y1-4
        d=f'M 0 4 L {ln-hh} 4' if x2>x1 else f'M {ln} 4 L {hh} 4'
    else:
        y,ln=min(y1,y2),abs(y2-y1); w,h=8,ln; left,top=x1-4,y
        d=f'M 4 0 L 4 {ln-hh}' if y2>y1 else f'M 4 {ln} L 4 {hh}'
    a='aria-hidden="true"' if hidden or not aria else f'role="img" aria-label="{aria}"'
    defs=(f'<defs><marker id="dc-arrow-head-filled-{i}" orient="auto" markerWidth="5" markerHeight="5" refX="2" refY="2" overflow="visible"><path d="M0 0 L4 2 L0 4 Z" fill="{STROKE}" stroke="none" style="stroke: none; fill: {STROKE}; fill: context-stroke"/></marker></defs>' if head else '')
    me=f' marker-end="url(#dc-arrow-head-filled-{i})"' if head else ''
    arrows.append(f'<svg {a} width="{w}" height="{h}" viewBox="0 0 {w} {h}" preserveAspectRatio="none" style="position: absolute; left: {left}px; top: {top}px; width: {w}px; height: {h}px; overflow: visible; fill: none; stroke: {STROKE}; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round">{defs}<path d="{d}"{me}></path></svg>')
def chain(pts,aria):
    for j in range(len(pts)-1):
        last=j==len(pts)-2
        seg(*pts[j],*pts[j+1],head=last,aria=aria if last else None,hidden=not last)
def lab(text,left,top,w):
    labels.append(f'<div style="position: absolute; left: {left}px; top: {top}px; width: {w}px; text-align: center; font-size: 13px; line-height: 16px; color: #3D424A">{text}</div>')
def hlab(text,xa,xb,y,above=True,w=None):
    w=w or len(text)*7+8; mid=(xa+xb)//2; lab(text,mid-w//2,y-28 if above else y+12,w)
def vlab(text,x,ya,yb,w=None,lines=1):
    w=w or len(text)*7+8; lab(text,x+12,(ya+yb)//2-8*lines,w)

# ---- lane 1: sign in
card('entry',0,'A','Signed out','Sign in · Create workspace · Explore sample')
card('email',1,'A','Email','Real label, kept on Esc and Back')
card('pk',2,'A','Passkey prompt','Face ID, Touch ID or PIN')
card('in',3,'A','Signed in','Private workspace')
card('back',4,'A','Same page and day','e.g. Holdings · Wed 2 Dec','end')
card('sample',0,'B','Read-only sample','No account; banner says so')
card('wrong',1,'B','Wrong code','Attempts left, boxes cleared','err')
card('code',2,'B','6-digit code','One input, paste-friendly')
card('locked',1,'C','Too many attempts','Paused 15 min, live countdown','err')
card('expired',2,'C','Code expired','10 min life; resend after 0:30','err')
card('offline',4,'C','Offline · any step','Returns to the same step; typed email kept','err')
card('nopk',3,'C','No passkey here','Returns to: a code by email, or your phone','err')
# phone passkey (cross-device QR): its own path, apart from the emailed code
card('qr',5,'B','Phone passkey (QR)','Browser shows its QR; confirm on the phone','wait')
card('pin',6,'B','Signed in','With the passkey on your phone')
card('here',7,'B','Add a passkey here?','Add · Not now')
card('pback',7,'C','Same page and day','e.g. Today · Wed 2 Dec','end')
card('unreach',5,'C','Couldn’t reach your phone','Bluetooth off or too far. Returns to: QR, or a code','err')
card('pcancel',6,'C','Cancelled on the phone','Nothing shared. Returns to: QR, or a code','err')

seg(R('entry'),MY('entry'),L('email')-1,MY('entry'),True,'From Signed out to Email, on Sign in'); hlab('Sign in',R('entry'),L('email'),MY('entry'))
seg(R('email'),MY('email'),L('pk')-1,MY('pk'),True,'From Email to Passkey prompt, on Continue'); hlab('Continue',R('email'),L('pk'),MY('email'))
seg(R('pk'),MY('pk'),L('in')-1,MY('in'),True,'From Passkey prompt to Signed in, when the device approves')
# into the phone path: from the passkey prompt (over the top) and from No passkey here (under row C)
TOPY=ROW['A']-48; GX1,GX2=R('back')+46,R('back')+96
chain([(MX('pk'),T('pk')),(MX('pk'),TOPY),(GX1,TOPY),(GX1,MY('qr',1/3)),(L('qr')-1,MY('qr',1/3))],'From Passkey prompt to Phone passkey (QR), on Use a passkey on your phone')
hlab('Use a passkey on your phone',MX('pk'),GX1,TOPY,w=200)
BOTY=Bm('nopk')+48
chain([(MX('nopk'),Bm('nopk')),(MX('nopk'),BOTY),(GX2,BOTY),(GX2,MY('qr',2/3)),(L('qr')-1,MY('qr',2/3))],'From No passkey here to Phone passkey (QR), on Use a passkey on your phone')
hlab('Use a passkey on your phone',MX('nopk'),GX2,BOTY,w=200)
seg(R('qr'),MY('qr',1/3),L('pin')-1,MY('qr',1/3),True,'From Phone passkey (QR) to Signed in, when you confirm on the phone'); hlab('phone confirms',R('qr'),L('pin'),MY('qr',1/3),w=112)
seg(R('pin'),MY('pin'),L('here')-1,MY('here'),True,'From Signed in with your phone to Add a passkey here'); hlab('offered once',R('pin'),L('here'),MY('pin'),w=104)
seg(MX('here'),Bm('here'),MX('here'),T('pback')-1,True,'From Add a passkey here to the same page and day, on Add or Not now'); vlab('either choice',MX('here'),Bm('here'),T('pback'))
seg(MX('qr',1/3),Bm('qr'),MX('qr',1/3),T('unreach')-1,True,'From Phone passkey (QR) to Couldn’t reach your phone, when Bluetooth is off or the phone is too far')
seg(MX('qr',2/3),T('unreach'),MX('qr',2/3),Bm('qr')+1,True,'From Couldn’t reach your phone back to Phone passkey (QR), on Try again'); vlab('Try again',MX('qr',2/3),Bm('qr'),T('unreach'))
lab('no reply',MX('qr',1/3)-12-64,(Bm('qr')+T('unreach'))//2-8,64)
GX3=R('qr')+68
chain([(R('qr'),MY('qr',2/3)),(GX3,MY('qr',2/3)),(GX3,MY('pcancel')),(L('pcancel')-1,MY('pcancel'))],'From Phone passkey (QR) to Cancelled on the phone, when you cancel on the phone')
vlab('cancelled on phone',GX3,MY('qr',2/3),MY('pcancel'),w=132); hlab('device approves',R('pk'),L('in'),MY('pk'),w=120)
seg(R('in'),MY('in'),L('back')-1,MY('back'),True,'From Signed in to the same page and day')
seg(MX('entry'),Bm('entry'),MX('entry'),T('sample')-1,True,'From Signed out to Read-only sample, on Explore sample'); vlab('Explore sample',MX('entry'),Bm('entry'),T('sample'))
seg(MX('pk'),Bm('pk'),MX('pk'),T('code')-1,True,'From Passkey prompt to 6-digit code, on Use a code instead'); lab('Use a code ·<br>no passkey',MX('pk')+12,(Bm('pk')+T('code'))//2-16,96)
# code -> signed in: right, along row B gap, up into Signed in
chain([(R('code'),MY('code',.25)),(MX('in'),MY('code',.25)),(MX('in'),Bm('in')+1)],'From 6-digit code to Signed in, when the code matches')
hlab('code matches',R('code'),MX('in'),MY('code',.25),above=False,w=100)
# code <-> wrong (thirds of facing edges)
seg(L('code'),MY('code',1/3),R('wrong')+1,MY('code',1/3),True,'From 6-digit code to Wrong code, when it does not match'); hlab('no match',R('wrong'),L('code'),MY('code',1/3))
seg(R('wrong'),MY('code',2/3),L('code')-1,MY('code',2/3),True,'From Wrong code back to 6-digit code, to try again'); hlab('try again',R('wrong'),L('code'),MY('code',2/3),above=False)
# code <-> expired (thirds of bottom/top)
seg(MX('code',1/3),Bm('code'),MX('code',1/3),T('expired')-1,True,'From 6-digit code to Code expired, after 10 minutes')
seg(MX('code',2/3),T('expired'),MX('code',2/3),Bm('code')+1,True,'From Code expired back to 6-digit code, on Send a new code'); lab('new code',MX('code',2/3)+12,(Bm('code')+T('expired'))//2-8,70)
lab('10 min',MX('code',1/3)-12-56,(Bm('code')+T('expired'))//2-8,56)
# wrong -> locked
seg(MX('wrong'),Bm('wrong'),MX('wrong'),T('locked')-1,True,'From Wrong code to Too many attempts, on the fifth wrong code'); vlab('5th wrong code',MX('wrong'),Bm('wrong'),T('locked'))
# locked -> sample (left then up)
chain([(L('locked'),MY('locked')),(MX('sample'),MY('locked')),(MX('sample'),Bm('sample')+1)],'From Too many attempts to Read-only sample, which stays open')
hlab('sample stays open',L('sample')+CW,L('locked'),MY('locked'),above=False,w=124)

# ---- lane 2: create workspace and first account
card('cemail',0,'D','Email','Create workspace · 1 of 3')
card('ccode',1,'D','6-digit code','2 of 3 · same errors as sign in')
card('offer',2,'D','Offer a passkey','3 of 3 · Add a passkey · Not now')
card('empty',3,'D','Add your first account','Private workspace, no accounts')
card('add',0,'E','Add account','Read-only connection or CSV')
card('broker',1,'E','Pick broker','Monogram tiles, no logos')
card('consent',2,'E','Consent','Reads holdings, cash, activity')
card('hand',3,'E','Hand-off and return','Approve at the broker','wait')
card('sync',4,'E','Syncing','Holdings, cash, then activity')
card('await',5,'E','Awaiting first data','Next close; no estimates','wait')
card('first',6,'E','First close','Measured from here on')
card('today',7,'E','Today','Opens on the new account','end')
card('upload',0,'F','CSV upload','Or the example file')
card('map',1,'F','Column mapping','6 of 6 matched')
card('preview',2,'F','Preview','Holdings + cash at 30 Nov')
card('confirm',3,'F','Confirm','Nothing saved before this')

chain([(L('entry'),MY('entry')),(120,MY('entry')),(120,MY('cemail')),(L('cemail')-1,MY('cemail'))],'From Signed out to Email in Create workspace, on Create workspace')
lab('Create<br>workspace',132,(MY('entry')+MY('cemail'))//2-16,80)
for a,b,t,w in [('cemail','ccode','Email me a code',None),('ccode','offer','code matches',100),('offer','empty','either choice',100)]:
    seg(R(a),MY(a),L(b)-1,MY(b),True,f'From {cards[a][2]} to {cards[b][2]}, on {t}'); hlab(t,R(a),L(b),MY(a),w=w if w else 120 if len(t)>14 else None)
gy=Bm('empty')+46
chain([(MX('empty'),Bm('empty')),(MX('empty'),gy),(MX('add'),gy),(MX('add'),T('add')-1)],'From Add your first account to Add account, on Add account')
lab('Add account',MX('empty')+12-200,gy-28,96)
for a,b,t in [('add','broker','connection'),('broker','consent','Continue'),('consent','hand','Continue'),('hand','sync','approved'),('sync','await','Continue'),('await','first','next close'),('first','today','Open Today')]:
    seg(R(a),MY(a),L(b)-1,MY(b),True,f'From {cards[a][2]} to {cards[b][2]}, on {t}'); hlab(t,R(a),L(b),MY(a),w=96)
seg(MX('add'),Bm('add'),MX('add'),T('upload')-1,True,'From Add account to CSV upload, on CSV import'); vlab('CSV import',MX('add'),Bm('add'),T('upload'))
for a,b,t in [('upload','map','file chosen'),('map','preview','Preview'),('preview','confirm','looks right')]:
    seg(R(a),MY(a),L(b)-1,MY(b),True,f'From {cards[a][2]} to {cards[b][2]}, on {t}'); hlab(t,R(a),L(b),MY(a),w=96)
chain([(R('confirm'),MY('confirm')),(MX('await'),MY('confirm')),(MX('await'),Bm('await')+1)],'From Confirm to Awaiting first data, on Confirm and import')
hlab('Confirm and import',R('confirm'),MX('await'),MY('confirm'),above=False,w=140)
# consent back to empty: Not now (loop up the top of consent? keep as note in its card)

# ---- lane 3: session
card('ended',0,'G','Workspace access ended','Session ended on Holdings · 2 Dec','err')
card('again',1,'G','Sign in','Passkey, or code if none')
card('same',2,'G','Same page and day','Holdings · Wed 2 Dec','end')
card('menu',0,'H','Account menu','Private workspace · you@example.com')
card('out',1,'H','Sign out?','Nothing is lost')
card('signedout',2,'H','Signed out','Back at the entry')
card('bann',4,'G','Any sample page','Slim banner: read-only sample')
card('bcreate',5,'G','Create workspace','Starts at Email, 1 of 3')
seg(R('ended'),MY('ended'),L('again')-1,MY('again'),True,'From Workspace access ended to Sign in'); hlab('Sign in',R('ended'),L('again'),MY('ended'))
seg(R('again'),MY('again'),L('same')-1,MY('same'),True,'From Sign in back to the same page and day'); hlab('signed in',R('again'),L('same'),MY('again'))
seg(R('menu'),MY('menu',1/3),L('out')-1,MY('menu',1/3),True,'From Account menu to Sign out confirmation'); hlab('Sign out',R('menu'),L('out'),MY('menu',1/3))
seg(L('out'),MY('menu',2/3),R('menu')+1,MY('menu',2/3),True,'From Sign out confirmation back to Account menu, on Cancel'); hlab('Cancel',R('menu'),L('out'),MY('menu',2/3),above=False)
seg(R('out'),MY('out'),L('signedout')-1,MY('signedout'),True,'From Sign out confirmation to Signed out, on Sign out'); hlab('Sign out',R('out'),L('signedout'),MY('out'))
seg(R('bann'),MY('bann'),L('bcreate')-1,MY('bcreate'),True,'From Any sample page to Create workspace, from the banner'); hlab('banner',R('bann'),L('bcreate'),MY('bann'))

bands=[(120,'Sign in · errors return to the step they came from',ROW['A']-90,ROW['C']+CH+80),(120,'Create workspace · first account',ROW['D']-90,ROW['F']+CH+40),(120,'Session',ROW['G']-90,ROW['H']+CH+40)]
bandhtml=[]
for x,name,t,b in bands:
    bandhtml.append(f'<div style="position: absolute; left: 88px; top: {t}px; width: {W-152}px; height: {b-t}px; border-radius: 24px; background: #FFFFFF; opacity: .55"></div>')
    labels.append(f'<div style="position: absolute; left: {X0}px; top: {t+20}px; font-family: \'Geist Mono\', monospace; font-size: 12px; letter-spacing: .08em; text-transform: uppercase; color: #3D424A">{name}</div>')
legend=f'<div style="position: absolute; left: {cx(4)}px; top: {ROW["H"]}px; width: 760px; display: flex; flex-wrap: wrap; gap: 10px 22px; font-size: 13px; color: #3D424A"><span style="display: inline-flex; align-items: center; gap: 8px"><span style="width: 18px; height: 14px; border-radius: 4px; border: 2px solid #B8300A; box-sizing: border-box"></span>Error: loss colour, icon and words in the product</span><span style="display: inline-flex; align-items: center; gap: 8px"><span style="width: 18px; height: 14px; border-radius: 4px; border: 1.5px dashed #5B616B; box-sizing: border-box"></span>Waiting: graphite, dashed, never amber</span><span style="display: inline-flex; align-items: center; gap: 8px"><span style="width: 18px; height: 14px; border-radius: 4px; background: #0E1013"></span>Where you land</span></div>'
title=f'<div style="position: absolute; left: 88px; top: 40px; font-size: 26px; font-weight: 620; letter-spacing: -0.02em; color: #0E1013">Sign in and onboarding · every path</div>'
body='\n'.join(bandhtml+arrows+[title]+els+labels+[legend])
html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Nestfolio · Sign-in flow map</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&amp;family=Geist+Mono:wght@400;500;600&amp;display=swap" rel="stylesheet">
<style>
body{{margin:0}}
</style>
</helmet>
<div style="position: relative; width: {W}px; height: {H}px; background: #F2F3EF; font-family: Geist, Inter, system-ui, sans-serif; color: #0E1013">
{body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{W},"height":{H}}}}}'>
class Component extends DCLogic {{
  renderVals() {{ return {{}}; }}
}}
</script>
</body>
</html>
'''
open('/home/claude/w/project/AuthFlow.dc.html','w').write(html)
print(len(arrows),'arrow segments',len(els),'cards')
