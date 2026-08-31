# Disaster Recovery Plan (DRP)

## Objective
To ensure business continuity by defining clear procedures for backing up data and restoring the system in the event of a catastrophic failure.

## 1. Automated Backups

### Database Snapshots
A daily automated snapshot is taken at 02:00 AM via the `db-backup` Docker container (using the `databack/mysql-backup` image).
Additionally, manual or cron-scheduled backups can be triggered using our custom script:
```bash
cd backend
npm run backup
```
This leverages `mysqldump` to export a complete, gzip-compressed point-in-time SQL snapshot to the `backups/` directory.

### Retention Policy
The custom `npm run backup` script automatically prunes snapshots older than 7 days to conserve disk space.
It is recommended that off-site replication (e.g., AWS S3 or Google Cloud Storage) is configured to copy the contents of the `backups/` directory daily.

---

## 2. Restoration Procedures

### Scenario A: Database Corruption (Rollback to previous snapshot)

1. **Locate the latest backup**: Check the `backups/` directory on the server for the most recent `.sql.gz` file.
2. **Stop application traffic**: 
   ```bash
   docker compose stop frontend backend admin caddy
   ```
3. **Restore the database**:
   ```bash
   # Decompress the backup
   gunzip -c backups/grocery_ecommerce-backup-YYYY-MM-DD.sql.gz > restore.sql

   # Pipe it directly into the MySQL container
   cat restore.sql | docker exec -i groceryhub-mysql mysql -u root -p<ROOT_PASSWORD> grocery_ecommerce
   ```
4. **Verify and Restart**:
   ```bash
   docker compose up -d
   ```

### Scenario B: Complete Server Loss (Cold Start)

If the production server is completely destroyed but you have an off-site backup:
1. **Provision a new server**: Create a new Ubuntu instance.
2. **Install dependencies**: Install Docker, Docker Compose, and Git.
3. **Pull source code**:
   ```bash
   git clone <repo-url> /opt/groceryhub
   cd /opt/groceryhub
   ```
4. **Restore environment variables**: Fetch the `.env` file from your secure password manager or CI/CD secrets manager and place it in the root directory.
5. **Boot infrastructure**:
   ```bash
   docker compose up -d --build
   ```
6. **Restore Database**: Follow the steps in Scenario A using your off-site `.sql.gz` backup.
7. **DNS Failover**: Update your DNS records (A/CNAME) to point to the new server's IP address. Caddy will automatically provision new Let's Encrypt TLS certificates.

---

## 3. High Availability (Future Considerations)
To further improve our RTO (Recovery Time Objective) and RPO (Recovery Point Objective), the following should be considered for future architectural iterations:
- Migrate from a single Dockerized MySQL instance to a managed database service (e.g., AWS RDS or DigitalOcean Managed Databases) with automated daily snapshots and point-in-time recovery.
- Implement a load balancer across multiple application nodes to ensure zero-downtime deployments and resilience against single-node failure.
