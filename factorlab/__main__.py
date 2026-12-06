"""python -m factorlab  →  factor_lab_report.json + FACTOR_LAB.md (and data/factorlab/backfill.json)."""
import json
import sys
from pathlib import Path

from core43se import engine as E

from .factors import HOME_ARENA, backfill, load_venues, normalise
from .report import build, markdown

ROOT = Path(__file__).resolve().parent.parent


def load_history():
    raw = []
    for team in sorted(HOME_ARENA):
        raw += E.cached(f"schedule_{team}", 600,
                        lambda t=team: E.get_json(f"{E.NHL}/club-schedule-season/{t}/now").get("games", []))
    return normalise(raw)


def live_summary():
    archive = ROOT / "data" / "core43se" / "archive"
    captured = set()
    for path in sorted(archive.glob("*.jsonl")) if archive.exists() else []:
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                rec = json.loads(line)
                if rec.get("factors"):
                    captured.add(rec["gameId"])
    done = {json.loads(l)["gameId"] for l in (ROOT / "data" / "core43se" / "results.jsonl").read_text(encoding="utf-8").splitlines()
            if l.strip()} if (ROOT / "data" / "core43se" / "results.jsonl").exists() else set()
    return {"captured": len(captured), "finished": len(captured & done)}


def main():
    history = load_history()
    rows = backfill(history, load_venues())
    rep = build(rows, live_summary())
    (ROOT / "factor_lab_report.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (ROOT / "FACTOR_LAB.md").write_text(markdown(rep), encoding="utf-8")
    print(json.dumps({"games": rep["games"], "top": [(f["id"], f["verdict"]) for f in rep["factors"][:5]],
                      "combined": rep["combined"].get("logLoss")}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
