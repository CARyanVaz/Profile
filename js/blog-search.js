(function(){
var q=document.getElementById('blog-q'); if(!q) return;
var items=[].slice.call(document.querySelectorAll('.qa')), cats=[].slice.call(document.querySelectorAll('.blog-cat')),
st=document.getElementById('blog-status'), none=document.getElementById('blog-none');
function run(){
  var terms=q.value.toLowerCase().split(/\s+/).filter(Boolean), shown=0;
  items.forEach(function(li){var t=li.getAttribute('data-text'),ok=terms.every(function(w){return t.indexOf(w)>-1;});li.hidden=!ok;if(ok)shown++;});
  cats.forEach(function(c){var n=c.querySelectorAll('.qa:not([hidden])').length;c.hidden=n===0;var b=c.querySelector('.count');b.textContent=terms.length?n+' of '+b.getAttribute('data-total'):b.getAttribute('data-total');});
  none.hidden=shown>0; st.textContent=terms.length?shown+' result'+(shown===1?'':'s'):'';
}
q.addEventListener('input',run);
var p=new URLSearchParams(location.search).get('q'); if(p){q.value=p;run();}
})();
