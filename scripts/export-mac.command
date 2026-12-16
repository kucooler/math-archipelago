#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
blender="${BLENDER_BIN:-/Applications/Blender.app/Contents/MacOS/Blender}"
if [ ! -x "$blender" ] && [ -x "$HOME/Applications/Blender.app/Contents/MacOS/Blender" ]; then
  blender="$HOME/Applications/Blender.app/Contents/MacOS/Blender"
fi
if [ ! -x "$blender" ]; then
  printf '%s\n' '未找到 Blender。请把 Blender.app 拖到「应用程序」，或用 BLENDER_BIN 指定程序路径。'
  exit 1
fi
if [ "$#" -eq 0 ]; then
  printf '%s\n' '将已保存的 Blender 工程导出到 dist/models。只更新 GLB，保留 .blend 源文件。'
  printf '选一个项目，1 伊泽，2 麦琪，3 群岛，4 全部，其他键退出。\n'
  read -r choice
  case "$choice" in
    1) set -- Yize ;;
    2) set -- Maiqi ;;
    3) set -- Archipelago ;;
    4) set -- Yize Maiqi Archipelago ;;
    *) exit 0 ;;
  esac
fi
"$blender" -b --factory-startup --python-exit-code 1 --python art/tools/export.py -- "$@"
if [[ " $* " != *" --check "* ]]; then
  if command -v node >/dev/null && [ -d node_modules/@gltf-transform/core ]; then
    node scripts/pack-models.js "$@"
  elif [[ " $* " == *" Archipelago "* ]]; then
    cp dist/models/Archipelago.glb dist/models/Atlas.glb
    printf '%s\n' '已同步原始全景。安装 Node.js 并运行 npm ci 后，可用 npm run pack-models 优化体积。'
  fi
fi
printf '%s\n' '处理完成。可在本地服务器页面刷新查看。'
