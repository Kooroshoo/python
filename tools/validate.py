"""Validates content/*.md: every exercise solution passes its checks, every starter fails one,
and every quiz question has exactly one correct option.

Usage: python tools/validate.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "js"))
import harness  # noqa: E402

FENCE = re.compile(r"^```(exercise|quiz|drill)\s*\n(.*?)^```\s*$", re.S | re.M)


def sections(text):
    out, cur = {}, None
    for line in text.split("\n"):
        m = re.match(r"^@@\s*(\w+)\s*$", line)
        if m:
            cur = m.group(1).lower()
            out[cur] = []
        elif cur:
            out[cur].append(line)
    return {k: "\n".join(v).strip("\n") for k, v in out.items()}


def check_exercise(where, body):
    s = sections(body)
    title = re.search(r"^title:\s*(.*)$", body, re.M)
    name = f"{where} :: {title.group(1) if title else '?'}"
    problems = []
    if "tests" not in s:
        return name, problems
    sol = json.loads(harness.run(s.get("solution", ""), s["tests"]))
    if sol["error"] or not sol["tests"] or not all(t["passed"] for t in sol["tests"]):
        problems.append("solution fails: " + json.dumps(sol, indent=1))
    start = json.loads(harness.run(s.get("starter", ""), s["tests"]))
    if not start["error"] and start["tests"] and all(t["passed"] for t in start["tests"]):
        problems.append("starter already passes every check")
    n = len(sol["tests"] or [])
    problems += check_stages(body, s["tests"])
    return f"{name} ({n} checks)", problems


def check_stages(body, tests):
    """Each stage's own @@ solution must pass the checks for that stage and earlier ones."""
    problems = []
    parts = re.split(r"^@@\s*stage\s+(.+)$", body, flags=re.M)
    for i in range(1, len(parts) - 1, 2):
        number, title = (i + 1) // 2, parts[i].strip()
        stage = parts[i + 1].split("\n@@ starter", 1)[0]
        sol = sections(stage).get("solution")
        if not sol:
            continue
        res = json.loads(harness.run(sol, tests))
        mine = [t for t in res["tests"] or [] if int((re.match(r"\d+", t["name"]) or [0])[0]) <= number]
        if res["error"] or not mine or not all(t["passed"] for t in mine):
            problems.append(f"stage {number} ({title}) solution fails: " + json.dumps(res["error"] or [t for t in mine if not t["passed"]], indent=1))
    return problems


def check_quiz(where, body):
    problems = []
    blocks = re.split(r"^\?\s+", body, flags=re.M)[1:]
    for i, b in enumerate(blocks, 1):
        lines = [l for l in b.split("\n") if not l.startswith("    ")]
        correct = sum(1 for l in lines if re.match(r"^\*\s+", l))
        if correct != 1:
            problems.append(f"question {i} has {correct} correct options")
        if not any(l.startswith(">") for l in lines):
            problems.append(f"question {i} has no explanation")
    return f"{where} :: quiz ({len(blocks)} questions)", problems


def check_drill(where, body):
    body = re.sub(r"^@@\s*title\s+.*\n", "", body)
    chunks = [c.strip("\n") for c in re.split(r"^@@@\s*$", body, flags=re.M) if c.strip()]
    results = []
    for chunk in chunks:
        name, problems = check_exercise(where, chunk)
        results.append((f"{where} :: drill :: {name.split('::', 1)[1].strip()}", problems))
    return results


def main():
    failed = 0
    for path in sorted((ROOT / "content").glob("*.md")):
        for m in FENCE.finditer(path.read_text(encoding="utf-8")):
            kind, body = m.groups()
            if kind == "drill":
                for name, problems in check_drill(path.name, body):
                    print(("FAIL " if problems else "ok   ") + name)
                    for p in problems:
                        print("     " + p.replace("\n", "\n     "))
                    failed += bool(problems)
                continue
            name, problems = (check_exercise if kind == "exercise" else check_quiz)(path.name, body)
            print(("FAIL " if problems else "ok   ") + name)
            for p in problems:
                print("     " + p.replace("\n", "\n     "))
            failed += bool(problems)
    print(f"\n{failed} problem block(s)")
    sys.exit(1 if failed else 0)


if __name__ == "__main__":
    main()
