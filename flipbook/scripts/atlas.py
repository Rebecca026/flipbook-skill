#!/usr/bin/env python3
"""Compile a destination-specific bilingual atlas. Python 3.9+, no network."""
import argparse,base64,hashlib,json,math,re,zipfile
from pathlib import Path
from urllib.parse import urlsplit
ASSETS = Path(__file__).resolve().parent.parent/'assets'
PLAYER = ASSETS/'player'
def get(p): return p.read_text(encoding='utf-8')
def write(p,s):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s,encoding='utf-8')
def encoded(p):return base64.b64encode(p.read_bytes()).decode('ascii')
def dump(d):return json.dumps(d,indent=2,ensure_ascii=False)+'\n'
def demand(test,msg):
    if not test:raise ValueError(msg)
def ident(s):
    demand(isinstance(s,str) and re.fullmatch('[a-z][a-z0-9_]{0,55}',s) and s not in ('constructor','prototype','tostring','valueof'),f'Invalid identifier {s!r}')
def number(n):return type(n) in (int,float) and math.isfinite(n)
def point(v,where):
    demand(isinstance(v,list) and len(v)==2 and all(number(x) and 0<=x<=100 for x in v),where+' needs [x,y] as percentages')
def words(d,keys,where):
    demand(isinstance(d,dict),where+' needs an object')
    for k in keys.split():
        demand(isinstance(d.get(k),str) and d[k].strip(),f'{where}.{k} needs text')
def unique(items):
    result={}
    for key,val in items:
        demand(key not in result,'Duplicate field '+key)
        result[key]=val
    return result
def inspect_text(d):
    if isinstance(d,dict):
        for v in d.values():inspect_text(v)
    if isinstance(d,list):
        for v in d:inspect_text(v)
    if isinstance(d,str):demand(not re.search(r'[<>"\x00-\x08]',d),'Use plain text and typographic quotes in atlas content')
def init(args):
    folder=args.folder
    path=folder/'atlas.json'
    demand(not path.exists(),'atlas.json exists, choose a fresh folder')
    ident(args.key)
    for sub in ['audio','plates']:(folder/sub).mkdir(parents=True,exist_ok=True)
    meta=dict(key=args.key,kind=args.kind,en=args.en,zh=args.zh,level=args.level,voice=args.voice,sources=[])
    first=dict(en=args.en,zh=args.zh,ex='',cn='',art='',focus=[66,48],spots=[],motion=[])
    write(path,dump(dict(meta=meta,pages=dict(home=first),words={},tour=['home'])))
    print(path)
def load(folder):
    data=json.loads(get(folder/'atlas.json'),object_pairs_hook=unique)
    m,p,w,route=(data[x] for x in ['meta','pages','words','tour'])
    words(m,'key kind en zh level voice','meta');ident(m['key'])
    demand(m['kind'] in ['city','country','region'],'kind must be city, country or region')
    demand(m['voice'] in ('en-US','en-GB','en-CA','en-AU','en-NZ','en-IN','en-SG','en-IE'),'Expected an English voice locale')
    demand(isinstance(p,dict) and 'home' in p,'Need a home scene')
    for name,page in p.items():
        ident(name);words(page,'en zh art',name)
    demand(isinstance(w,dict),'words must be a dictionary')
    for name,word in w.items():ident(name);words(word,'en zh ex cn',name)
    demand(isinstance(route,list) and route and route[0]=='home','tour must begin at home')
    return data
def speech(data):
    return {pref+k:v[field] for section,pairs in [('pages',[('p','en'),('f','ex')]),('words',[('w','en'),('s','ex')])] for k,v in data[section].items() for pref,field in pairs if v.get(field)}
def brief(args):
    d=load(args.folder)
    m=d['meta']
    text=get(ASSETS/'direction.txt').strip()
    lines=['# '+m['zh']+' · '+m['en'],'','将每节作为一个独立画面的提示词。图片文件按小标题命名。']
    for k,v in d['pages'].items():
        lines.extend(['','## '+k,'',text,'Location and context: '+m['en']+' ('+m['kind']+'). '+v['art']])
    write(args.folder/'plates.md','\n'.join(lines)+'\n')
    write(args.folder/'speech.json',dump(speech(d)))
    print('Created plates.md and speech.json in',args.folder)
def validate(d):
    inspect_text(d)
    m,p,w,route=(d[x] for x in ['meta','pages','words','tour'])
    for key in ['credits']:
        if key in m:words(m,key,'meta')
    links=m.setdefault('sources',[])
    for title,url in links:
        demand(isinstance(title,str) and urlsplit(url).scheme=='https' and urlsplit(url).hostname and not re.search(r'\s',url),'Use a source name and a public HTTPS URL')
    if not links:print('Review: no external sources listed.')
    used=set();edges={};entry={}
    for name,page in p.items():
        words(page,'en zh ex cn',name)
        for field in ['short','aliases']:
            if field in page:words(page,field,name)
        point(page.get('focus',[67,50]),name)
        edges[name]=set();local=set();count=0;labels=0
        demand(isinstance(page.get('spots'),list),name+' needs spots')
        for s in page['spots']:
            id=s['id'];ident(id)
            where=f'{name}/{id}'
            demand(id in w and id not in local,where+' missing word or duplicated hotspot')
            local.add(id);used.add(id)
            for field in ['title','caption']:
                if field in s:words(s,field,where)
            point([s['x'],s['y']],where)
            demand(s['x']>29,where+' under left column')
            for k,r in [('rx',4),('ry',6)]:
                n=s.setdefault(k,r)
                demand(number(n) and 0<n<=50,where+' invalid radius')
            if 'to' in s:
                dest=s['to']
                demand(dest in p and dest!=name,where+' unknown or self destination')
                edges[name].add(dest)
            if 'label' in s:
                point(s['label'],where);labels+=1
                demand(s['label'][0]>=31,where+' label under left column')
            if s.get('quiz',True):count+=1
        demand(count>=3,name+' needs three distinct visible quiz objects')
        demand(labels>=1,name+' needs a visible entry label')
        demand(edges[name],name+' has no onward path')
        more=page.get('more',[])
        demand(isinstance(more,list) and len(more)<=4 and all(k in p and k!=name for k in more),name+' invalid related pages')
        motion=page.get('motion')
        demand(isinstance(motion,list) and any(a.get('type')!='foreground' for a in motion),name+' needs scene motion')
        attached=set()
        for a in motion:
            typ=a['type'];where=name+' '+typ
            demand(typ in 'people birds boat car bus ripples steam light motes butterfly clock gear pendulum fountain foreground'.split(),'Unknown motion '+where)
            if typ=='foreground':a.setdefault('at',[0,0]);demand('clip' in a,where+' needs clip')
            point(a['at'],where)
            if typ in 'people birds boat car bus ripples motes pendulum'.split():
                point(a['end'],where);demand(a['end']!=a['at'],where+' empty path')
            if typ in ['car','boat','bus']:
                demand(abs(a['end'][0]-a['at'][0])>=2,where+' needs a predominantly horizontal path')
            if 'clip' in a:
                demand(3<=len(a['clip'])<=64,where+' needs a polygon')
                for xy in a['clip']:point(xy,where)
            if 'id' in a:
                demand(a['id'] in local and typ in ['boat','car','bus','pendulum'] and a['id'] not in attached,where+' needs a unique moving target')
                attached.add(a['id'])
            for key in ['size','ratio','seconds','count','speed','phase','tilt']:
                if key in a:demand(number(a[key]) and abs(a[key])<=100,where+' invalid '+key)
            for key in ['size','ratio','seconds','count']:
                if key in a:demand(a[key]>0,where+' nonpositive '+key)
            if 'count' in a:demand(type(a['count'])==int and (typ!='gear' or a['count']>=8),where+' invalid count')
            if 'back' in a:demand(re.fullmatch('#[A-Fa-f0-9]{6}',a['back']),where+' invalid colour')
    demand(set(w)==used,'Unused words '+str(sorted(set(w)-used)))
    frontier=['home'];found=set()
    while frontier:
        a=frontier.pop()
        if a not in found:
            found.add(a);frontier.extend(edges[a]-found)
    demand(found==set(p),'Scenes not reachable by clicking the art '+str(sorted(set(p)-found)))
    demand(len(set(route))>=min(4,len(p)) and len(route)>=2,'tour should demonstrate the main route')
    for x,y in zip(route,route[1:]):demand(y in edges[x],f'Tour step {x} -> {y} needs a clickable hotspot')
    if len(p)<4:print('Review: a small sample, not a multi-level atlas.')
    print(f"{len(p)} scenes · {sum(len(s['spots']) for s in p.values())} hotspots · {len(w)} words · tour "+' → '.join(route))
def dataurl(path,family):
    m={'.webp':'webp','.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.mp3':'mpeg','.wav':'wav'}[path.suffix.lower()]
    demand(path.is_file() and path.stat().st_size>80,'Missing or empty '+str(path))
    with path.open('rb') as f:h=f.read(16)
    if family=='image':
        demand((m=='webp' and h[8:12]==b'WEBP') or (m=='png' and h.startswith(b'\x89PNG')) or (m=='jpeg' and h.startswith(b'\xff\xd8')),str(path)+' invalid image')
    else:
        demand((m=='wav' and h[8:12]==b'WAVE') or (m=='mpeg' and (h.startswith(b'ID3') or (h[0]==255 and h[1]&224==224))),str(path)+' invalid audio')
    return f'data:{family}/{m};base64,'+encoded(path)
def media(folder,key,kind,exts):
    paths=[folder/(key+'.'+ext) for ext in exts.split() if (folder/(key+'.'+ext)).is_file()]
    demand(len(paths)<=1,'Multiple assets with id '+key)
    if not paths:return None
    demand(paths[0].resolve().parent==folder.resolve(),'Media outside project')
    return dataurl(paths[0],kind)
def build(args):
    d=load(args.folder);validate(d)
    images={};audio={};hashes=set()
    for k,page in d['pages'].items():
        src=media(args.folder/'plates',k,'image','webp png jpg jpeg')
        demand(src,'Missing plate '+k)
        h=hashlib.sha256(src.encode()).digest();demand(h not in hashes,'Repeated illustration for '+k)
        hashes.add(h);images[k]=src;del page['art']
    manifest=speech(d)
    for k in manifest:
        src=media(args.folder/'audio',k,'audio','mp3 wav')
        if src:audio[k]=src
    missing=len(manifest)-len(audio)
    if missing:
        demand(not args.require_audio,str(missing)+' missing audio clips')
        print('Device voice fallback for',missing,'of',len(manifest),'clips')
    else:print('Embedded audio',len(audio))
    demand(args.out.suffix.lower()=='.html','Output filename must end in .html')
    if args.studio:demand(args.studio.suffix.lower()=='.zip','Studio filename must end in .zip')
    obj={k:v for k,v in [('BOOK',d),('I',images),('A',audio)]}
    data='\n'.join('const '+k+'='+json.dumps(v,ensure_ascii=False,separators=(',',':'),allow_nan=False).replace('<','\\u003c')+';' for k,v in obj.items())
    scripts=['icons','app','motion','travel','live','interact']
    scripts='\n'.join(get(PLAYER/(k+'.js')) for k in scripts)
    out=get(PLAYER/'layout.html').replace('/*STYLE*/',get(PLAYER/'style.css')).replace('/*FONT*/',encoded(PLAYER/'fonts/Fraunces.ttf')).replace('<!--OFL-->','<!--'+get(PLAYER/'fonts/OFL.txt')+'-->').replace('/*SCRIPT*/',scripts).replace('/*GLOBALS*/',data)
    write(args.out,out);print('Wrote',args.out,len(out.encode()),'bytes')
    if args.studio:
        args.studio.parent.mkdir(parents=True,exist_ok=True)
        with zipfile.ZipFile(args.studio,'w',zipfile.ZIP_DEFLATED) as z:
            z.writestr('Atlas/Atlas.html',out)
            z.write(ASSETS/'serve.py','Atlas/serve.py')
            z.write(ASSETS/'studio.md','Atlas/使用说明.md')
            z.writestr('Atlas/atlas.json',dump(load(args.folder)))
            for sub in ['plates','audio']:
                for file in (args.folder/sub).glob('*'):
                    if file.stem in (images if sub=='plates' else audio) and file.suffix in ['.webp','.png','.jpg','.jpeg','.mp3','.wav'] and not file.is_symlink():z.write(file,'Atlas/'+sub+'/'+file.name)
        print('Wrote',args.studio)
def main():
    cli=argparse.ArgumentParser(description=__doc__)
    modes=cli.add_subparsers(dest='op',required=True)
    for cmd in ['init','brief','check','build']:
        a=modes.add_parser(cmd)
        a.add_argument('folder',type=Path)
        if cmd=='init':
            for k in ['en','zh','key']:a.add_argument('--'+k,required=True)
            a.add_argument('--kind',choices=['city','country','region'],default='city')
            a.add_argument('--level',default='小学英语 A1')
            a.add_argument('--voice',default='en-GB')
        if cmd=='build':
            a.add_argument('--out',type=Path,required=True)
            a.add_argument('--studio',type=Path)
            a.add_argument('--require-audio',action='store_true')
    args=cli.parse_args()
    try:
        if args.op=='check':validate(load(args.folder))
        else:{'init':init,'brief':brief,'build':build}[args.op](args)
    except (ValueError,KeyError,OSError,TypeError,IndexError,AttributeError) as e:cli.error(str(e))
if __name__=='__main__':main()
