import re,unicodedata,difflib
LOOSE={'에… 에… 에취!':.4,'슈우웅!':.45,'하아암… 졸려요.':.6}
def norm(s):
    s=re.sub('[^가-힣]','',s)
    for a,b in [('네에','네'),('예에*','네'),('으응','응'),('하아암','하암'),('우와아','우와'),('와아','와'),('으아앙','으앙'),('쪼끔','조금'),('히잉',''),('힝',''),('이잉',''),('헤헤',''),('히히',''),('헥헥',''),('^헤',''),('^해(?=조)',''),('아야야','아야'),('짜잔','짠'),('내꺼','내거')]: s=re.sub(a,b,s)
    return unicodedata.normalize('NFD',s)
def sim(r,text): return difflib.SequenceMatcher(None,norm(text),norm(r['asr']),autojunk=False).ratio()
def good(r,text):
    if not r or not r.get('e'): return False
    n=len(re.sub('[^가-힣]','',text))
    return sim(r,text)>=LOOSE.get(text,.84) and 215<=r['f0']<=730 and r['secs']<=2+n*.3
