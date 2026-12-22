"""Find (and optionally remove) CSS declarations that can never win.

A declaration is "replaced" when a LATER rule in the same file, in the same @layer/@media block,
with exactly the same selector, sets the same property (or a shorthand that covers it), and is at
least as important. Same selector + same block + later = always wins, so the earlier line is dead.
A rule with several selectors keeps a declaration unless it is replaced for every one of them.
Declarations repeated inside one rule (fallbacks) are left alone.

Usage:
  python3 -I tools/css_prune.py --check <file.css> [...]   list replaced declarations, exit 1 if any
  python3 -I tools/css_prune.py --fix <file.css> [...]     remove them in place
Imported by tools/make-black-flag.py (prune()).
"""
import re
import sys

SHORTHANDS = {
    "background": {"background-color", "background-image", "background-size", "background-position", "background-repeat",
                   "background-clip", "background-origin", "background-attachment", "background-position-x", "background-position-y"},
    "margin": {"margin-top", "margin-right", "margin-bottom", "margin-left"},
    "padding": {"padding-top", "padding-right", "padding-bottom", "padding-left"},
    "inset": {"top", "right", "bottom", "left"},
    "border": {"border-color", "border-width", "border-style", "border-top", "border-right", "border-bottom", "border-left",
               "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
               "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
               "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
               "border-left-style", "border-image"},
    "border-color": {"border-top-color", "border-right-color", "border-bottom-color", "border-left-color"},
    "border-width": {"border-top-width", "border-right-width", "border-bottom-width", "border-left-width"},
    "border-style": {"border-top-style", "border-right-style", "border-bottom-style", "border-left-style"},
    "font": {"font-family", "font-size", "font-weight", "font-style", "line-height", "font-variant", "font-stretch"},
    "flex": {"flex-grow", "flex-shrink", "flex-basis"},
    "outline": {"outline-color", "outline-width", "outline-style"},
    "grid-area": {"grid-row", "grid-column", "grid-row-start", "grid-row-end", "grid-column-start", "grid-column-end"},
    "overflow": {"overflow-x", "overflow-y"},
}
for side in ("top", "right", "bottom", "left"):
    SHORTHANDS[f"border-{side}"] = {f"border-{side}-color", f"border-{side}-width", f"border-{side}-style"}


def covers(later, earlier):
    return later == earlier or earlier in SHORTHANDS.get(later, ())


def _skip_string(css, i):
    q = css[i]
    i += 1
    while i < len(css) and css[i] != q:
        i += 2 if css[i] == "\\" else 1
    return i + 1


def parse(css):
    """Flat list of style rules: dict(ctx, selectors, body_start, body_end, rule_start, rule_end)."""
    rules, stack = [], []          # stack of (ctx-name, ...)
    i, n, seg_start = 0, len(css), 0
    while i < n:
        c = css[i]
        if css.startswith("/*", i):
            i = css.index("*/", i) + 2
            seg_start = i
            continue
        if c in "\"'":
            i = _skip_string(css, i)
            continue
        if c == "{":
            prelude = css[seg_start:i].strip()
            if prelude.startswith("@"):
                if re.match(r"@(layer|media|supports|container)\b", prelude):
                    stack.append(prelude)
                    i += 1
                    seg_start = i
                    continue
                # @font-face, @keyframes…: skip the whole block
                depth, j = 1, i + 1
                while j < n and depth:
                    if css.startswith("/*", j):
                        j = css.index("*/", j) + 2
                        continue
                    if css[j] in "\"'":
                        j = _skip_string(css, j)
                        continue
                    depth += css[j] == "{"
                    depth -= css[j] == "}"
                    j += 1
                i = seg_start = j
                continue
            # style rule: find the end of its body
            j, depth = i + 1, 0
            while j < n:
                if css.startswith("/*", j):
                    j = css.index("*/", j) + 2
                    continue
                if css[j] in "\"'":
                    j = _skip_string(css, j)
                    continue
                if css[j] == "(":
                    depth += 1
                elif css[j] == ")":
                    depth -= 1
                elif css[j] == "}" and depth == 0:
                    break
                j += 1
            raw_start = seg_start + (len(css[seg_start:i]) - len(css[seg_start:i].lstrip()))
            rules.append({"ctx": " ".join(stack), "selectors": split_selectors(prelude), "body_start": i + 1,
                          "body_end": j, "rule_start": raw_start, "rule_end": j + 1})
            i = seg_start = j + 1
            continue
        if c == "}":
            if stack:
                stack.pop()
            i += 1
            seg_start = i
            continue
        if c == ";":                       # @import / @layer a, b;
            i += 1
            seg_start = i
            continue
        i += 1
    return rules


def split_selectors(prelude):
    prelude = re.sub(r"/\*.*?\*/", "", prelude, flags=re.S)
    out, depth, cur = [], 0, ""
    for ch in prelude:
        if ch in "([":
            depth += 1
        elif ch in ")]":
            depth -= 1
        if ch == "," and depth == 0:
            out.append(cur)
            cur = ""
        else:
            cur += ch
    out.append(cur)
    return [re.sub(r"\s+", " ", re.sub(r"\s*([>+~])\s*", r" \1 ", s)).strip() for s in out if s.strip()]


def declarations(css, start, end):
    """(prop, important, span_start, span_end) for each declaration in a rule body."""
    out, i, depth, seg = [], start, 0, start
    def emit(a, b):
        text = css[a:b]
        stripped = re.sub(r"/\*.*?\*/", "", text, flags=re.S).strip()
        if ":" not in stripped:
            return
        prop = stripped.split(":", 1)[0].strip().lower()
        important = bool(re.search(r"!\s*important\s*$", stripped))
        lead = len(text) - len(text.lstrip())
        out.append((prop, important, a + lead, b))
    while i < end:
        if css.startswith("/*", i):
            i = css.index("*/", i) + 2
            continue
        ch = css[i]
        if ch in "\"'":
            i = _skip_string(css, i)
            continue
        if ch == "(":
            depth += 1
        elif ch == ")":
            depth -= 1
        elif ch == ";" and depth == 0:
            emit(seg, i + 1)
            seg = i + 1
        i += 1
    emit(seg, end)
    return out


def find_replaced(css):
    rules = parse(css)
    entries = []  # (rule index, decl index, ctx, selector, prop, important)
    decls = []
    for ri, r in enumerate(rules):
        ds = declarations(css, r["body_start"], r["body_end"])
        decls.append(ds)
        for di, (prop, imp, a, b) in enumerate(ds):
            for s in r["selectors"]:
                entries.append((ri, di, r["ctx"], s, prop, imp))
    by_key = {}
    for e in entries:
        by_key.setdefault((e[2], e[3]), []).append(e)
    dead_for = {}  # (ri, di) -> set of selectors where it's dead
    for (ctx, sel), lst in by_key.items():
        for k, (ri, di, _, _, prop, imp) in enumerate(lst):
            for (rj, dj, _, _, p2, imp2) in lst[k + 1:]:
                if rj == ri:
                    continue
                if (imp2 or not imp) and (covers(p2, prop) if not prop.startswith("--") else p2 == prop):
                    dead_for.setdefault((ri, di), set()).add(sel)
                    break
    dead = []
    for (ri, di), sels in dead_for.items():
        if sels >= set(rules[ri]["selectors"]):
            dead.append((ri, di))
    return rules, decls, sorted(dead)


def prune(css):
    """Return (new css, number of declarations removed, number of rules removed)."""
    total_d = total_r = 0
    while True:
        rules, decls, dead = find_replaced(css)
        if not dead:
            return css, total_d, total_r
        cuts = []
        dead_by_rule = {}
        for ri, di in dead:
            dead_by_rule.setdefault(ri, set()).add(di)
        for ri, dis in dead_by_rule.items():
            r = rules[ri]
            if len(dis) == len(decls[ri]):
                a, b = r["rule_start"], r["rule_end"]
                # take the line with it when the rule sat on its own lines
                line_a = css.rfind("\n", 0, a) + 1
                if css[line_a:a].strip() == "":
                    a = line_a
                    if b < len(css) and css[b] == "\n":
                        b += 1
                cuts.append((a, b))
                total_r += 1
            else:
                for di in dis:
                    _, _, a, b = decls[ri][di]
                    while b < len(css) and css[b] == " ":
                        b += 1
                    cuts.append((a, b))
            total_d += len(dis)
        for a, b in sorted(cuts, reverse=True):
            css = css[:a] + css[b:]
        # lines left with nothing but spaces inside a rule
        css = re.sub(r"\n[ \t]+\n", "\n", css)
        css = re.sub(r"\{[ \t]*\n[ \t]*\}", "{ }", css)


def report(path, css):
    rules, decls, dead = find_replaced(css)
    for ri, di in dead:
        prop, imp, a, b = decls[ri][di]
        line = css.count("\n", 0, a) + 1
        print(f"  {path}:{line}  {', '.join(rules[ri]['selectors'])[:90]}  {{ {css[a:b].strip()[:60]} }}")
    return len(dead)


if __name__ == "__main__":
    mode, files = sys.argv[1], sys.argv[2:]
    bad = 0
    for f in files:
        css = open(f, encoding="utf-8").read()
        if mode == "--fix":
            new, d, r = prune(css)
            open(f, "w", encoding="utf-8").write(new)
            print(f"{f}: removed {d} replaced declarations ({r} whole rules)")
        else:
            bad += report(f, css)
    if mode == "--check":
        print(f"replaced declarations: {bad}" if bad else "OK: no replaced declarations")
        sys.exit(1 if bad else 0)
