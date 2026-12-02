(function(){
var q=document.getElementById('blog-q'); if(!q) return;
var items=[].slice.call(document.querySelectorAll('.qa')), cats=[].slice.call(document.querySelectorAll('.blog-cat')),
st=document.getElementById('blog-status'), none=document.getElementById('blog-none'),
chips=document.querySelector('.blog-chips'), tab='all', extra={}, PREVIEW=4, STEP=12;
var BANKS={'income-tax-questions-and-answers':'Income tax','gst-questions-and-answers':'GST','nri-taxation-questions-and-answers':'NRI taxation','tds-questions-and-answers':'TDS','tcs-questions-and-answers':'TCS','accounts-and-cfo-questions-and-answers':'Accounts and CFO','audit-questions-and-answers':'Audit','automation-questions-and-answers':'Automation'};
/* chips become filter buttons: All plus one per category */
var li=document.createElement('li'); chips.insertBefore(li,chips.firstChild);
var tot=items.length; li.innerHTML='<a href="#all">All <span class="count">'+tot+'</span></a>';
[].forEach.call(chips.querySelectorAll('a'),function(a){a.setAttribute('role','button');a.addEventListener('click',function(e){e.preventDefault();pick(a.getAttribute('href').slice(1));});});
/* each category: link to the full bank pages and a show-more button */
cats.forEach(function(c){
  var seen={},links=[]; [].forEach.call(c.querySelectorAll('.qa a'),function(a){var m=a.getAttribute('href').match(/blog\/([^\/]+)\//);if(m&&!seen[m[1]]){seen[m[1]]=1;links.push(m[1]);}});
  var d=document.createElement('p'); d.className='blog-banklinks';
  d.innerHTML='Full pages: '+links.map(function(s){return '<a href="'+s+'/">'+(BANKS[s]||s)+' questions and answers</a>';}).join(' · ');
  var h=c.querySelector('h2'); if(links.length) h.parentNode.insertBefore(d,h.nextSibling);
  var b=document.createElement('button'); b.type='button'; b.className='btn-more'; b.hidden=true;
  b.addEventListener('click',function(){extra[c.id]=(extra[c.id]||0)+(tab==='all'?1e6:STEP);run();});
  c.querySelector('.container').appendChild(b); c._more=b;
});
function pick(id){tab=id; extra={}; [].forEach.call(chips.querySelectorAll('li'),function(l){var on=l.firstChild.getAttribute('href')==='#'+id;l.classList.toggle('on',on);l.firstChild.setAttribute('aria-pressed',on);}); run(); if(history.replaceState) history.replaceState(null,'','#'+id);}
function run(){
  var terms=q.value.toLowerCase().split(/\s+/).filter(Boolean), searching=terms.length>0, shown=0;
  cats.forEach(function(c){
    var inTab=(tab==='all'||tab===c.id)||searching, lis=[].slice.call(c.querySelectorAll('.qa')), match=0,vis=0,
    limit=searching?1e9:(tab==='all'?PREVIEW:STEP)+(extra[c.id]||0);
    lis.forEach(function(l){var t=l.getAttribute('data-text'),ok=terms.every(function(w){return t.indexOf(w)>-1;});
      if(ok&&inTab){match++; l.hidden=vis>=limit; if(!l.hidden)vis++;} else l.hidden=true;});
    c.hidden=!(inTab&&match>0); shown+=inTab?match:0;
    var b=c.querySelector('.count'); b.textContent=searching?match+' of '+b.getAttribute('data-total'):b.getAttribute('data-total');
    var rest=match-vis; c._more.hidden=!(rest>0);
    if(rest>0) c._more.textContent=(tab==='all'?'Show all '+match:'Show '+Math.min(STEP,rest)+' more ('+rest+' left)');
    var bl=c.querySelector('.blog-banklinks'); if(bl) bl.hidden=searching;
  });
  none.hidden=shown>0;
  st.textContent=searching?shown+' result'+(shown===1?'':'s'):(tab==='all'?'Showing the first '+PREVIEW+' in each topic. Pick a topic or search to see more.':'');
}
q.addEventListener('input',run);
var p=new URLSearchParams(location.search).get('q'); if(p) q.value=p;
var h=(location.hash||'').slice(1); pick(h&&document.getElementById(h)&&/^cat-/.test(h)?h:'all');
})();
