"""Resolve every PubMed ID cited in site/content.js, content_ext.js and content_tracts.js to its citation -> site/refs.js. Fails if an ID does not exist."""
import re, json, requests, os, time
S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/'); t=open(S+'content.js').read()+open(S+'content_ext.js').read()+' r:[35995773,29116093]'+open(S+'content_tracts.js').read()
ids=sorted({i for b in re.findall(r'\b[rp]:\[([\d,\s]+)\]|,\[([\d,]+)\]\)|gap\.r=\[(\d+)\]',t) for b in b for i in re.findall(r'\d+',b)},key=int)
D={}
for k in range(0,len(ids),100):
    for _ in range(5):
        d=requests.post('https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi',data=dict(db='pubmed',id=','.join(ids[k:k+100]),retmode='json'),timeout=40).json().get('result')
        if d: break
        time.sleep(2)
    for i in ids[k:k+100]:
        x=d[i]; assert 'error' not in x,i
        n=len(x['authors']); D[i]=[x['sortfirstauthor'].title() if x['sortfirstauthor'].isupper() else x['sortfirstauthor'],n,x['pubdate'][:4],x['title'],x['source'],next((a['value'] for a in x['articleids'] if a['idtype']=='doi'),'')]
    time.sleep(.4)
open(S+'refs.js','w').write('self.REFS='+json.dumps(D,ensure_ascii=False,indent=0)+';\n'); print(len(D))
for i,x in D.items(): print(i,x[0],x[2],x[3][:90])
