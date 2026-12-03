#!/usr/bin/env bash
# Manual end-to-end verification of every Role 3 security control
# mainly to test before pushing changes to Github
cd "$(dirname "$0")"

node server.js > /tmp/server.log 2>&1 &
SERVER_PID=$!
sleep 3

B="https://localhost:5000"

req() { curl -sk -w '\n[HTTP %{http_code}]\n' "$@"; }
post() { req -X POST -H "Content-Type: application/json" "$@"; }

echo "=== 1. Health check (over HTTPS) ==="
req "$B/"

echo -e "\n=== 2. Register - valid (expect 201) ==="
post "$B/api/auth/register" -d '{"name":"Gregory Test","email":"Gregory.Test@Example.com","password":"Str0ng!Pass","role":"freelancer"}'

echo -e "\n=== 3. Register - weak password (expect 400) ==="
post "$B/api/auth/register" -d '{"name":"Weak User","email":"weak@example.com","password":"password"}'

echo -e "\n=== 4. Register - XSS name + admin escalation (expect 400) ==="
post "$B/api/auth/register" -d '{"name":"<script>alert(1)</script>","email":"bad@example.com","password":"Str0ng!Pass","role":"admin"}'

echo -e "\n=== 5. Register - duplicate email (expect 409) ==="
post "$B/api/auth/register" -d '{"name":"Copy Cat","email":"gregory.test@example.com","password":"Str0ng!Pass"}'

echo -e "\n=== 6. Login - valid (expect 200 + token) ==="
LOGIN=$(curl -sk -X POST "$B/api/auth/login" -H "Content-Type: application/json" -d '{"email":"gregory.test@example.com","password":"Str0ng!Pass"}')
echo "$LOGIN"
TOKEN=$(echo "$LOGIN" | node -e "let d='';process.stdin.on('data',c=>d+=c).on('end',()=>{try{console.log(JSON.parse(d).token)}catch(e){console.log('')}})")

echo -e "\n=== 7. Login - wrong password (expect 401) ==="
post "$B/api/auth/login" -d '{"email":"gregory.test@example.com","password":"Wr0ng!Pass"}'

echo -e "\n=== 8. Login - unknown email (expect IDENTICAL 401) ==="
post "$B/api/auth/login" -d '{"email":"nobody@example.com","password":"Str0ng!Pass"}'

echo -e "\n=== 9. Protected /me WITHOUT token (expect 401) ==="
req "$B/api/auth/me"

echo -e "\n=== 10. Protected /me WITH valid token (expect 200) ==="
req "$B/api/auth/me" -H "Authorization: Bearer $TOKEN"

echo -e "\n=== 11. Protected /me with TAMPERED token (expect 401) ==="
req "$B/api/auth/me" -H "Authorization: Bearer ${TOKEN%?}X"

echo -e "\n=== 12. Malformed JSON body (expect controlled 400) ==="
post "$B/api/auth/login" -d '{"email":'

echo -e "\n=== 13. Unknown route (expect 404) ==="
req "$B/api/does-not-exist"

echo -e "\n=== 14. Security response headers ==="
curl -skI "$B/" | grep -Ei "strict-transport|x-content-type|x-frame|x-powered-by" || echo "(none)"

kill $SERVER_PID 2>/dev/null
wait $SERVER_PID 2>/dev/null

echo -e "\n=== SERVER LOG (internals logged here, never sent to client) ==="
cat /tmp/server.log
