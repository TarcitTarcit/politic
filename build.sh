#!/bin/sh
# src/ 조각을 합쳐 index.html을 다시 만든다: sh build.sh
cd "$(dirname "$0")/src" || exit 1
{
  cat head.html
  echo '<script>'
  cat engine.js
  cat art.js
  cat glossary.js
  cat voices.js
  printf 'const QUANT=%s;\n' "$(cat quant.json)"
  cat ui.js
  echo '</script></body></html>'
} > ../index.html
echo "index.html 생성 완료"
