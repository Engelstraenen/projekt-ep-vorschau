
import json,re,sys
sys.path.insert(0,'/tmp/ws11')
from wahrheit import wahrheit
tot=0;ok=0;diff=[]
def zahl(s,pat,g=1):
    m=re.search(pat,s); return int(m.group(g).replace('.','')) if m else None
for l in open(sys.argv[1]):
    d=json.loads(l)
    if not d['ok']: continue
    host=d['eingabe'].split('//')[1]
    w=wahrheit(host)
    P={p[0]:p[4] for p in d['punkte']}; S={p[0]:p[1] for p in d['punkte']}
    def chk(name,erwartet,ist,beleg=''):
        global tot,ok
        tot+=1
        if erwartet==ist: ok+=1
        else: diff.append((host,name,erwartet,ist,beleg))
    # Ablesen aus dem Text des Prüfprogramms
    i=P['kompression']; chk('kompression', (w['komp'] or 'keine').split(',')[0], 'keine' if 'unkomprimiert' in i else {'Brotli':'br'}.get(re.search(r'\((\w+)\)',i).group(1),re.search(r'\((\w+)\)',i).group(1)))
    i=P['caching']; chk('caching', w['cache'], 'verbot' if 'verbietet' in i else ('dauer' if 'Cache-Dauer vor' in i else ('pruef' if 'keine feste Speicherdauer' in i else 'keine')))
    i=P['viewport']; chk('viewport', w['viewport'], 'ok' if 'handytauglich' in i else ('ohne' if 'ohne width' in i else 'fehlt'))
    i=P['titel']; chk('titel-Länge', w['titel'], zahl(i,r'\((\d+) Zeichen\)') if 'Zeichen' in i else 0)
    i=P['beschreibung']; chk('beschreibung-Länge', w['desc'], zahl(i,r'(\d+) Zeichen') or 0)
    i=P['h1']; chk('h1-Anzahl', w['h1'], 0 if 'fehlt' in i else (1 if 'Genau eine' in i else zahl(i,r'Es gibt (\d+)')))
    i=P['alt']; 
    if 'keine Bilder' in i: chk('alt', (w['img'],w['noalt']), (0,0))
    else:
        m=re.search(r'Alle (\d+)',i); m2=re.search(r'(\d+) von (\d+)',i)
        chk('alt', (w['img'],w['noalt']), (int(m.group(1)),0) if m else (int(m2.group(2)),int(m2.group(1))))
    i=P['impressum']; chk('impressum', 'link' if w['impr'] else ('knopf' if w['impr_knopf'] else 'nein'), 'link' if 'Link ist vorhanden' in i else ('knopf' if 'Schaltfläche' in i else 'nein'))
    i=P['datenschutz']; chk('datenschutz', 'link' if w['dsch'] else ('knopf' if w['dsch_knopf'] else 'nein'), 'link' if 'Link zur Datenschutzerklärung ist' in i else ('knopf' if 'Schaltfläche' in i else 'nein'))
    i=P['kontakt']; art=set(); i=i if i.startswith('Gefunden') else ''
    if 'Telefon-Link' in i: art.add('tel')
    if 'Telefonnummer (nicht' in i: art.add('teltext')
    if 'E-Mail-Link' in i: art.add('mail')
    if 'E-Mail-Adresse (nicht' in i: art.add('mailtext')
    if 'Formular' in i and 'kein Formular' not in i: art.add('form')
    er=set()
    if w['tel']: er.add('tel')
    elif w['tel_text']: er.add('teltext')
    if w['mail']: er.add('mail')
    elif w['mail_text']: er.add('mailtext')
    if w['form']: er.add('form')
    chk('kontakt', er, art, str(w['form']))
    i=P['opengraph']; chk('opengraph', w['og'], 3 if 'gesetzt' in i else (zahl(i,r'\((\d) von 3') or 0))
    i=P['schema']; chk('schema', w['schema'], 'lokal' if S['schema']=='gruen' else ('keine' if 'keine strukturierten' in i else 'andere'))
    # Größe und Zeit nur anzeigen
    i=P['groesse']; kb=zahl(i,r'(\d+)(?: KB| MB)') ; 
    chk('groesse(KB)±10%', True, abs(((kb*1024) if 'KB' in i else 0 or 0)-w['bytes_kb']*1024) <= 0.1*max(w['bytes_kb']*1024,1) if 'KB' in i else True)
print(f'Vergleichspunkte: {tot}, übereinstimmend: {ok}, Abweichungen: {len(diff)}')
for x in diff: print('ABWEICHUNG',x)
