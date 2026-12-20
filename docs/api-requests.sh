#!/usr/bin/env bash
# Runnable request collection for the Community Repair Requests API (R5).
#
# Runs every endpoint against a deployed WAR with the demo data, and checks each HTTP status code.
#   bash docs/api-requests.sh                      # default: http://localhost:8080/community-repair
#   BASE=http://host:8080/community-repair bash docs/api-requests.sh
#   BASE=https://localhost:8443/community-repair INSECURE=1 bash docs/api-requests.sh   # prod profile:
#       the session cookie is Secure, so HTTPS is needed; INSECURE=1 accepts WildFly's self-signed
#       certificate. Set TECH1_PASS, TECH2_PASS and ADMIN_PASS to the accounts of that server.
#
# Needs bash and curl (Git Bash on Windows is fine). The demo accounts are created by DataSeeder in
# the dev profile; their test passwords are in the README. Exit code 0 means every check passed.

BASE="${BASE:-http://localhost:8080/community-repair}"
API="$BASE/api"
TECH1_PASS="${TECH1_PASS:-tech1-test-pass}"
TECH2_PASS="${TECH2_PASS:-tech2-test-pass}"
ADMIN_PASS="${ADMIN_PASS:-admin-test-pass}"

# curl, with -k when INSECURE=1 (self-signed certificate on a test server)
curl() { if [ "${INSECURE:-0}" = 1 ]; then command curl -k "$@"; else command curl "$@"; fi; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
PASS=0
FAIL=0

# check <expected status> <label> <curl args...>   (the body is kept in $WORK/body)
check() {
    local expected="$1" label="$2"
    shift 2
    local status
    status=$(curl -s -o "$WORK/body" -w '%{http_code}' "$@")
    if [ "$status" = "$expected" ]; then
        PASS=$((PASS + 1))
        printf '  ok   %s  %s\n' "$status" "$label"
    else
        FAIL=$((FAIL + 1))
        printf '  FAIL %s (expected %s)  %s\n       %s\n' "$status" "$expected" "$label" "$(head -c 300 "$WORK/body")"
    fi
}

# json_field <name>: a string or number field of the last body (enough for these flat answers)
json_field() {
    sed -n "s/.*\"$1\":\"\{0,1\}\([^\",}]*\).*/\1/p" "$WORK/body" | head -n 1
}

# login <cookie jar> <username> <password>: prints the CSRF token of the new session
login() {
    curl -s -c "$1" -b "$1" -H 'Content-Type: application/json' \
        -d "{\"username\":\"$2\",\"password\":\"$3\"}" "$API/auth/login" -o "$WORK/login"
    sed -n 's/.*"csrfToken":"\([^"]*\)".*/\1/p' "$WORK/login"
}

JSON=(-H 'Content-Type: application/json')

echo "== Public endpoints (no login)"
check 200 "GET  /api/issues                         list, urgent first" "$API/issues"
check 200 "GET  /api/issues?status=OPEN&category=PLUMBING" "$API/issues?status=OPEN&category=PLUMBING"
check 400 "GET  /api/issues?status=DONE             unknown status" "$API/issues?status=DONE"
check 400 "GET  /api/issues?category=Gardening      unknown category" "$API/issues?category=Gardening"
check 200 "GET  /api/categories" "$API/categories"

check 201 "POST /api/issues                         report a problem" "${JSON[@]}" \
    -d '{"categoryId":1,"title":"Leaking pipe","description":"Water on the stairs","location":"5 Rue de Marseille","priority":"HIGH","reporterName":"Amel"}' \
    "$API/issues"
CODE=$(json_field trackingCode)
echo "       ticket code: $CODE"
check 400 "POST /api/issues                         missing fields" "${JSON[@]}" -d '{"title":""}' "$API/issues"
check 400 "POST /api/issues                         malformed JSON" "${JSON[@]}" -d '{"title":' "$API/issues"
check 400 "POST /api/issues                         unknown priority" "${JSON[@]}" \
    -d '{"categoryId":1,"title":"t","description":"d","location":"l","priority":"SUPER"}' "$API/issues"
check 415 "POST /api/issues                         not JSON" -H 'Content-Type: text/plain' -d 'hello' "$API/issues"

check 200 "GET  /api/issues/track/{code}            resident tracking" "$API/issues/track/$CODE"
check 200 "GET  /api/issues/track/{code}            lower case works too" \
    "$API/issues/track/$(echo "$CODE" | tr 'A-Z' 'a-z')"
check 404 "GET  /api/issues/track/CR-XXXX-XXXX      unknown code" "$API/issues/track/CR-XXXX-XXXX"

echo "== Staff endpoints without a login"
check 401 "GET  /api/issues?view=staff" "$API/issues?view=staff"
check 401 "POST /api/issues/{id}/claim" -X POST "$API/issues/1/claim"
check 401 "GET  /api/auth/me" "$API/auth/me"
check 401 "POST /api/auth/login                     wrong password" "${JSON[@]}" \
    -d '{"username":"tech1","password":"wrong"}' "$API/auth/login"

echo "== Technicians log in"
T1="$WORK/tech1.cookies"; T2="$WORK/tech2.cookies"; AD="$WORK/admin.cookies"
TOKEN1=$(login "$T1" tech1 "$TECH1_PASS")
TOKEN2=$(login "$T2" tech2 "$TECH2_PASS")
[ -n "$TOKEN1" ] && [ -n "$TOKEN2" ] || { echo "  login failed: check the passwords"; exit 1; }
check 200 "GET  /api/auth/me                        tech1" -b "$T1" "$API/auth/me"
check 200 "GET  /api/issues?view=staff&status=OPEN  ids and versions" -b "$T1" "$API/issues?view=staff&status=OPEN"

# The id of the issue reported above: the staff list has it in the object with its ticket code.
ID=$(tr '{' '\n' < "$WORK/body" | grep "\"trackingCode\":\"$CODE\"" | sed -n 's/.*"id":\([0-9]*\).*/\1/p' | head -n 1)
echo "       issue id: $ID"
check 200 "GET  /api/issues/{id}                    staff detail" -b "$T1" "$API/issues/$ID"
check 404 "GET  /api/issues/999999                  no such issue" -b "$T1" "$API/issues/999999"

echo "== CSRF: a write with a session cookie needs the X-CSRF-Token header"
check 403 "POST /api/issues/{id}/claim              no header" -b "$T1" -X POST "$API/issues/$ID/claim"
check 403 "POST /api/issues/{id}/claim              wrong header" -b "$T1" -H 'X-CSRF-Token: forged' \
    -X POST "$API/issues/$ID/claim"

echo "== The hard part: two technicians claim the same issue at the same time"
curl -s -o "$WORK/claim1" -w '%{http_code}' -b "$T1" -H "X-CSRF-Token: $TOKEN1" -X POST "$API/issues/$ID/claim" > "$WORK/status1" &
curl -s -o "$WORK/claim2" -w '%{http_code}' -b "$T2" -H "X-CSRF-Token: $TOKEN2" -X POST "$API/issues/$ID/claim" > "$WORK/status2" &
wait
S1=$(cat "$WORK/status1"); S2=$(cat "$WORK/status2")
echo "       tech1 -> $S1, tech2 -> $S2"
if { [ "$S1" = 200 ] && [ "$S2" = 409 ]; } || { [ "$S1" = 409 ] && [ "$S2" = 200 ]; }; then
    PASS=$((PASS + 1)); echo "  ok   one 200 and one 409"
else
    FAIL=$((FAIL + 1)); echo "  FAIL expected one 200 and one 409"
fi
if [ "$S1" = 200 ]; then
    WIN="$T1"; WTOKEN="$TOKEN1"; LOSE="$T2"; LTOKEN="$TOKEN2"; cat "$WORK/claim2"; echo
else
    WIN="$T2"; WTOKEN="$TOKEN2"; LOSE="$T1"; LTOKEN="$TOKEN1"; cat "$WORK/claim1"; echo
fi
check 409 "POST /api/issues/{id}/claim              claim again: already held" -b "$WIN" \
    -H "X-CSRF-Token: $WTOKEN" -X POST "$API/issues/$ID/claim"

echo "== Status changes"
check 403 "PATCH /api/issues/{id}/status            not yours" -b "$LOSE" -H "X-CSRF-Token: $LTOKEN" \
    "${JSON[@]}" -X PATCH -d '{"status":"IN_PROGRESS"}' "$API/issues/$ID/status"
check 409 "PATCH /api/issues/{id}/status            CLAIMED -> CLOSED not allowed" -b "$WIN" \
    -H "X-CSRF-Token: $WTOKEN" "${JSON[@]}" -X PATCH -d '{"status":"CLOSED"}' "$API/issues/$ID/status"
check 409 "PATCH /api/issues/{id}/status            stale version" -b "$WIN" -H "X-CSRF-Token: $WTOKEN" \
    "${JSON[@]}" -X PATCH -d '{"status":"IN_PROGRESS","version":0}' "$API/issues/$ID/status"
check 400 "PATCH /api/issues/{id}/status            unknown status" -b "$WIN" -H "X-CSRF-Token: $WTOKEN" \
    "${JSON[@]}" -X PATCH -d '{"status":"FIXED"}' "$API/issues/$ID/status"
check 200 "PATCH /api/issues/{id}/status            CLAIMED -> IN_PROGRESS" -b "$WIN" \
    -H "X-CSRF-Token: $WTOKEN" "${JSON[@]}" -X PATCH -d '{"status":"IN_PROGRESS","note":"On my way"}' \
    "$API/issues/$ID/status"
VERSION=$(json_field version)

echo "== Comments"
check 201 "POST /api/issues/{id}/comments           public comment" -b "$WIN" -H "X-CSRF-Token: $WTOKEN" \
    "${JSON[@]}" -d '{"body":"A plumber is on the way."}' "$API/issues/$ID/comments"
check 201 "POST /api/issues/{id}/comments           internal comment" -b "$WIN" -H "X-CSRF-Token: $WTOKEN" \
    "${JSON[@]}" -d '{"body":"Seal kit taken from stock.","internal":true}' "$API/issues/$ID/comments"
check 400 "POST /api/issues/{id}/comments           empty" -b "$WIN" -H "X-CSRF-Token: $WTOKEN" \
    "${JSON[@]}" -d '{"body":" "}' "$API/issues/$ID/comments"
check 403 "POST /api/issues/{id}/comments           not yours" -b "$LOSE" -H "X-CSRF-Token: $LTOKEN" \
    "${JSON[@]}" -d '{"body":"Hello"}' "$API/issues/$ID/comments"
check 200 "GET  /api/issues/track/{code}            resident sees the public comment only" "$API/issues/track/$CODE"
if grep -q "Seal kit" "$WORK/body"; then
    FAIL=$((FAIL + 1)); echo "  FAIL the internal comment reached the resident"
else
    PASS=$((PASS + 1)); echo "  ok   the internal comment is not in the public answer"
fi

echo "== Admin"
ADTOKEN=$(login "$AD" admin "$ADMIN_PASS")
check 403 "DELETE /api/issues/{id}/claim            technician may not release" -b "$WIN" \
    -H "X-CSRF-Token: $WTOKEN" -X DELETE "$API/issues/$ID/claim"
check 409 "DELETE /api/issues/{id}/claim            stale version" -b "$AD" -H "X-CSRF-Token: $ADTOKEN" \
    -X DELETE "$API/issues/$ID/claim?version=0"
check 204 "DELETE /api/issues/{id}/claim            admin releases" -b "$AD" -H "X-CSRF-Token: $ADTOKEN" \
    -X DELETE "$API/issues/$ID/claim?version=$VERSION"
check 200 "GET  /api/issues/{id}                    back to OPEN" -b "$AD" "$API/issues/$ID"
# the winner's user id, from the claim answer
TECH_ID=$(sed -n 's/.*"claimedById":\([0-9]*\).*/\1/p' "$WORK/claim1" "$WORK/claim2" | head -n 1)
check 200 "PUT  /api/issues/{id}/assignee           admin assigns" -b "$AD" -H "X-CSRF-Token: $ADTOKEN" \
    "${JSON[@]}" -X PUT -d "{\"technicianId\":$TECH_ID}" "$API/issues/$ID/assignee"
check 400 "PUT  /api/issues/{id}/assignee           not a technician" -b "$AD" -H "X-CSRF-Token: $ADTOKEN" \
    "${JSON[@]}" -X PUT -d '{"technicianId":999999}' "$API/issues/$ID/assignee"
check 403 "PUT  /api/issues/{id}/assignee           technician may not assign" -b "$WIN" \
    -H "X-CSRF-Token: $WTOKEN" "${JSON[@]}" -X PUT -d "{\"technicianId\":$TECH_ID}" "$API/issues/$ID/assignee"

echo "== Logout"
check 204 "POST /api/auth/logout" -b "$WIN" -c "$WIN" -H "X-CSRF-Token: $WTOKEN" -X POST "$API/auth/logout"
check 401 "GET  /api/auth/me                        after logout" -b "$WIN" "$API/auth/me"
check 404 "GET  /api/nothing-here                   unknown path, JSON body" "$API/nothing-here"

echo
echo "$PASS passed, $FAIL failed"
[ "$FAIL" -eq 0 ]
