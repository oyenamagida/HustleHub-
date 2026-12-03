# this generates a self-signed SSL certificate for our local HTTPS development
set -e
export MSYS_NO_PATHCONV=1   # stop Git Bash on Windows rewriting "/C=ZA/..." into a file path
mkdir -p ssl
openssl req -x509 -newkey rsa:2048 -nodes \
    -keyout ssl/key.pem -out ssl/cert.pem -days 365 \
    -subj "/C=ZA/ST=Gauteng/L=Johannesburg/O=HustleHubPlus/OU=Development/CN=localhost" \
    -addext "subjectAltName=DNS:localhost,IP:127.0.0.1"
echo "SSL certificate generated in ./ssl (valid 365 days)."