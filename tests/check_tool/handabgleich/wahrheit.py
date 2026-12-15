
import re,sys,json,os,html as H
from html.parser import HTMLParser
LOKAL={'localbusiness','restaurant','dentist','physician','store','plumber','electrician','roofingcontractor','hairsalon','beautysalon','cafeorcoffeeshop','foodestablishment','autorepair','professionalservice','homeandconstructionbusiness','medicalbusiness','legalservice','attorney','accountingservice','bakery','barorpub','hotel','lodgingbusiness','medicalclinic','physiotherapy','generalcontractor','locksmith','movingcompany','housepainter','hvacbusiness','autodealer','automotivebusiness','shoestore','clothingstore','healthandbeautybusiness','daycare','childcare','sportsactivitylocation','entertainmentbusiness','financialservice','realestateagent','travelagency','veterinarycare','petstore','florist','gasstation','library','school','educationalorganization','organization_lokal'}
def lies(h):
    b=open(f'/tmp/ws11/roh/{h}.html','rb').read()
    hdr=open(f'/tmp/ws11/roh/{h}.hdr',encoding='latin-1',newline='').read().split('\r\n\r\n')
    hdr=[x for x in hdr if x.strip()][-1]
    hd={}
    for l in hdr.split('\r\n')[1:]:
        if ':' in l: k,v=l.split(':',1); hd[k.lower().strip()]=v.strip()
    m=re.search(r'charset=([\w-]+)',hd.get('content-type',''),re.I) or re.search(rb'charset=["\']?([\w-]+)',b[:4096],re.I)
    cs=(m.group(1).decode() if isinstance(m.group(1),bytes) else m.group(1)) if m else 'utf-8'
    try: t=b.decode(cs,'replace')
    except Exception: t=b.decode('utf-8','replace')
    return t,hd,len(b)
class P(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True); s.t=[];s.title='';s.title_done=False;s.in_title=False;s.meta={};s.h1=0;s.img=0;s.noalt=0;s.links=[];s.cur=None;s.btn=[];s.cb=None
        s.forms=[];s.cf=None;s.ld=[];s.in_ld=False;s.item=[];s.body_text=[];s.in_skip=0
    def handle_starttag(s,tag,a):
        a=dict((k,v or '') for k,v in a)
        if tag=='title' and not s.title_done: s.in_title=True
        if tag=='meta':
            k=(a.get('name') or a.get('property') or a.get('http-equiv') or '').lower()
            if k: s.meta.setdefault(k,a.get('content',''))
        if tag=='h1': s.h1+=1
        if tag=='img':
            s.img+=1
            if 'alt' not in a: s.noalt+=1
        if tag=='a': s.cur={'href':a.get('href'),'title':a.get('title',''),'txt':''}; s.links.append(s.cur)
        if tag=='button' or a.get('role')=='button' or 'onclick' in a: s.cb={'txt':''}; s.btn.append(s.cb)
        if tag=='form': s.cf={'a':a,'ta':0,'inp':[]}; s.forms.append(s.cf)
        if tag=='textarea' and s.cf is not None: s.cf['ta']+=1
        if tag=='input' and s.cf is not None: s.cf['inp'].append(a)
        if tag=='script' and 'ld+json' in a.get('type','').lower(): s.in_ld=True; s.ld.append('')
        if tag in('script','style','noscript'): s.in_skip+=1
        if 'itemtype' in a: s.item.append(a['itemtype'])
    def handle_endtag(s,tag):
        if tag=='title' and s.in_title: s.in_title=False; s.title_done=True
        if tag=='a': s.cur=None
        if tag in('button',): s.cb=None
        if tag=='form': s.cf=None
        if tag=='script': s.in_ld=False
        if tag in('script','style','noscript') and s.in_skip: s.in_skip-=1
    def handle_data(s,d):
        if s.in_title: s.title+=d
        if s.cur is not None: s.cur['txt']+=d
        if s.cb is not None: s.cb['txt']+=d
        if s.in_ld: s.ld[-1]+=d
        if not s.in_skip: s.body_text.append(d)
def typen(x,out):
    if isinstance(x,dict):
        ty=x.get('@type')
        if ty: out.update(t.lower() for t in (ty if isinstance(ty,list) else [ty]))
        for v in x.values(): typen(v,out)
    elif isinstance(x,list):
        for v in x: typen(v,out)
def wahrheit(h):
    t,hd,n=lies(h); p=P(); p.feed(t)
    w={}
    w['bytes_kb']=round(n/1024)
    w['komp']=hd.get('content-encoding','')
    cc=hd.get('cache-control','').lower()
    w['cache']='verbot' if 'no-store' in cc else 'dauer' if (re.search(r'(?<![\w-])max-age=[1-9]',cc) or ('expires' in hd and 'no-store' not in cc and 'max-age=0' not in cc)) else ('pruef' if ('etag' in hd or 'last-modified' in hd) else 'keine')
    w['viewport']='ok' if 'device-width' in p.meta.get('viewport','') else ('ohne' if 'viewport' in p.meta else 'fehlt')
    w['titel']=len(re.sub(r'\s+',' ',p.title).strip())
    w['desc']=len(re.sub(r'\s+',' ',p.meta.get('description','')).strip())
    w['h1']=p.h1
    w['img']=p.img; w['noalt']=p.noalt
    def hay(l): return ((l['href'] or '')+' '+l['txt']+' '+l['title']).lower()
    w['impr']=any(re.search(r'impressum|imprint|legal[ -]?notice|anbieterkennzeichnung',hay(l)) for l in p.links)
    w['dsch']=any(re.search(r'datenschutz|privacy|data-protection|dsgvo',hay(l)) for l in p.links)
    w['impr_knopf']=(not w['impr']) and any(re.search(r'impressum|imprint',b['txt'].lower()) and len(b['txt'].strip())<=60 for b in p.btn)
    w['dsch_knopf']=(not w['dsch']) and any(re.search(r'datenschutz|privacy',b['txt'].lower()) and len(b['txt'].strip())<=60 for b in p.btn)
    w['tel']=any((l['href'] or '').lower().startswith('tel:') for l in p.links)
    w['mail']=any((l['href'] or '').lower().startswith('mailto:') for l in p.links)
    txt=re.sub(r'\s+',' ',''.join(p.body_text))
    w['tel_text']=(not w['tel']) and bool(re.search(r'(?:tel(?:efon)?|fon|mobil|handy)[\s.:]*(?:\+49|0049|\(?0\)?)[\s\d()/.\-]{7,}',txt,re.I))
    w['mail_text']=(not w['mail']) and bool(re.search(r'[\w.%+\-]+\s?(?:@|\[at\]|\(at\))\s?[\w.\-]+\.[a-z]{2,}',txt,re.I))
    fo=[]
    for f in p.forms:
        k=' '.join(f['a'].get(x,'') for x in('role','action','id','class','name')).lower()
        if re.search(r'search|suche|find|query',k) or any(i.get('type','').lower()=='search' for i in f['inp']): continue
        felder=[i for i in f['inp'] if i.get('type','text').lower() in('text','email','tel') and not re.fullmatch(r'q|s|search|suche|suchbegriff|query|keyword|term',i.get('name',''),re.I)]
        if f['ta'] or len(felder)>=2: fo.append((f['a'].get('action','')[:40],f['ta'],len(felder)))
    w['form']=fo
    w['og']=sum(1 for k in('og:title','og:description','og:image') if p.meta.get(k))
    ty=set()
    for j in p.ld:
        try: typen(json.loads(j),ty)
        except Exception: pass
    ty|={i.rstrip('/').split('/')[-1].lower() for i in p.item}
    w['schema']='lokal' if ty&LOKAL else ('andere' if ty else 'keine')
    w['js_only']=len(txt)<300
    return w
