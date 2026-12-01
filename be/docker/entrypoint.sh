#!/bin/sh
set -e
if [ "$RUN_SEED" = "true" ]; then
  node dist/seedCli.js
fi
exec node dist/server.js
