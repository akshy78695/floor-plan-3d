#!/bin/bash
# render each scene in its own process so one failure doesn't stop the rest
cd "$(dirname "$0")"
for n in "$@"; do python3 run.py $n 2>&1 | grep -E "RENDERED|Error:|Traceback|scenes.py|furn.py" | tail -4; done
