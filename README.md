# Benjamin Nie | Personal Portfolio

A portfolio of software engineering projects and computational research. Built with the Next.js App Router, React, TypeScript, and Tailwind CSS.

## Site overview

| Section | Route | Content |
| --- | --- | --- |
| Experience | `/experience` | Software engineering and computational research internships. |
| Projects | `/projects` | AgentDB, a database for AI agent workflows, and [Scute](https://github.com/benjamin-nie24/scute), a campus walking route planner. |
| About | `/about` | Education, technical skills, and links to the résumé and GitHub profile. |

## Local development

Requires Node.js 20.9 or later and npm. From the repository root, install the locked dependencies and start the development server.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) in your browser.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check TypeScript types. |
| `npm run build` | Create a production build. |
| `npm start` | Serve the production build locally after building. |

