#!/bin/bash
# =====================================================================
#  PUBLISH the Corporation for Public Technology (publictechnology.emilyreardon.org)
#  Run it from Terminal:   ~/Documents/GitHub/live-text/publish.sh
#
#  1. find the site's folder on the server (from the live-text service)
#  2. save a copy of what's live now, on the server, dated, so it can be put back
#  3. copy the public/ folder to the server (only changed files)
#  4. check the live site answers, the default version and ?art
#  5. back up to GitHub (if the push fails, the site is still published)
#
#  Only public/ is copied: the server program (server.js) and the database of
#  responses on the server are not touched, so no response is lost and nothing restarts.
#
#  To put the saved copy back, the script prints the one command to run.
# =====================================================================

cd "$(dirname "$0")" || exit 1
SERVER=root@2.29.140.32
STAMP=$(date '+%Y-%m-%d-%H%M')

echo "1/5  Finding the site on the server..."
APP=$(ssh "$SERVER" "systemctl cat live-text 2>/dev/null | grep -m1 -o '/[^ ]*server.js' | xargs -r dirname")
[ -z "$APP" ] && APP=/opt/live-text
if ! ssh "$SERVER" "test -f '$APP/server.js' && test -d '$APP/public'"; then
  echo "   Couldn't find the site at $APP on the server. Nothing was changed."
  exit 1
fi
echo "   $APP"

echo "2/5  Saving a copy of the live version..."
ssh "$SERVER" "cp -a '$APP/public' '$APP/public-saved-$STAMP'" || { echo "   Couldn't save a copy. Nothing was changed."; exit 1; }
echo "   saved as $APP/public-saved-$STAMP"

echo "3/5  Copying public/ to the server..."
until rsync -rltvz --partial --chmod=Du=rwx,Dgo=rx,Fu=rw,Fgo=r --exclude .DS_Store ./public/ "$SERVER":"$APP/public/"; do
  echo "Connection dropped, retrying in 5 seconds..."; sleep 5
done
# the files belong to the program's own user, and everyone can read them (the Mac's file owners and
# private permissions are not copied: that is what made every page "Not found" on 21 December)
ssh "$SERVER" "U=\$(systemctl show -p User --value live-text); chown -R \${U:-livetext}:\${U:-livetext} '$APP/public'; chmod -R a+rX '$APP/public'"

echo "4/5  Checking the live site..."
for page in "" "?art" "art.js" "respond"; do
  code=$(curl -s -o /dev/null -w "%{http_code}" "https://publictechnology.emilyreardon.org/$page")
  echo "   $code  https://publictechnology.emilyreardon.org/$page"
done

echo "5/5  Backing up to GitHub..."
git add -A
git commit -q -m "Publish $(date '+%Y-%m-%d %H:%M')" && echo "   saved a commit" || echo "   nothing new to save"
git push -q && echo "   pushed" || echo "   push failed: the site is published, the GitHub copy is behind"

echo
echo "Done. The new look:      https://publictechnology.emilyreardon.org/?art"
echo "The default, unchanged:  https://publictechnology.emilyreardon.org/"
echo "To put the saved version back:"
echo "   ssh $SERVER \"rm -rf '$APP/public' && cp -a '$APP/public-saved-$STAMP' '$APP/public'\""
