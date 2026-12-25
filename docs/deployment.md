# Deployment

DM Sim Labs serves the built React client and Express API from the same Node process. The SQLite database is stored at `DB_PATH`; persist its parent directory between container replacements.

## Docker Compose

1. Copy `.env.example` to `.env` on the deployment host. Set a unique secret:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
   ```

2. Put that value in `JWT_SECRET` in the host's private `.env`. Do not commit or share the file.
3. Build and start the application:

   ```powershell
   docker compose up --build -d
   ```

4. Open `http://localhost:5000`; check `http://localhost:5000/health`.

Compose keeps SQLite under the named `dm-sim-data` volume. Back up that volume before replacing data or changing database settings. `docker compose down -v` removes the database volume and should not be used for a normal update.

## Jenkins and AWS EC2

The `Jenkinsfile` runs dependency installation, the backend integration suite, and a production frontend build. Configure a Jenkins Docker-capable agent and add:

- `docker-registry`: username/password credential for the image registry.
- An SSH private-key credential (default ID `aws-ec2-deploy-key`) permitted to deploy to the EC2 host.
- Jenkins parameters `IMAGE_REPO`, `EC2_HOST`, `EC2_USER`, and `EC2_DEPLOY_PATH`.

Set `PUBLISH_IMAGE` to publish and optionally deploy. On EC2, install Docker Engine and the Compose plugin, create `EC2_DEPLOY_PATH/.env` with a private `JWT_SECRET`, and allow inbound traffic only on the required application/reverse-proxy ports. The EC2 host must be able to pull the published image; configure registry access there if the image is private. Configure DNS/TLS through a reverse proxy for a public production domain.

The application uses no real ad network or payment provider. Campaign metrics and INR wallet amounts are educational simulations only.
