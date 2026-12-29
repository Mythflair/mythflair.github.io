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

def baidu_push(url):
    token = os.getenv('BAIDU_TOKEN','').strip()
    if not token or any(c in token for c in '?&/'):
        raise RuntimeError('Check the BAIDU_TOKEN repository secret (token only)')
    endpoint = 'https://data.zz.baidu.com/urls?site=https://zisai.com&token=' + quote(token,safe='')
    try:
        req = Request(endpoint, url.encode(), {'Content-Type':'text/plain'})
        with build_opener(NoRedirect).open(req,timeout=20) as r:
            result = json.load(r)
        remaining = result.get('remain')
        if type(remaining) is not int:
            remaining = None
        if result.get('success') != 1 or result.get('not_same_site') or result.get('not_valid'):
            raise ValueError()
    except HTTPError as e:
        raise RuntimeError(
            f'Baidu HTTP error: {e.code}'
        ) from None

    except Exception as e:
        reason = getattr(e, 'reason', None)
        detail = type(e).__name__

        if reason is not None:
            detail += f' / {type(reason).__name__}'

        raise RuntimeError(
            f'Baidu request failed: {detail}'
        ) from None
    print('Baidu success=1 remain=',remaining)
    return remaining

def main():
    baidu = os.getenv('CHANNEL') == 'baidu'

    state = Path(os.environ['RUNNER_TEMP'])/'indexnow/state.json'
    current = {}
    for file in Path('public').rglob('*.html'):
        result = article(file.read_text(encoding='utf8'))
        if result:
            url, digest = result
            if baidu and url.startswith((BASE+'/en/',BASE+'/ja/')):
                continue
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
        if baidu:
            old = {u:h for u,h in old.items() if u in current}
            state.write_text(json.dumps(old,sort_keys=True))
        changes = sorted(u for u in current.keys() | old.keys() if current.get(u)!=old.get(u))
        for u in changes:
            print('ADD' if u not in old else 'REMOVE' if u not in current else 'UPDATE',u)
        if len(changes)>30:
            raise ValueError('More than 30 changes. Review template or migration first.')
        if changes and os.getenv('SEND')!='true':
            print('Dry run. Keeping previous baseline.')
            return
    if baidu:
        if old is None:
            state.write_text(json.dumps(current,sort_keys=True))
            return
        changes.sort(key=lambda u:u in old)
        pending = set(changes)
        for attempt in range(6):
            if not pending:
                break
            for u in changes:
                if u not in pending:
                    continue
                try:
                    if not live(u,current[u]):
                        continue
                except (OSError,UnicodeError):
                    continue
                remain = baidu_push(u)
                old[u] = current[u]
                state.write_text(json.dumps(old,sort_keys=True))
                pending.remove(u)
                if remain == 0 and pending:
                    print('::warning::Quota exhausted. Retry next day:',len(pending))
                    return
            if pending and attempt < 5:
                time.sleep(15)
        if pending:
            print('::warning::Still waiting for live pages:',len(pending))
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
