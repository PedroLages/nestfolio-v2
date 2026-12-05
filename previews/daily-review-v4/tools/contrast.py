import sys
def L(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def ratio(a,b):
    la,lb=sorted([L(a),L(b)],reverse=True); return (la+0.05)/(lb+0.05)
PAIRS=[
 ('light · loss on white','#B8300A','#FFFFFF'),('light · loss on porcelain','#B8300A','#F2F3EF'),('light · loss on row hover','#B8300A','#F7F8F5'),
 ('hero · loss on ink (light theme)','#FF5E45','#0E1013'),('hero · loss on lifted panel (dark)','#FF5E45','#20242A'),
 ('dark · loss on card','#FF5E45','#16191E'),('dark · loss on raised','#FF5E45','#1C1F25'),('dark · loss on field tooltip','#FF5E45','#262B33'),
 ('light · pending label','#5B616B','#FFFFFF'),('dark · pending label','#A9AEB6','#16191E'),
 ('focus ring · ink on white (3:1 needed)','#0E1013','#FFFFFF'),('focus ring · ink on porcelain','#0E1013','#F2F3EF'),
 ('focus ring · light on ink panel','#F4F5F1','#0E1013'),('focus ring · light on dark card','#F4F5F1','#16191E'),
('light · gain in cell','#0A7A52','#FFFFFF'),('light · loss in cell','#B8300A','#FFFFFF'),
 ('light · start label','#5B616B','#FFFFFF'),('light · cell hover gain','#0A7A52','#F2F3EF'),('light · selected cell','#F2F3EF','#0E1013'),
 ('light · day note body','#3D424A','#F7F8F5'),('light · weekday heads','#5B616B','#FFFFFF'),('light · kbd','#3D424A','#F2F3EF'),
 ('light · no-detail card body','#5B616B','#FFFFFF'),('light · cash note','#0E1013','#FFFFFF'),
('dark · gain in cell','#3ECF8E','#16191E'),('dark · loss in cell','#FF5E45','#16191E'),
 ('dark · start label','#A9AEB6','#16191E'),('dark · cell hover gain','#3ECF8E','#0E1013'),('dark · selected cell','#0E1013','#F4F5F1'),
 ('light · theme control idle icon','#5B616B','#FFFFFF'),('light · theme control chosen','#F2F3EF','#0E1013'),
 ('dark · theme control idle icon','#A9AEB6','#16191E'),('dark · theme control chosen','#0E1013','#F4F5F1'),
 ('dark · day note body','#D5D8DD','#1C1F25'),('dark · kbd','#D5D8DD','#0E1013'),('dark · open 2 Dec button','#0E1013','#F4F5F1'),
 ('activity · light · moved text on white','#5436E8','#FFFFFF'),('activity · light · moved hero on porcelain','#5436E8','#F2F3EF'),
 ('activity · light · moved in detail panel','#5436E8','#F7F8F5'),('activity · light · moved tag on soft violet','#5436E8','#EEEBFF'),
 ('activity · light · gain in detail panel','#0A7A52','#F7F8F5'),('activity · light · secondary in detail panel','#5B616B','#F7F8F5'),
 ('activity · light · pending tag and amount','#5B616B','#FFFFFF'),
 ('activity · dark · moved text on card','#B3A6FF','#16191E'),('activity · dark · moved hero on page','#B3A6FF','#0E1013'),
 ('activity · dark · moved in detail panel','#B3A6FF','#1C1F25'),('activity · dark · moved tag on soft violet','#B3A6FF','#221D3A'),
 ('activity · dark · gain in detail panel','#3ECF8E','#1C1F25'),('activity · dark · loss in detail panel','#FF5E45','#1C1F25'),
 ('activity · dark · secondary in detail panel','#A9AEB6','#1C1F25'),
 ('accounts · light · needs-you amber on ink chip','#F5C26B','#0E1013'),('accounts · dark · needs-you amber on lifted chip','#F5C26B','#20242A'),
 ('accounts · light · hero secondary on ink','#A9AEB6','#0E1013'),('accounts · dark · hero secondary on lifted panel','#A9AEB6','#20242A'),
 ('accounts · dark · hero body on lifted panel','#D5D8DD','#20242A'),('accounts · dark · hero moved on lifted panel','#B3A6FF','#20242A'),
 ('accounts · dark · hero gain on lifted panel','#3ECF8E','#20242A'),('accounts · light · needs-you box note','#A9AEB6','#1C1F25'),
 ('accounts · dark · needs-you box note','#A9AEB6','#14171B'),('accounts · light · hero gain on ink','#3ECF8E','#0E1013'),
 ('performance · light · axis label over sample hatch','#5B616B','#E3E5DF'),('performance · dark · axis label over sample hatch','#A9AEB6','#2A2E35'),
 ('performance · light · chart chip text','#3D424A','#FFFFFF'),('performance · dark · chart chip text','#D5D8DD','#16191E'),
 ('performance · light · period idle on ink','#D5D8DD','#1C1F25'),('performance · dark · period idle on lifted','#D5D8DD','#14171B'),
 ('performance · period chosen','#0E1013','#F4F5F1'),('performance · light · hero note on ink','#D5D8DD','#0E1013'),
 ('performance · light · hero moved on ink','#B3A6FF','#0E1013'),('performance · light · tooltip secondary','#5B616B','#FFFFFF'),
 ('performance · dark · tooltip secondary','#A9AEB6','#16191E'),('performance · light · drawdown loss on card','#B8300A','#FFFFFF'),
 ('performance · light · axis label on sample tint','#5B616B','#F7F8F5'),('performance · dark · axis label on sample tint','#A9AEB6','#1A1D22'),
 ('auth · light · error text on error panel','#B8300A','#FBE8E2'),('auth · dark · error text on error panel','#FF5E45','#3A1D17'),
 ('auth · light · saved note on gain-soft','#0E1013','#E3F3EA'),('auth · dark · saved note on gain-soft','#F4F5F1','#17342A'),
 ('auth · light · disabled button text','#5B616B','#E3E5DF'),('auth · dark · disabled button text','#A9AEB6','#23272E'),
 ('auth · light · hint and placeholder on card','#5B616B','#FFFFFF'),('auth · dark · hint and placeholder on card','#A9AEB6','#16191E'),
 ('auth · light · device prompt secondary on raised','#5B616B','#F7F8F5'),('auth · dark · device prompt secondary on raised','#A9AEB6','#1C1F25'),
 ('auth · dark · primary button text','#0E1013','#F4F5F1'),('auth · light · primary button text','#F2F3EF','#0E1013'),
 ('auth · light · primary button hover','#F2F3EF','#3D424A'),('auth · dark · primary button hover','#0E1013','#D5D8DD'),
 ('auth · sample banner text on ink','#D5D8DD','#0E1013'),('auth · sample banner link on ink','#F4F5F1','#0E1013'),
 ('auth · ink panel facts label (light)','#A9AEB6','#0E1013'),('auth · ink panel facts label (dark, lifted)','#A9AEB6','#20242A'),
 ('auth · return box note on raised ink','#A9AEB6','#1C1F25'),('auth · dark · return box note','#A9AEB6','#14171B'),
 ('auth · flow map label on porcelain','#3D424A','#F2F3EF'),('auth · flow map error prefix on white','#B8300A','#FFFFFF'),
 ('auth · flow map ink card sub','#F4F5F1','#0E1013'),('auth · flow map waiting card text','#3D424A','#F7F8F5'),
 ('auth · phone menu secondary on sheet','#5B616B','#FFFFFF'),('auth · dark · phone menu secondary on sheet','#A9AEB6','#16191E'),
 ('phone QR · light · steps on browser mock','#3D424A','#F7F8F5'),('phone QR · dark · steps on browser mock','#D5D8DD','#1C1F25'),
 ('phone QR · light · QR placeholder label','#5B616B','#FFFFFF'),('phone QR · dark · QR placeholder label','#A9AEB6','#16191E'),
 ('phone QR · light · waiting text','#3D424A','#FFFFFF'),('phone QR · dark · waiting text','#D5D8DD','#16191E'),
 ('phone QR · light · step number on card','#0E1013','#FFFFFF'),('phone QR · dark · step number on card','#F4F5F1','#16191E'),
 ('settings · light · switch off track on card (UI 3:1)','#858B94','#FFFFFF'),('settings · dark · switch off track on card (UI 3:1)','#6B717B','#16191E'),
 ('settings · light · loss button text','#F2F3EF','#B8300A'),('settings · dark · loss button text','#0E1013','#FF5E45'),
 ('settings · light · error panel text','#B8300A','#FBEDE8'),('settings · dark · error panel text','#FF5E45','#2A1714'),
 ('bell · light · close icon on raised','#0A7A52','#F7F8F5'),('bell · dark · close icon on raised','#3ECF8E','#1C1F25'),
 ('bell · badge light','#F2F3EF','#0E1013'),('bell · badge dark','#0E1013','#F4F5F1'),
 ('waiting edge · light on white (UI 3:1)','#5B616B','#FFFFFF'),('waiting edge · light on porcelain','#5B616B','#F2F3EF'),('waiting edge · dark on card','#A9AEB6','#16191E'),
 ('field tooltip · dark text on raised','#F4F5F1','#1C1F25'),('phone confirm · amber on ink','#F5C26B','#0E1013'),
]
bad=0
for n,f,b in PAIRS:
    r=ratio(f,b); ok=r>=(3.0 if '3:1' in n else 4.5); bad+=not ok
    print(f"{'PASS' if ok else 'FAIL'} {r:5.2f}  {n}  {f} on {b}")
sys.exit(bad)
