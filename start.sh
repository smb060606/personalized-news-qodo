#!/bin/sh

# Start the Node.js server in the background
cd /app/backend && node server.js &

# Wait for server to start
sleep 3

# Start cloudflared tunnel if token is provided
if [ -n "$TUNNEL_TOKEN" ]; then
  echo "Starting Cloudflare Tunnel..."
  cloudflared tunnel --no-autoupdate run --token "$TUNNEL_TOKEN"
else
  echo "No TUNNEL_TOKEN provided, running without tunnel"
  # Keep container running
  wait
fi
