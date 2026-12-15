# MINEX – Mining Equipment Monitoring (FRONTEND)

MINEX is a web app for keeping track of heavy mining equipment (excavators, bulldozers, dump trucks, drills, cranes). It shows where each machine is, what condition it is in, who has it, and what inspections and maintenance are done or coming up.

## What it does

- **Dashboard** – equipment overview with a monthly activity chart, a maintenance calendar, and a searchable equipment table you can filter by site and status.
- **Equipment details** – one page per machine: specs, current assignment, assignment history, inspections, and maintenance.
- **Inspections** – record, view, and edit inspections (condition, findings, recommendations, result). Search, filter by result, and filter by date range.
- **Maintenance** – schedule services and see maintenance records. Filter by date range. Services past their date show as overdue.
- **Sites & categories** – the mining sites and equipment categories.
- **Activity log** – a table of everything that was done in the system, filterable by type and date range.
- **Users** – add and edit accounts and roles.
- **Pop-up forms** – add/edit equipment, assign equipment, schedule maintenance, add/edit inspections, and add/edit users, all with validation and a "saved" message.

### Roles

| Role | Can do |
|---|---|
| Admin | Everything, including users and the activity log |
| Equipment Manager | Add and assign equipment |
| Maintenance Staff | Schedule maintenance and record inspections |

The sidebar currently has a **demo user switcher** to try each role. A real login comes when we connect to the backend.

## Built with

- [Nuxt 4](https://nuxt.com) (Vue 3) and [Pinia](https://pinia.vuejs.org) for state
- [Tailwind CSS 4](https://tailwindcss.com) for styling
- [Involve](https://github.com/StefanPeev/Involve) font (SIL Open Font License), "Earth" color palette

## Getting started

You need [Node.js](https://nodejs.org) (the LTS version, 20.19 or newer) and Git.

```bash
git clone https://github.com/irenerosie-web/ITE-18-FINAL-PROJECT.git
cd ITE-18-FINAL-PROJECT
npm install
npm run dev
```

Then open <http://localhost:3000>.

| Command | What it does |
|---|---|
| `npm run dev` | Start the app while developing (updates as you save) |
| `npm run build` | Build the app and check for errors |
| `npm run preview` | Run the built app locally |

## How the data works

Right now the app talks to a **sample server** that lives inside this project (`server/`). It starts with example data and keeps whatever you add or edit in a `.data` folder.

- To go back to the starting data, stop the app, delete the `.data` folder, and start it again.
- The sample data uses the same table and column names as the backend team's ERD (`equipment`, `inspection_records`, `maintenance_schedules`, `users`, and so on), so switching to the real backend should be mostly a settings change.

### Connecting to the real backend

1. Set `apiBase` in `nuxt.config.ts` to the backend's address.
2. Check that their responses use the ERD's field names. If not, adjust `app/stores/mining.ts`.
3. The app expects `GET /<table>` to list rows, `POST /<table>` to add one, and `PATCH /<table>/<id>` to change one. If their routes differ, change the two calls in `app/stores/mining.ts` (`loadAll` and `save`).
4. Replace the demo user switcher with the backend's login (`app/composables/useCurrentUser.ts`).
5. `server/utils/rules.ts` lists the checks the sample server makes when saving (unique asset codes, no future dates, only active users and sites). The real backend should make the same checks.

## Project structure

```
app/
  components/        AppSidebar, dashboard widgets, pop-up forms (forms/), reusable pieces (ui/)
  composables/       current user, pop-up state, shared form logic
  pages/             dashboard, equipment, inspections, maintenance, sites, activity, users
  stores/mining.ts   loads and saves all data, plus filters and joined lists
  assets/css/        colors, font, and animations
server/              the sample server (data, save rules, API routes)
shared/constants.ts  status lists used by both the app and the sample server
public/              logo, favicon, and font files
```

## Known limits and next steps

- Not yet connected to the real backend (sample server only).
- Sign-in is a demo switcher, not a real login.
- Maintenance records and sites/categories can be viewed but not yet added or edited from the app.
- Adding an inspection does not change the machine's own condition status.

## Team

- Irene Rose Idea
- Novafe Elvira

Course: ITE 18 · Frontend Track
