import html, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / 'archive'
versions = json.loads((ROOT/'timeline.json').read_text())['versions']
notes = json.loads((ROOT/'owner-comments.json').read_text())['comments']
owner = {n['version']: n['text'] for n in notes}
h = html.escape
cards = []
for v in reversed(versions):
    file = Path(v['pdf']).name
    assert (ROOT/file).is_file()
    pages = ', '.join(map(str,v.get('source_page_numbers') or []))
    extra = ' · original pages ' + pages if pages else ''
    feedback = '<blockquote>'+h(owner[v['id']])+'</blockquote>' if v['id'] in owner else '<p class="no-note">No version-specific owner feedback verified.</p>'
    cards.append(f'<article><p class="tag">{h(v["id"].upper())} · {h(v["status"])}</p><h2>{h(v["title"])}</h2><p>{h(v["summary"])}</p>{feedback}<p><a href="{h(file,quote=True)}">Open slides (PDF)</a> <small>{h(v["artifact_kind"]+extra)}</small></p></article>')
page = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>STC Legal AI · Presentation archive</title>
<style>body{background:#f4f1e9;color:#182e3c;font:18px/1.6 system-ui,sans-serif;margin:0} main{max-width:960px;padding:32px 18px 64px;margin:auto} a{color:#08675d}h1,h2{line-height:1.13}h1{font-size:clamp(2.6rem,8vw,5rem);letter-spacing:-.05em;margin:.4em 0}h2{font-size:1.5rem;margin:.25em 0}.tag{font:700 .82rem/1.6 system-ui;text-transform:uppercase;letter-spacing:.12em;color:#096157}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,355px),1fr));gap:16px;margin:28px 0}article{background:#fffdf8;border:1px solid #c3d2cc;border-radius:14px;padding:16px 20px}blockquote{margin:1em 0;padding:.2em 0 .2em .9em;border-left:4px solid #a45131}.no-note,small{color:#465c65} a:focus-visible{outline:3px solid #a45131;outline-offset:4px}</style></head><body><main>
<a href="../">← Play the animated interview presentation</a><p class="tag">STC Legal AI / Editorial archive</p><h1>How the talk changed</h1><p>Verified interview cuts V4–V12 and the presentation owner’s version-specific comments, edited for clarity. An absent comment is not an endorsement. The archive contains reviewed public copies, not private proposals, sources, or a chat transcript.</p>"""
if None in owner:
    page += '<p class="tag">Direction across the revisions</p><blockquote>'+h(owner[None])+'</blockquote>'
page += '<div class="grid">' + ''.join(cards) + '</div><a href="timeline.json">Timeline JSON</a> · <a href="owner-comments.json">Owner feedback JSON</a> · <a href="../feedback/comments.json">Viewer feedback JSON</a></main></body></html>'
(ROOT/'index.html').write_text(page+'\n',encoding='utf-8')
