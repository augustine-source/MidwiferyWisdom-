#!/bin/sh
# Run before every save to GitHub. Gives this version a new number so phones
# fetch the new files instead of using old saved copies.
cd "$(dirname "$0")"
V=$(date -u +%Y%m%d%H%M%S)
sed -i -E "s/window\.APP_VERSION = \"[^\"]*\"/window.APP_VERSION = \"$V\"/; s/\.js\?v=[^\"]*\"/.js?v=$V\"/g" index.html
printf '{ "version": "%s" }\n' "$V" > version.json
echo "Version $V"
