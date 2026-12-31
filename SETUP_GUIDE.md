# ASPCS Website - Setup Guide (kahin bhi host karo)

Is project me 2 hisse hain:

| Folder | Kya hai | Port |
|---|---|---|
| `aspcs-web-main-backend/` | Backend: database, login, uploads, PDF reports | 4000 |
| `aspcs-web-main/` | Website + Admin panel (`/admin`) | 3000 |

Website hi backend se baat karti hai (`/api/v1` aur `/uploads` aage bhej deti hai).
Isliye **public internet par sirf website (port 3000) kholni hoti hai**, backend ko nahi.

**Sabse zaroori baat:** backend ka data folder (`DATA_DIR`) hamesha permanent disk/volume par hona chahiye.
Isme database, photos aur report cards hote hain. Ye mit gaya to sab data mit jayega.

Neeche apna hosting choose karo:

- [A. Railway](#a-railway-abhi-jo-chal-raha-hai)
- [B. Apna VPS / Server, Docker se (sabse aasaan)](#b-vps--server-docker-se-recommended)
- [C. Apna VPS, bina Docker (PM2)](#c-vps-bina-docker-pm2)
- [D. Render.com](#d-rendercom)
- [E. Koi bhi aur Docker hosting](#e-koi-bhi-aur-docker-hosting-flyio-koyeb-digitalocean-app-platform-etc)
- [Domain + HTTPS](#domain--https-vps-ke-liye)
- [Saare variables ki list](#saare-variables)
- [Pehla login, backup, problems](#pehla-login)

---

## V. Vercel (website) + backend kahin bhi

Vercel par **sirf website** chalti hai. Backend ko permanent disk chahiye (database + photos),
jo Vercel nahi deta, isliye backend Railway / Render / VPS par rahega.

Vercel par website `/api/v1` aur `/uploads` ko Vercel ke edge se seedha backend par bhej deti hai,
isliye CORS ki zaroorat nahi aur bade (10 MB) uploads bhi chalte hain.

### 1. Vercel par project banao

1. vercel.com → **Add New → Project** → ye GitHub repo import karo.
2. **Root Directory** = `aspcs-web-main` (Edit dabake choose karo). Baaki build settings mat chhedo,
   `aspcs-web-main/vercel.json` sab set kar deta hai.
3. **Environment Variables** (Production + Preview dono par):

   | Variable | Value |
   |---|---|
   | `BACKEND_URL` | backend ka public URL, `/api/v1` ke bina, jaise `https://remarkable-mercy-production-a34f2735.up.railway.app` |
   | `NEXT_PUBLIC_APP_URL` | `https://aspcspatna.ac.in` (domain lagne tak `https://<project>.vercel.app`) |

   `NEXT_PUBLIC_API_BASE_URL` **mat daalo** (daaloge to browser seedha backend ko call karega aur CORS chahiye hoga).
4. **Deploy**. Variable badlo to **Redeploy** karna padega.
5. Check: `https://<project>.vercel.app/api/v1/health` → `{"status":"ok"}`.

### 2. Backend (Railway)

Backend me kuch badalne ki zaroorat nahi. Bas ye dhyan rakho: backend service par **public domain** ho
(Settings → Networking → Generate Domain), Volume `/data` laga ho, aur service chalti rahe.

### 3. Custom domain

Vercel → Project → **Settings → Domains** → `aspcspatna.ac.in` aur `www.aspcspatna.ac.in` add karo,
jo DNS record Vercel bataye wo lagao (**MX records mat chhedna**). Phir `NEXT_PUBLIC_APP_URL` domain par set karke Redeploy.

Domain Vercel par shift hone ke baad Railway wali **website** service band kar sakte ho (credit bachega).
**Backend service band mat karna.**

---

## A. Railway (abhi jo chal raha hai)

Kuch badalne ki zaroorat nahi. Short me:

1. Backend service: Root Directory `aspcs-web-main-backend`, **Volume `/data`**, variables:
   `NODE_ENV=production`, `DATA_DIR=/data`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `ALLOWED_ORIGINS=<website URL>`.
   (`JWT_SECRET` na do to backend khud bana kar `/data` me save kar leta hai.)
2. Website service: Root Directory `aspcs-web-main`, variable
   `BACKEND_URL=http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:${{backend.PORT}}` **ya** `NEXT_PUBLIC_API_BASE_URL=https://<backend-url>/api/v1`,
   aur `NEXT_PUBLIC_APP_URL=https://<aapka-domain>`.
3. Custom domain sirf website service par lagao, port **8080** (jo Railway detect kare).

---

## B. VPS / Server, Docker se (recommended)

Koi bhi Linux server chalega (Hostinger VPS, DigitalOcean, AWS Lightsail, Hetzner, Contabo...).
Kam se kam **1 GB RAM** (2 GB better).

### 1. Server par Docker install karo (Ubuntu)

```bash
curl -fsSL https://get.docker.com | sh
```

### 2. Code download karo

```bash
git clone https://github.com/kiroai62-create/aspcs-web-final.git
cd aspcs-web-final
```

### 3. Settings file banao

```bash
cp .env.example .env
nano .env
```

Isme bharo:

- `SITE_URL` = aapka domain, jaise `https://aspcspatna.ac.in`
- `JWT_SECRET` aur `JWT_REFRESH_SECRET` = do alag random strings. Banane ke liye:
  ```bash
  docker run --rm node:22-slim node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```
- `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` = pehla admin login
- `ALLOWED_ORIGINS` = aapka domain (`https://aspcspatna.ac.in,https://www.aspcspatna.ac.in`)

Save: `Ctrl+O`, Enter, `Ctrl+X`.

### 4. Chalu karo

```bash
docker compose up -d --build
```

Pehli baar 3-5 minute lagenge. Check karo: `http://<server-ip>:3000` khulna chahiye.

Data Docker volume `aspcs-data` me rehta hai, restart/update par safe hai.

### 5. Update karna (naya code aane par)

```bash
cd aspcs-web-final
git pull
docker compose up -d --build
```

### Kaam ke commands

```bash
docker compose ps                 # chal raha hai ya nahi
docker compose logs -f backend    # backend ke logs (admin password bhi yahin dikhta hai)
docker compose logs -f frontend   # website ke logs
docker compose restart            # restart
```

Ab [Domain + HTTPS](#domain--https-vps-ke-liye) wala step karo.

---

## C. VPS, bina Docker (PM2)

### 1. Node.js 22 install karo (Ubuntu)

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs build-essential python3 git
sudo npm i -g pm2
```

### 2. Code + build

```bash
git clone https://github.com/kiroai62-create/aspcs-web-final.git
cd aspcs-web-final

# Backend
cd aspcs-web-main-backend
cp .env.example .env
nano .env        # NODE_ENV=production, JWT secrets, SEED_ADMIN_*, ALLOWED_ORIGINS
npm ci && npm run build
cd ..

# Website
cd aspcs-web-main
echo "BACKEND_URL=http://127.0.0.1:4000"      > .env.production
echo "NEXT_PUBLIC_APP_URL=https://aspcspatna.ac.in" >> .env.production
npm ci && npm run build
cd ..
```

### 3. Data folder + chalu karo

```bash
sudo mkdir -p /var/lib/aspcs && sudo chown $USER /var/lib/aspcs
pm2 start ecosystem.config.js
pm2 save
pm2 startup      # jo command ye print kare, use copy karke chalao (reboot ke baad auto start)
```

Data `/var/lib/aspcs` me rahega (`ecosystem.config.js` me badal sakte ho).

### 4. Update

```bash
git pull
(cd aspcs-web-main-backend && npm ci && npm run build)
(cd aspcs-web-main && npm ci && npm run build)
pm2 restart all
```

Logs: `pm2 logs aspcs-backend`, `pm2 logs aspcs-frontend`.

---

## D. Render.com

1. Render → **New → Blueprint** → ye GitHub repo choose karo. `render.yaml` se dono services ban jayengi.
2. Puchne par bharo: `SEED_ADMIN_PASSWORD`, `ALLOWED_ORIGINS` (website ka URL), `NEXT_PUBLIC_APP_URL`.
3. Backend ke liye **paid plan** chahiye, kyunki permanent disk (`/data`) free plan me nahi milti.
   Free plan par data har restart me mit jayega.
4. Custom domain website service (`aspcs-frontend`) par lagao.

---

## E. Koi bhi aur Docker hosting (Fly.io, Koyeb, DigitalOcean App Platform, etc.)

Dono folders me `Dockerfile` hai. Do services banao:

| Service | Folder | Port | Zaroori |
|---|---|---|---|
| backend | `aspcs-web-main-backend` | 4000 | Permanent volume `/data` + backend variables |
| website | `aspcs-web-main` | 3000 | `BACKEND_URL=http://<backend-internal-address>:4000`, `SITE_URL=https://<domain>` |

Website ka build arg `SITE_URL` bhi set karo (SEO ke liye).
Agar platform internal network nahi deta, to backend ko public URL do aur website me
`BACKEND_URL=https://<backend-public-url>` daalo.

> **Shared hosting (cPanel) ka note:** sasta shared hosting aksar Node.js 20+ aur
> SQLite native module support nahi karta. VPS ya upar wale platform use karo.

---

## Domain + HTTPS (VPS ke liye)

Sabse aasaan **Caddy** hai, jo SSL certificate apne aap lagata hai.

1. DNS me `A` record banao: `aspcspatna.ac.in` aur `www` → server ka IP.
   **MX records mat chhedna** (school email unpe chalta hai).
2. Caddy install:
   ```bash
   sudo apt install -y caddy
   sudo nano /etc/caddy/Caddyfile
   ```
3. Caddyfile me ye likho:
   ```
   aspcspatna.ac.in, www.aspcspatna.ac.in {
       request_body max_size 30MB
       reverse_proxy 127.0.0.1:3000
   }
   ```
4. `sudo systemctl reload caddy`. Bas, `https://aspcspatna.ac.in` chalu ho jayega.
5. Firewall: sirf 22, 80, 443 kholo. Port 4000 kabhi public mat karo.

Nginx pasand hai to `proxy_pass http://127.0.0.1:3000;` aur `client_max_body_size 30m;` lagao,
SSL ke liye `certbot --nginx`.

---

## Saare variables

### Backend

| Variable | Zaroori? | Kya hai |
|---|---|---|
| `NODE_ENV` | haan | `production` |
| `DATA_DIR` | haan | Permanent folder: database, uploads, reports |
| `PORT` | nahi | Default `4000` |
| `JWT_SECRET`, `JWT_REFRESH_SECRET` | recommended | Login security. Na do to khud ban kar `DATA_DIR/secrets.json` me save hote hain |
| `SEED_ADMIN_EMAIL` | recommended | Pehla Super Admin email |
| `SEED_ADMIN_PASSWORD` | recommended | Pehla Super Admin password (10+ akshar). Na do to logs me random password print hota hai |
| `SEED_DEMO_CONTENT` | nahi | `false` = demo blog posts mat daalo |
| `ALLOWED_ORIGINS` | haan, agar browser seedha backend ko call kare | Website URL(s), comma se alag |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | nahi | Parents ko report card email |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | nahi | WhatsApp notification |
| `GEMINI_API_KEY` | nahi | AI chatbot + AI remarks |

### Website

| Variable | Zaroori? | Kya hai |
|---|---|---|
| `BACKEND_URL` | haan | Backend ka address, jaise `http://127.0.0.1:4000` (bina `/api/v1`) |
| `NEXT_PUBLIC_APP_URL` / `SITE_URL` | haan | Aapka domain (SEO, sitemap, share links) |
| `NEXT_PUBLIC_API_BASE_URL` | nahi | Sirf tab jab browser seedha backend ko call kare (Railway par abhi yahi hai) |
| `PORT` | nahi | Default `3000` |

---

## Pehla login

1. `https://<aapka-domain>/admin/login`
2. Email/password = `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
   Password set nahi kiya tha to backend logs me "ADMIN LOGIN" box dekho.
3. Turant **Change Password** karo.
4. Staff ke account **User Management** se banao. Production me demo accounts
   (`office@...`, `editor@...`) band (disabled) bante hain.
5. Demo blog posts edit/delete kar do. **Settings → System Status** me dikhta hai kya chalu hai.

## Backup

Poora data ek hi jagah hai, `DATA_DIR`:

- Docker: `docker run --rm -v aspcs-web-final_aspcs-data:/data -v $PWD:/b alpine tar czf /b/aspcs-backup.tgz -C /data .`
- PM2: `tar czf aspcs-backup.tgz -C /var/lib/aspcs .`
- Railway / Render: volume/disk backup option on karo.

Hafte me kam se kam ek baar backup lo aur server ke bahar rakho.

## Problems

| Dikkat | Wajah / Fix |
|---|---|
| Blog article "temporarily unavailable" | Website backend tak nahi pahunch rahi. `https://<site>/api/v1/health` kholo, `{"status":"ok"}` aana chahiye. Nahi to `BACKEND_URL` check karo |
| Health par "BACKEND_URL is not set" | Website ke variables me `BACKEND_URL` daalo, restart karo |
| Health par "server is starting or unreachable" | Backend band hai ya address galat. Backend logs dekho |
| Login par "Too many login attempts" | 15 minute ruko (security ke liye) |
| Redeploy ke baad data gayab | `DATA_DIR` permanent volume par nahi hai |
| Photo upload fail (bade file) | Max 10 MB. Nginx/Caddy me body size 30 MB rakho |
| Build me `tsc: not found` | Purana code. `git pull` karke dobara build karo |
