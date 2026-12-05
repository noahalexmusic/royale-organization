(async function(){
  const title=document.getElementById("article-title"),body=document.getElementById("article-body"),source=document.getElementById("article-source");
  try {
    const path=new URLSearchParams(location.search).get("article");
    const response=await fetch("/data/clash-royale-news.json",{cache:"no-store"});
    if(!response.ok)throw Error("Feed unavailable");
    const data=await response.json();
    const entry=data.articles.find(a=>{try{const u=new URL(a.url);return u.origin==="https://supercell.com"&&u.pathname.startsWith("/en/games/clashroyale/blog/")&&u.pathname===path;}catch{return false;}});
    if(!entry)throw Error("Article unavailable");
    const editorialResponse=await fetch("/data/news-editorial.json",{cache:"no-store"});
    const editorial=editorialResponse.ok?await editorialResponse.json():{};
    const coverage=Object.prototype.hasOwnProperty.call(editorial,path)?editorial[path]:null;
    title.textContent=entry.title.replace(/\s*×\s*Clash Royale\s*$/,"");
    if(coverage && typeof coverage.headline==="string") title.textContent=coverage.headline;
    document.title=title.textContent+" | TRO";
    body.style.whiteSpace="pre-line";
    if(coverage && typeof coverage.summary==="string") {
      body.textContent="Source publication date: "+coverage.publishedAt+"\n\n"+coverage.summary;
    } else body.textContent=typeof entry.summary==="string"&&entry.summary.trim()?entry.summary:"TRO's detailed editorial coverage of this announcement is not available yet. The original announcement is linked below.";
    source.href=entry.url;source.hidden=false;
  }catch{title.textContent="Article unavailable";body.textContent="Return to the news page to browse available announcements.";}
})();