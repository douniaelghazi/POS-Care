# POS Care

POS Care is a point-of-sale terminal repair management app. Partners submit repair requests and track their terminals; reception and technicians process repairs; managers oversee operations and import repair data.

## Architecture

- **Frontend:** React Native with Expo, including Expo Web.
- **Backend:** Node.js and Express REST API.
- **Database:** Local MySQL, compatible with XAMPP, Laragon, and phpMyAdmin.
- **Database setup:** On startup the backend creates `poscare_db` and its tables, then seeds demo users and sample records when the relevant tables are empty. The SQL schema is in [`poscare-backend/schema.sql`](./poscare-backend/schema.sql).

## Requirements

- Node.js and npm
- MySQL running locally on port `3306` (start it from XAMPP or Laragon)

## Install

From the project root, install the dependencies for the launcher and both apps:

```powershell
npm install
npm --prefix poscare-backend install
npm --prefix poscare-frontend install
```

The backend reads its settings from `poscare-backend/.env`. A default local configuration is included; if you need to recreate it, copy the example:

```powershell
Copy-Item poscare-backend\.env.example poscare-backend\.env
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL user |
| `DB_PASSWORD` | *(empty)* | MySQL password |
| `DB_NAME` | `poscare_db` | Database name |
| `PORT` | `5000` | Backend API port |

Change these values in `.env` if your local MySQL setup uses different credentials.

## Start the project

**Windows quick launch:** double-click [`LANCER-POSCARE.bat`](./LANCER-POSCARE.bat). It checks that MySQL is listening on port `3306`, starts the backend and Expo Web together with labeled logs, and opens `http://localhost:8081` in your browser. If MySQL is stopped, start it in XAMPP or Laragon and run the launcher again.

Alternatively, run from the project root:

```powershell
npm start
```

To run the backend and frontend separately, open two terminals in the project root and run one command in each:

```powershell
npm --prefix poscare-backend start
npm --prefix poscare-frontend run web
```

The frontend uses `http://localhost:5000/api` for its backend API.

## Database and phpMyAdmin

The backend initializes the database automatically when it starts. To view it, open [http://localhost/phpmyadmin](http://localhost/phpmyadmin) and select **`poscare_db`** from the database list. You can also import `poscare-backend/schema.sql` using phpMyAdmin's **Import** tab; it creates the database and tables.

The schema includes users, partners, terminals, repairs and status history, quotes and quote parts, parts used, notifications, problems, parts, sessions, and repair requests. Tables use InnoDB and utf8mb4.

## Roles and repair workflow

The API uses bearer-token sessions and role-based access control. Partner data is scoped to the signed-in partner.

- **Partner:** registers or signs in, submits one or more terminal repair requests, decides on their out-of-warranty quotes, and confirms delivery after shipping.
- **Reception:** receives submitted terminals and ships repairs that are ready.
- **Technician:** diagnoses repairs, records diagnosis and replacement parts, prepares quotes when required, performs repairs, and advances repairs through quality control.
- **Manager:** has operational oversight, can perform manager-authorized transitions, view statistics, and import Excel data.

Typical repair states are **Submitted → Received → Diagnosing → Repairing or Awaiting approval → QC check → Ready to ship → Shipped → Closed**. A repair can also be marked **No fault / scrap**. Status changes are recorded in the repair history and may trigger role-targeted notifications.

Warranty is determined from each terminal's warranty end date. A repair is marked as a repeat when that serial number already has repair history. Technicians can flag a repair for an out-of-warranty quote; quotes total the selected parts and labor. Partners can approve or reject pending quotes.

The app presents quote and shipping/receipt documents from repair details. Managers and reception can import `.xlsx`, `.xls`, or `.csv` files; the importer can create missing terminals and catalog entries, records repairs, detects repeat serials, and returns an import report.

## Demo accounts

All demo accounts use password **`123`**:

| Role | Email |
| --- | --- |
| Manager | `admin@poscare.ma` |
| Reception | `reception@poscare.ma` |
| Technician | `tech@poscare.ma` |
| Partner | `partner@poscare.ma` |

These are local demonstration credentials, not production credentials.
