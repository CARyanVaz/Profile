"""Create a blog post from the TDS-NRI post template (head, header, footer) with new copy.
Usage: python tools/make_post.py spec.json   (spec: slug,title,desc,crumb,service_url,service_name,h1,lead,status,sections[[h2,html]],faq[[q,a]],related[[url,label]],cta_title,cta_text)"""
import json,sys,re,html
sp=json.load(open(sys.argv[1],encoding='utf-8'))
t=open('blog/tds-nri-property-sale-mumbai/index.html',encoding='utf-8').read()
e=lambda s:html.escape(s,quote=True)
url=f"https://vazassociates.in/blog/{sp['slug']}/"
old='https://vazassociates.in/blog/tds-nri-property-sale-mumbai/'
head,rest=t.split('<script type="application/ld+json">',1)
tail=rest.split('</script>',1)[1]
head=head.replace(old,url)
head=re.sub(r'<title>.*?</title>',f"<title>{e(sp['title'])}</title>",head)
head=re.sub(r'(<meta (?:name="description"|property="og:description"|name="twitter:description") content=")[^"]*',lambda m:m.group(1)+e(sp['desc']),head)
head=re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*',lambda m:m.group(1)+e(sp['title']),head)
plain=lambda s:html.unescape(re.sub('<[^>]+>','',s))
ld={"@context":"https://schema.org","@graph":[
 {"@type":"Article","headline":sp['h1'],"description":sp['desc'],"mainEntityOfPage":url,"author":{"@type":"Person","name":"Ryan Vaz, FCA"},"publisher":{"@type":"Organization","name":"Vaz & Associates, Chartered Accountants"},"datePublished":sp['date'],"dateModified":sp['date']},
 {"@type":"FAQPage","mainEntity":[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":plain(a)}} for q,a in sp['faq']]}]}
head+='<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False)+'</script>'
pre=tail.split('<main id="main">',1)[0]
post=tail.split('</main>',1)[1]
secs=''.join(f'<section class="section"><div class="container" style="max-width:980px"><h2 class="reveal">{h}</h2>{b}</div></section>\n' for h,b in sp['sections'])
faq=''.join(f'<details id="{sp["slug"][:3]}-q{i+1}"><summary>{q}</summary><div class="answer">{a}</div></details>' for i,(q,a) in enumerate(sp['faq']))
rel=''.join(f'<li><a href="{u}">{l}</a></li>' for u,l in sp['related'])
main=f'''<main id="main">
<section class="page-hero"><div class="container">
<nav aria-label="Breadcrumb"><p class="eyebrow"><a href="../../services/">Services</a> / <a href="{sp['service_url']}">{sp['service_name']}</a> / {sp['crumb']}</p></nav>
<h1 class="reveal">{sp['h1']}</h1>
<p class="lead reveal" data-delay="1">{sp['lead']}</p>
<div class="btn-row"><a class="btn btn--primary" href="tel:+916366446161">Call me: +91 63664 46161</a><a class="btn btn--ghost" href="../../contact/">Request a call back</a></div>
<p class="reveal" data-delay="1">{sp['status']}</p>
</div></section>
{secs}<section class="section"><div class="container" style="max-width:980px"><div class="note"><strong>{sp['cta_title']}</strong><p>{sp['cta_text']}</p><div class="btn-row"><a class="btn btn--primary" href="tel:+916366446161">Call me: +91 63664 46161</a><a class="btn btn--ghost" href="../../contact/">Request a call back</a><a class="btn btn--ghost" href="https://wa.me/916366446161" target="_blank" rel="noopener">WhatsApp</a></div></div></div></section>
<section class="section" aria-labelledby="faq-title"><div class="container" style="max-width:980px"><h2 id="faq-title" class="reveal">Common questions</h2><div class="faq reveal">{faq}</div></div></section>
<section class="section"><div class="container"><h2 class="reveal" style="font-size:1.375rem">Related</h2><ul class="chips" style="margin-top:16px">{rel}</ul></div></section>
<section class="band" aria-labelledby="band-title"><div class="container"><h2 id="band-title">Contact</h2><p>Phone <a href="tel:+916366446161" style="color:#fff">+91 63664 46161</a> or email <a href="mailto:ryan@vazassociates.in" style="color:#fff">ryan@vazassociates.in</a>. Office opposite Maxus Mall, L.T. Road, Borivali West, Mumbai 400092. Work can also be handled remotely.</p><div class="btn-row"><a class="btn btn--primary" href="../../contact/">Contact page</a><a class="btn btn--ghost" href="https://wa.me/916366446161" target="_blank" rel="noopener">WhatsApp</a></div></div></section>
</main>'''
import os; os.makedirs(f"blog/{sp['slug']}",exist_ok=True)
open(f"blog/{sp['slug']}/index.html",'w',encoding='utf-8',newline='\n').write(head+pre+main+post)
print('ok',sp['slug'])
