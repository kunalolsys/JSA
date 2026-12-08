# JSA CRM Frontend (Vite + React + TypeScript + Ant Design + Tailwind)

Enterprise-grade CRM frontend built to match the `jsa-crm-backend` APIs with:
- Centralized Design Tokens (`src/theme/designTokens.ts` & `src/styles/global.css`)
- Light & Dark Mode with persistence (`ThemeContext`)
- Customizable & Draggable Columns Table (`CommonDataTable`) with Show/Hide Columns, Reordering, Reset, Density Toggle, Quick Search, and Saved Preferences in `localStorage`
- Reusable UI Primitives (`PageHeader`, `StatCard`, `CommonDrawerForm`, `CommonStatusTag`, `CommonImportExportModal`)
- Complete CRM Modules: Dashboard, Lead List, Direct Entry Form (`JSA-XXXXX`), Report Filter & Excel Export, Due Payment List, Sales Agents, Roles, Permissions, Tags, Categories, Business Categories.

## Quick Start
```bash
npm install
cp .env.example .env
npm run dev
```
