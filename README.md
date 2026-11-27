# Crownfall

A Game of Thrones-style property trading game for up to six friends. Plain Node.js, no dependencies.

## Run it on your computer
    node server.js
Open http://localhost:3000. Friends on the same Wi-Fi can use http://YOUR-IP:3000.

## Put it online (free, about 5 minutes)
1. Create a GitHub account and a new repository, then upload every file in this folder to it.
2. Create a free account on https://render.com and choose New > Web Service, then connect that repository.
3. Settings: Runtime Node, Build Command empty (or `npm install`), Start Command `npm start`, Instance type Free.
   (render.yaml in this folder fills these in if you choose New > Blueprint.)
4. Render gives you a link like https://crownfall-xxxx.onrender.com. Share it with your friends.

Notes
- Free Render services sleep after about 15 minutes with no visitors and take about 30 seconds to wake up.
- Games live in the server's memory, so a restart or redeploy ends running games.
- Railway, Fly.io, or any VPS with Node 18+ work the same way: run `npm start`. The server uses the PORT variable.

## Adding your pictures
Put images in `public/` (for example `public/img/frostquay.png`). They are served at `/img/frostquay.png`.
