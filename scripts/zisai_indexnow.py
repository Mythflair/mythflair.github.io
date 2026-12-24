"""Compare rendered PaperMod posts. Run from the Hugo project root."""
import json, os, time
from pathlib import Path
from hashlib import sha256
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from urllib.parse import quote
from bs4 import BeautifulSoup

KEY = 'a94913c823de9ee625134895a487ff5a'
BASE = 'https://zisai.com'
KEY_URL = BASE + '/' + KEY + '.txt'

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None

def get(url):
    try:
        with build_opener(NoRedirect).open(url, timeout=10) as r:
            return r.status, r.read().decode('utf-8-sig')
    except HTTPError as e:
        return e.code, ''

def article(html):
    soup = BeautifulSoup(html, 'html.parser')
    link = soup.select_one('link[rel~=canonical][href]')
    body = soup.select_one('article.post-single .post-content')
    title = soup.select_one('h1.post-title')
    if not (body and title and link):
        return None
    for tag in soup.select('meta[name]'):
        if tag['name'].lower() in ('robots','bingbot') and 'noindex' in tag.get('content','').lower():
            return None
    url = link['href']
    if not url.startswith(BASE+'/') or '?' in url or '#' in url:
        return None
    desc = soup.select_one('meta[name=description]')
    data = [title.get_text(strip=True), desc.get('content','') if desc else '',
            ' '.join(body.get_text(' ', strip=True).split()),
            [(t.get('href'), t.get('src'), t.get('alt')) for t in body.select('a[href],img')]]
    return quote(url, safe=':/%~@!$&()*+,;=-._'), sha256(json.dumps(data).encode()).hexdigest()

def live(url, expected):
    status, html = get(url)
    if expected is None:
        return status in (301,308,404,410)
    return status == 200 and article(html) == (url, expected)

def submit(urls):
    payload = dict(host='zisai.com', key=KEY, keyLocation=KEY_URL, urlList=urls)
    req = Request('https://api.indexnow.org/indexnow', json.dumps(payload).encode(),
                  {'Content-Type':'application/json; charset=utf-8'})
    with build_opener(NoRedirect).open(req,timeout=25) as r:
        print('IndexNow HTTP', r.status)
        if r.status not in (200,202):
            raise RuntimeError('Unexpected IndexNow response')

def main():
    state = Path(os.environ['RUNNER_TEMP'])/'indexnow/state.json'
    current = {}
    for file in Path('public').rglob('*.html'):
        result = article(file.read_text(encoding='utf8'))
        if result:
            url, digest = result
            if url in current:
                raise ValueError('Duplicate canonical: '+url)
            current[url] = digest
    if not current:
        raise ValueError('No article detected. Check PaperMod selectors.')
    print('Detected pages:',len(current))
    old = json.loads(state.read_text()) if state.exists() else None
    if old is None:
        print('::warning::No prior manifest. Baseline only, no submission.')
    else:
        changes = sorted(u for u in current.keys() | old.keys() if current.get(u)!=old.get(u))
        for u in changes:
            print('ADD' if u not in old else 'REMOVE' if u not in current else 'UPDATE',u)
        if len(changes)>30:
            raise ValueError('More than 30 changes. Review template or migration first.')
        if changes and os.getenv('SEND')!='true':
            print('Dry run. Keeping previous baseline.')
            return
    pending = set(changes) if old is not None else set()
    for attempt in range(12):
        try:
            code, key = get(KEY_URL)
            if code == 200 and key.strip()==KEY:
                for u in list(pending):
                    if live(u,current.get(u)):
                        pending.remove(u)
                if not pending:
                    print('Key verified. Live checks passed.')
                    break
        except (OSError,UnicodeError) as e:
            print('Retry:',e)
        if attempt<11:
            time.sleep(15)
    else:
        raise RuntimeError('Key or live content not ready. Retry Deploy. '+str(sorted(pending)))
    if old is not None and changes:
        submit(changes)
    state.write_text(json.dumps(current,sort_keys=True))
    print('Manifest saved.')
if __name__ == '__main__':
    main()
