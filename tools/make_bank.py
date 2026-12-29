"""Build Q&A bank pages from data/qa/<topic>.json and list each question in blog/index.html.
Usage: python tools/make_bank.py [topic ...]   (default: all files in data/qa)
JSON: slug,title,desc,crumb,service_url,service_name,h1,lead,status,cat (blog category id e.g. cat-tds),related,cta_title,cta_text,
items[{q,a,basis}]  - append new items at the end so ids (xxx-q<n>) stay stable."""
import json,sys,re,glob,os,subprocess,html,tempfile
names=sys.argv[1:] or [os.path.basename(p)[:-5] for p in sorted(glob.glob('data/qa/*.json'))]
e=lambda s:html.escape(s,quote=True)
idx=open('blog/index.html',encoding='utf-8').read()
sm=open('sitemap.xml',encoding='utf-8').read()
for n in names:
    d=json.load(open(f'data/qa/{n}.json',encoding='utf-8'))
    faq=[[it['q'],it['a']+f'<p><em>Basis: {it["basis"]}</em></p>'] for it in d['items']]
    spec=dict(slug=d['slug'],date=d['date'],modified=d.get('modified',d['date']),title=d['title'],desc=d['desc'],crumb=d['crumb'],service_url=d['service_url'],service_name=d['service_name'],h1=d['h1'],lead=d['lead'],status=d['status'],sections=d.get('sections',[]),faq=faq,related=d['related'],cta_title=d['cta_title'],cta_text=d['cta_text'])
    tf=os.path.join(tempfile.gettempdir(),'bank_spec.json'); json.dump(spec,open(tf,'w',encoding='utf-8'),ensure_ascii=False)
    subprocess.run([sys.executable,'-X','utf8','tools/make_post.py',tf],check=True)
    pre=d['slug'][:3]
    lis=''.join(f'<li class="qa" data-text="{e((it["q"]+" "+re.sub("<[^>]+>","",it["a"])).lower()[:300])}"><span class="qa-type">Q&amp;A</span><a href="../blog/{d["slug"]}/#{pre}-q{i+1}">{e(it["q"])}</a></li>' for i,it in enumerate(d['items']))
    blk=f'<!--bank:{d["slug"]}-->{lis}<!--/bank:{d["slug"]}-->'
    if f'<!--bank:{d["slug"]}-->' in idx:
        idx=re.sub(rf'<!--bank:{d["slug"]}-->.*?<!--/bank:{d["slug"]}-->',lambda m:blk,idx,flags=re.S)
    else:
        i=idx.index(f'id="{d["cat"]}"'); j=idx.index('<ul class="qa-list">',i)+len('<ul class="qa-list">')
        idx=idx[:j]+blk+idx[j:]
    loc=f'https://vazassociates.in/blog/{d["slug"]}/'
    if loc not in sm: sm=sm.replace('</urlset>',f'<url><loc>{loc}</loc><lastmod>{d["date"]}</lastmod></url>\n</urlset>')
# recount categories
tot=0
for m in list(re.finditer(r'<section class="section blog-cat" id="(cat-\w+)"',idx)):
    pass
def recount(idx):
    out=[];pos=0;total=0
    for m in re.finditer(r'<section class="section blog-cat" id="(cat-\w+)".*?</section>',idx,flags=re.S):
        seg=m.group(0);c=seg.count('class="qa"');total+=c;cid=m.group(1)
        seg=re.sub(r'(<span class="count" data-total=")\d+(">)\d+<',lambda x:f'{x.group(1)}{c}{x.group(2)}{c}<',seg)
        idx=idx.replace(m.group(0),seg)
        idx=re.sub(rf'(<a href="#{cid}">[^<]*<span class="count">)\d+',lambda x:x.group(1)+str(c),idx)
    return idx,total
idx,total=recount(idx)
import datetime as _dt
_t=_dt.date.today(); upd=f'<p class="reveal blog-updated" data-delay="1"><strong>Updated till {_t.day} {_t.strftime("%B %Y")}.</strong></p>'
if 'class="reveal blog-updated"' in idx: idx=re.sub(r'<p class="reveal blog-updated".*?</p>',lambda m:upd,idx)
else: idx=re.sub(r'(<p class="lead reveal" data-delay="1">Practical guides.*?</p>)',lambda m:m.group(1)+'\n    '+upd,idx,count=1,flags=re.S)
idx=re.sub(r'Search \d+ (guides|questions)',f'Search {total} questions',idx)
open('blog/index.html','w',encoding='utf-8',newline='\n').write(idx)
open('sitemap.xml','w',encoding='utf-8',newline='\n').write(sm)
print('total',total)
