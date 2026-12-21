"""Build a deterministic index of reviewed JSON contributions; no network or credentials."""
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
FIELDS = {"schema", "presentation", "anchor", "text", "consent"}

def unique(pairs):
    out = {}
    for k, v in pairs:
        if k in out:
            raise ValueError("duplicate JSON field")
        out[k] = v
    return out

def collect(root):
    anchors = json.loads((root / "anchors.json").read_text(encoding="utf-8"))
    allowed = {"slide": set(anchors["slides"]), "transition": set(anchors["transitions"])}
    for kind in allowed:
        allowed[kind].update(anchors.get("document", {}).get(kind + "s", []))
    paragraphs = anchors["paragraphs"]
    if (not isinstance(paragraphs, list) or not paragraphs
        or any(not isinstance(p, str) or not re.fullmatch("p-[a-z0-9]+(?:-[a-z0-9]+)*", p) for p in paragraphs)
        or len(set(paragraphs)) != len(paragraphs)):
        raise ValueError("invalid paragraph catalog")
    allowed["paragraph"] = set(paragraphs)
    rows = []
    for path in sorted((root / "feedback/submissions").glob("*.json")):
        if path.is_symlink() or not re.fullmatch("[a-f0-9]{24}", path.stem) or path.stat().st_size > 8000:
            raise ValueError(f"{path.name}: invalid submission file")
        entry = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique)
        if not isinstance(entry, dict) or set(entry) != FIELDS:
            raise ValueError(f"{path.name}: invalid fields")
        a, t = entry["anchor"], entry["text"]
        if (entry["schema"] != "stc-feedback/v1" or entry["presentation"] != anchors["presentation"]
            or entry["consent"] is not True or not isinstance(a, dict) or set(a) != {"type", "id"}
            or not isinstance(a["type"], str) or not isinstance(a["id"], str)
            or a["id"] not in allowed.get(a["type"], set())
            or not isinstance(t, str) or not 1 <= len(t.strip()) <= 1000 or len(t) > 1000
            or any(ord(c) < 32 and c not in "\t\n\r" for c in t)
            or any(0xd800 <= ord(c) <= 0xdfff for c in t)):
            raise ValueError(f"{path.name}: invalid presentation, anchor, consent or text")
        rows.append({"id": path.stem, **entry})
    return json.dumps({"schema":"stc-feedback-index/v1", "comments":rows}, indent=2, ensure_ascii=False) + "\n"

if __name__ == "__main__":
    output = ROOT / "feedback/comments.json"
    try:
        result = collect(ROOT)
        if "--check" in sys.argv:
            if not output.is_file() or output.read_text(encoding="utf-8") != result:
                raise ValueError("index is stale; run python3 scripts/collect_feedback.py")
        else:
            output.write_text(result, encoding="utf-8")
    except (ValueError, TypeError, KeyError, OSError) as e:
        raise SystemExit(str(e))
