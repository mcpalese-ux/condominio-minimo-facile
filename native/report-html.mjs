// Only report markup created by the application's textContent-based renderer.
export function reportHTML(paper){
 if(!paper||paper.tagName!=="ARTICLE")throw Error("Rendiconto non disponibile.");
 const doc=paper.ownerDocument,root=doc.createElement("article");
 const tags=new Set(["ARTICLE","DIV","H1","H2","H3","H4","P","SPAN","STRONG","B","EM","BR","TABLE","THEAD","TBODY","TFOOT","TR","TH","TD","UL","OL","LI","SMALL"]);
 function copy(source,target){
   for(const node of source.childNodes){
     if(node.nodeType===3){target.append(doc.createTextNode(node.textContent));continue}
     if(node.nodeType!==1||!tags.has(node.tagName))continue;
     const el=doc.createElement(node.tagName.toLowerCase());
     const classes=[...node.classList].filter(x=>/^(report-[a-z-]+|num|debt|credit)$/.test(x));if(classes.length)el.className=classes.join(" ");
     for(const a of ["colspan","rowspan"]){const v=node.getAttribute(a);if(v&&/^[1-9][0-9]?$/.test(v))el.setAttribute(a,v)}
     copy(node,el);target.append(el)
   }
 }
 copy(paper,root);
 const css="body{font-family:Arial,sans-serif;color:#172e32;font-size:10pt;margin:12mm}h2{font-size:17pt}h3{font-size:12pt}h2,h3{break-after:avoid}p{white-space:pre-wrap;overflow-wrap:anywhere}table{border-collapse:collapse;width:100%;font-size:8.5pt;margin:8px 0 16px}th,td{border:1px solid #dce5e2;padding:5px;text-align:left;overflow-wrap:anywhere}th{background:#e9f4f0}thead{display:table-header-group}tr{break-inside:avoid}.num{text-align:right}.report-kpis{display:flex;flex-wrap:wrap;gap:8px}.report-kpi{border:1px solid #dce5e2;padding:7px;min-width:28%;break-inside:avoid}.report-kpi strong{display:block}.report-note,.report-meta{font-size:9pt;color:#52666b}";
 return '<!doctype html><html lang="it"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>'+css+'</style></head><body>'+root.outerHTML+'</body></html>';
}
