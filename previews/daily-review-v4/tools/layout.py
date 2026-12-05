import json,sys
p=sys.argv[1]; c=json.load(open(p))
rows=json.load(open('/home/claude/w/rows.json'))
c['pages']=[{"id":"review","name":"Daily Review"},{"id":"auth","name":"Sign in & onboarding"}]
B=c['boards']; order=c.setdefault('order',list(B.keys()))
def add(f,x,y,w,h,title,inter=False,fill=False):
    e={"x":x,"y":y,"w":w,"h":h,"title":title,"page":"auth"}
    if inter: e["is_interactive"]=True
    if fill: e["expand"]="fill"
    old=B.get(f,{}); 
    for k in ('locked','frameless','guides','radius'):
        if k in old: e[k]=old[k]
    B[f]=e
    if f not in order: order.append(f)
add('SignIn.dc.html',0,0,1440,1180,'Sign in · desktop',True,True)
add('SignInDark.dc.html',0,1300,1440,1180,'Sign in · desktop · dark',True,True)
add('SignInCard.dc.html',1520,0,460,720,'Component · SignInCard',True)
add('AccountMenu.dc.html',2060,0,360,340,'Component · AccountMenu',True)
add('AuthPhone.dc.html',2500,0,390,844,'Component · AuthPhone',True)
add('SampleBanner.dc.html',1520,924,1280,56,'Component · SampleBanner')
add('MainSample.dc.html',4480,0,1440,2720,'Today · read-only sample',True,True)
add('AuthFlow.dc.html',1520,1300,2880,1840,'Flow map · every path')
for i,(n,scr,t) in enumerate(rows):
    add(f'PhoneAuth{n}.dc.html',i*470,3800,390,844,f'{i+1:02d} · {t}',True)
    add(f'PhoneAuth{n}Dark.dc.html',i*470,5064,390,844,f'{i+1:02d} · {t} · dark',True)
N=c.setdefault('notes',{}); NO=c.setdefault('noteOrder',[])
def note(k,**v):
    v['page']='auth'; N[k]=v
    if k not in NO: NO.append(k)
note('auth-title',x=0,y=-300,text='Sign in · desktop',kind='title1',maxW=1440,w=240)
note('auth-comp-title',x=1520,y=-300,text='Components',kind='title1',maxW=1370,w=240)
note('auth-sample-title',x=4480,y=-300,text='Sample mode',kind='title1',maxW=1440,w=240)
note('auth-phone-title',x=0,y=3500,text='Phone flow · press Play on 01 to walk it',kind='title1',maxW=7440,w=240)
note('auth-phone-dark-title',x=0,y=4764,text='Phone flow · dark',kind='title1',maxW=7440,w=240)
note('auth-how',x=-640,y=0,w=560,fill='blue',text='Sign in, desktop. One page runs the whole thing: sign in, create a workspace, add the first account. The card on the right is the same SignInCard every screen uses. Try it: Sign in, type any email, Continue, then Continue in the device prompt (or Use a code instead). Any 6 digits sign in; 000000 is a wrong code, and five of those pause code sign-in for 15 minutes with a live countdown. The strip at the bottom starts the card from any state: session ended, wrong code, expired code, too many attempts, no passkey, offline, create workspace, first account. Once you are in, the header swaps the Signed out chip for the account menu. Esc or Back never loses the email you typed.')
note('auth-decisions',x=-640,y=820,w=560,fill='blue',text='Decisions. No passwords anywhere: passkey first, a 6-digit email code as the fallback, Apple and Google as plain labelled buttons (no logos we could not draw faithfully). We never say whether an email has an account: "If there’s a workspace for this email, we’ve sent a code." Every auth screen ends with the same line: Nestfolio only reads your accounts; it can’t trade or move money. Explore sample needs no account and is on the entry, locked, empty-workspace and session-ended screens. After sign-in you land where you were: the page and the day, not Today by default. Errors are the loss colour plus an icon plus words, announced, and focus moves to the field. Waiting (device prompt, broker hand-off, first close) is graphite with a dashed edge, never amber. No real names or emails: you@example.com.')
note('auth-flow-how',x=6000,y=900,w=560,fill='blue',text='Flow map. Every path and where each error goes back to. Red-edged cards are errors; dashed are waits; ink cards are where you land. Wrong code returns to the code with attempts left; an expired code returns to the code once a new one is sent; the fifth wrong code pauses code sign-in but the sample and your passkey still work; offline keeps you on the same step with your email kept.')
note('auth-phone-how',x=-640,y=3800,w=560,fill='blue',text='Phone flow, 390 × 844. Each screen is the same card at phone size inside AuthPhone. The buttons are prototype links, so Play walks it: Entry → Sign in → Email → passkey prompt (Use a code → Code → Wrong code → Too many attempts), or Create workspace → Offer a passkey → Empty workspace → Add account → Connection consent → Syncing → Awaiting first data → Today. Add account with CSV import goes to column mapping → preview → Awaiting. Session ended signs you back in to where you were. 16 is the account menu: Sign out asks once, says nothing is lost, and lands on the entry. Create workspace uses the same email and code screens as sign in (the desktop page shows them in create mode).')
note('auth-sample-how',x=6000,y=0,w=560,fill='blue',text='Sample mode. Explore sample opens Today with session = sample: a slim ink banner says you are looking at a read-only sample with Create workspace, and the header shows a Read-only sample chip and Sign in instead of the account menu. Today, Holdings, Activity and Accounts all have this session switch (Tweaks); signed in is the default, so their figures and layout are unchanged. Signed in, the header has the account menu beside Hide balances: Private workspace, you@example.com, Sign out with a confirm.')
json.dump(c,open(p,'w'),ensure_ascii=False,indent=1)
print('boards',len(B),'notes',len(N))
