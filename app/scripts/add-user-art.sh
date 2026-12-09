#!/usr/bin/env bash
# Usage: scripts/add-user-art.sh <id> <origin> <source-image> "<notes>"
# Copies the user's art unchanged (no upscaling), builds -480/-960 variants, keeps the original in docs/art/fontes-usuario/
# and appends the provenance entry to src/art/userArt.ts. The ruleset origin check happens in rasterArt.ts.
set -euo pipefail
id=$1 origin=$2 src=$3 notes=${4:-}
app=$(cd "$(dirname "$0")/.." && pwd); dir="$app/public/art/riftborn/$origin"; mkdir -p "$dir" "$app/../docs/art/fontes-usuario"
read -r w h < <(identify -format '%w %h\n' "$src")
sha=$(sha256sum "$src" | cut -c1-64)
cp "$src" "$app/../docs/art/fontes-usuario/$id-original.${src##*.}"
convert "$src" -quality 90 -strip "$dir/$id.webp"
convert "$dir/$id.webp" -resize '480x>' -quality 82 -strip "$dir/$id-480.webp"
convert "$dir/$id.webp" -resize '960x>' -quality 82 -strip "$dir/$id-960.webp"
served=$(sha256sum "$dir/$id.webp" | cut -c1-64)
python3 - "$app/src/art/userArt.ts" "$id" "$origin" "$w" "$h" "$served" "$sha" "$notes" <<'PY'
import sys; p,i,o,w,h,s,orig,n=sys.argv[1:]
t=open(p).read()
if f"id: '{i}'" in t: sys.exit(f'{i} já registrado')
e=f"""  {{ id: '{i}', origin: '{o}', file: '{o}/{i}.webp', width: {w}, height: {h},
    sha256: '{s}', originalSha256: '{orig}',
    date: '2026-12-09', aiAssisted: true,
    notes: 'Gerada pelo usuário em IA de imagem a partir do brief; original {w}x{h}, sem ampliação. {n}' }},
"""
k=t.rindex('];'); open(p,'w').write(t[:k]+e+t[k:])
PY
echo "$id $origin ${w}x${h}"
