#!/usr/bin/env bash
# Package a module release: bump version + download URL, syntax-check every script, zip, verify.
# Usage: tools/release.sh <module-dir> <new-version>
# Output: <module-dir>/dist/<id>-<version>/{module.json,module.zip}   (dist/ is not part of the zip)
set -euo pipefail
PY=python3; command -v py >/dev/null && ! python3 -c "" 2>/dev/null && PY=py
DIR=$(cd "$1" && pwd); VER="$2"
cd "$DIR"
ID=$("$PY" -c "import json;print(json.load(open('module.json'))['id'])")
"$PY" - "$VER" <<'PY'
import json,sys,re
v=sys.argv[1]; m=json.load(open('module.json'))
m['version']=v
m['download']=re.sub(r'/releases/download/[^/]+/', f'/releases/download/{v}/', m['download'])
assert m['manifest'].endswith('/releases/latest/download/module.json'), 'manifest URL must point to releases/latest'
assert m['download'].endswith(f'/releases/download/{v}/module.zip'), 'download URL must end with /releases/download/<version>/module.zip'
json.dump(m,open('module.json','w'),indent=2,ensure_ascii=False); open('module.json','a').write('\n')
print('module.json ->', m['version'], m['download'])
PY
for f in $(find scripts -name '*.js' -o -name '*.mjs' 2>/dev/null); do
  node --check "$f" || { echo "SYNTAX ERROR in $f"; exit 1; }
done
for j in module.json $(find lang -name '*.json' 2>/dev/null); do "$PY" -c "import json;json.load(open('$j'))" || { echo "BAD JSON $j"; exit 1; }; done
OUT="$DIR/dist/$ID-$VER"; mkdir -p "$OUT"; rm -f "$OUT/module.zip"
INCL=$(ls -d module.json README.md CHANGELOG.md LICENSE scripts styles lang fonts assets templates packs 2>/dev/null | tr '\n' ' ' || true)
if command -v zip >/dev/null; then
  zip -qr "$OUT/module.zip" $INCL -x '*/.DS_Store'
else
  "$PY" - "$OUT/module.zip" $INCL <<'PYZ'
import sys,os,zipfile
z=zipfile.ZipFile(sys.argv[1],"w",zipfile.ZIP_DEFLATED)
for p in sys.argv[2:]:
    if os.path.isdir(p):
        for r,_,fs in os.walk(p):
            for f in fs:
                if f!=".DS_Store": z.write(os.path.join(r,f).replace("\\","/"))
    else: z.write(p)
z.close()
PYZ
fi
cp module.json "$OUT/"
unzip -p "$OUT/module.zip" module.json | grep -q "\"version\": \"$VER\"" || { echo "zip has wrong version"; exit 1; }
unzip -l "$OUT/module.zip" | grep -q " tools/" && { echo "tools/ must not be in the zip"; exit 1; }
echo "OK -> $OUT"; unzip -l "$OUT/module.zip" | tail -1
