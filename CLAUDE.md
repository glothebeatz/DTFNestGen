# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Development
- `npm run dev` - Start development server with TypeScript compilation
- `npm run build` - Build production bundle (Vite + ESBuild)
- `npm start` - Start production server
- `npm run check` - Run TypeScript type checking
- `npm run db:push` - Push database schema changes using Drizzle Kit

### Development Environment
The application runs on port 5000 (configured via PORT environment variable). The development server uses Vite with HMR and serves both the API and client from the same port.

## Architecture

### Monorepo Structure
- `client/` - React frontend with Vite build system
- `server/` - Express.js API server with TypeScript
- `shared/` - Common schemas and types shared between client/server

### Technology Stack
- **Frontend**: React 18 + TypeScript, Vite, Tailwind CSS, Shadcn/ui components
- **Backend**: Express.js, TypeScript, Drizzle ORM
- **Database**: PostgreSQL (Neon serverless) with Drizzle ORM
- **State Management**: TanStack Query for server state, local state for UI
- **Routing**: Wouter for client-side routing
- **Canvas**: HTML5 Canvas for DTF nesting visualization

### Core Domain
This is a DTF (Direct-to-Film) printing nesting optimization application. Key business logic includes:
- **Canvas Management**: Interactive design placement on configurable film sheets
- **Nesting Algorithm**: Bottom-Left Fill algorithm for optimal design packing
- **Cost Calculation**: Real-time material utilization and cost metrics
- **Design Upload**: Multi-format image processing (PNG, JPG, SVG)

### Database Schema
Located in `shared/schema.ts` using Drizzle ORM with PostgreSQL:
- **Users**: Authentication, business info, trial/subscription management
- **Projects**: Canvas configurations and nesting settings
- **Designs**: Individual design files with placement coordinates

### Path Aliases
- `@/*` - Points to `client/src/*`
- `@shared/*` - Points to `shared/*`

### Key Components
- `server/routes.ts` - Main API endpoint definitions
- `server/storage.ts` - In-memory data persistence (development)
- `server/index.ts` - Express server setup with logging middleware
- Canvas-based UI for drag-and-drop design manipulation

### Environment Requirements
- `DATABASE_URL` - PostgreSQL connection string (required for production)
- `PORT` - Server port (defaults to 5000)

### Development Notes
- TypeScript strict mode enabled
- ESM modules throughout
- Development uses in-memory storage, production uses PostgreSQL
- Vite dev server proxies API requests in development
- Express serves static files in production