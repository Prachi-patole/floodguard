# FloodGuard
Community-based urban flood reporting and preparedness platform (SDG 11). MERN, Leaflet, Recharts.

## Run (Node 20+, MongoDB running)
    npm install --prefix server
    npm install --prefix client
    # create server/.env from .env.example (keep yours if you have one)
    npm run seed:admin --prefix server
    npm run dev --prefix server      # terminal 1
    npm run dev --prefix client      # terminal 2, open http://localhost:5173

Photos are stored in MongoDB GridFS (incidentImages bucket): JPG, PNG or WEBP, 5 MB each, up to 4.

## Test checklist
Register and login · submit a report on the map · submit a nearby one (warning) · admin: add coordinator, assign, change status · coordinator: resolve · citizen: check notifications · confirm another user's report

## Not yet implemented
Profile editing, forgot/reset password pages, user management, announcement edit/delete, review of community contributions, date filters, export, area-wise/monthly/severity charts, resolution photos and remarks, status history view.

## GitHub
    git init && git add . && git commit -m "FloodGuard"
    git branch -M main && git remote add origin YOUR_REPO_URL && git push -u origin main
