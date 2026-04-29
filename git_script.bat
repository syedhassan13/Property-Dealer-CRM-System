@echo off
git config user.name "Syed Hassan"
git config user.email "syedhassan13@users.noreply.github.com"

git remote add origin https://github.com/syedhassan13/Property-Dealer-CRM-System.git

git add package.json package-lock.json tsconfig.json next.config.ts tailwind.config.ts .gitignore src/app/layout.tsx src/app/page.tsx src/app/globals.css
git commit -m "Initialize Next.js project with Tailwind CSS and basic configuration"

git checkout -b database-setup
git add src/lib/mongodb.ts src/lib/types.ts
git commit -m "Setup MongoDB singleton connection and TypeScript interfaces"
git checkout master
git merge database-setup

git checkout -b database-models
git add src/models/
git commit -m "Create Mongoose models for User, Lead, Activity, and Notification"
git checkout master
git merge database-models

git checkout -b authentication
git add src/lib/auth.ts src/app/api/auth/ src/app/login/ src/app/signup/ src/types/ src/app/providers.tsx
git commit -m "Implement NextAuth credentials authentication with JWT strategy"
git checkout master
git merge authentication

git checkout -b middleware-and-rbac
git add src/proxy.ts src/lib/rate-limit.ts src/lib/validations.ts
git commit -m "Add role-based route protection, rate limiting, and Zod validations"
git checkout master
git merge middleware-and-rbac

git checkout -b lead-management
git add src/app/api/leads/ src/app/dashboard/leads/
git commit -m "Implement Lead CRUD operations and UI components"
git checkout master
git merge lead-management

git checkout -b real-time-updates
git add server.ts src/components/SocketProvider.tsx tsconfig.server.json
git commit -m "Setup custom Next.js server with Socket.io for real-time lead updates"
git checkout master
git merge real-time-updates

git checkout -b utilities
git add src/lib/email.ts src/lib/ai-suggestions.ts
git commit -m "Add email notification service and AI follow-up suggestions"
git checkout master
git merge utilities

git checkout -b analytics-dashboard
git add src/app/api/analytics/ src/app/api/activities/ src/app/api/notifications/ src/app/api/users/ src/app/api/seed/ src/app/dashboard/agents/ src/app/dashboard/page.tsx src/app/dashboard/layout.tsx
git commit -m "Build Admin Analytics Dashboard, activity timeline, and agent performance"
git checkout master
git merge analytics-dashboard

git checkout -b ui-components
git add src/components/Sidebar.tsx src/components/Topbar.tsx
git commit -m "Develop Dashboard layout, Sidebar, and Topbar components"
git checkout master
git merge ui-components

git add .
git commit -m "Final polish, bug fixes, and cleanups"

echo Git setup and branching completed successfully!
