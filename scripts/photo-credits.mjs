import {readFileSync,writeFileSync} from 'node:fs';
import {landmarkFigure,verifiedLandmarks} from '../src/landmark-media.js';
import {publicHeader,publicFooter} from '../src/shared.js';
const robots = readFileSync('dist/index.html','utf8').includes('content="noindex') ? '<meta name="robots" content="noindex,follow">' : '';
const entries=Object.keys(verifiedLandmarks).map(code=>landmarkFigure(code).match(/<strong>.*?<\/small>/)?.[0]).filter(Boolean);
writeFileSync('dist/photo-credits.html','<!doctype html><html lang="en"><meta charset="utf-8">'+robots+'<meta name="viewport" content="width=device-width,initial-scale=1"><title>Destination photo credits | Shiksha Guide</title><link rel="stylesheet" href="/visa-hub-nav.css"><script src="/sg-preferences.js"></script>'+publicHeader()+'<main style="max-width:74ch;margin:2rem auto;padding:1rem"><h1>Destination photo credits</h1>'+entries.map(x=>'<p>'+x+'</p>').join('')+'</main>'+publicFooter()+'</html>');

const articles=JSON.parse(readFileSync('dist/blog-manifest.json','utf8'));
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const cards=articles.map(a=>'<article class="sg-service-card" data-browse><small>'+escape(a.category)+' · '+Math.ceil(a.words/220)+' min read</small><h2><a href="/'+escape(a.path)+'">'+escape(a.title)+'</a></h2></article>').join('');
const index='<!doctype html><html lang="en"><head><meta charset="utf-8">'+robots+'<meta name="viewport" content="width=device-width,initial-scale=1"><title>Travel and study blogs | Shiksha Guide</title><link rel="stylesheet" href="/visa-hub-nav.css"><script src="/sg-preferences.js"></script></head><body>'+publicHeader('/travel-essentials/')+'<main class="sg-blog-index"><section class="sg-scene sg-directory-hero"><div><h1>Travel and study blogs</h1><label>Search by destination or topic <input type="search" id="article-query"></label></div></section><p role="status"></p><section class="sg-service-cards">'+cards+'</section></main>'+publicFooter()+'<script>const input=document.querySelector("#article-query");input.oninput=()=>{let total=0;for(const card of document.querySelectorAll("[data-browse]")){card.hidden=!card.textContent.toLowerCase().includes(input.value.trim().toLowerCase());if(!card.hidden)total++}document.querySelector("[role=status]").textContent=total+" articles"};input.oninput()</script></body></html>';
writeFileSync('dist/blogs.html',index);
for(const a of articles){
 const path='dist/'+a.path;
 const related=articles.filter(x=>x.country===a.country&&x.category===a.category&&x.id!==a.id).slice(0,3);
 const after='<section class="shell sg-related"><h2>Related articles</h2><ul>'+related.map(x=>'<li><a href="/'+escape(x.path)+'">'+escape(x.title)+'</a></li>').join('')+'</ul><a href="/blogs.html">All blogs</a></section>';
 const html=readFileSync(path,'utf8').replace('<footer class="sg-footer">',()=>after+'<footer class="sg-footer">');
 writeFileSync(path,html);
}
