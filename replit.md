# DTF Auto-Nesting Software

## Overview

This is a professional DTF (Direct-to-Film) printing nesting optimization software designed to maximize material efficiency and minimize waste in print production. The application provides an intelligent canvas-based interface where users can upload designs, configure material settings, and automatically optimize the placement of multiple designs on DTF film sheets. The system calculates material utilization, cost metrics, and provides real-time feedback to help print shops optimize their production workflows.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **React + TypeScript**: Modern component-based UI with full type safety
- **Vite**: Fast development server and build tool optimized for React
- **Tailwind CSS**: Utility-first styling with dark theme support
- **Shadcn/ui Components**: Professional component library built on Radix UI primitives
- **React Query (TanStack Query)**: Server state management with caching and synchronization
- **Wouter**: Lightweight client-side routing

### Backend Architecture
- **Express.js**: RESTful API server with TypeScript support
- **Memory Storage**: In-memory data persistence for prototyping (ready for database migration)
- **File Upload**: Multer middleware for handling design image uploads with base64 encoding
- **Session Management**: Express sessions with potential PostgreSQL backing

### Canvas and Nesting Engine
- **HTML5 Canvas**: High-performance rendering for design visualization and manipulation
- **Bottom-Left Fill Algorithm**: Primary nesting optimization algorithm for efficient packing
- **Real-time Geometry Calculations**: Coordinate transformations, area calculations, and collision detection
- **Multi-unit Support**: Seamless conversion between millimeters and inches
- **Zoom and Pan**: Interactive canvas controls for detailed design placement

### Design Management System
- **Multi-format Support**: PNG, JPG, and SVG image processing
- **Drag-and-Drop Interface**: Intuitive design upload and canvas manipulation
- **Design Library**: Organized storage and retrieval of uploaded designs
- **Automatic Dimension Detection**: Intelligent extraction of design boundaries and sizes

### Data Models
- **Projects**: Container for canvas settings and design collections
- **Designs**: Individual design files with placement coordinates, rotation, and copy count
- **Canvas Settings**: Dimensions, material costs, spacing, and optimization preferences

### State Management
- **Local Component State**: Canvas interactions, UI controls, and temporary data
- **Server State**: Projects, designs, and persistent configuration via React Query
- **Real-time Updates**: Automatic efficiency calculation and cost metrics

## External Dependencies

### UI Framework
- **Radix UI**: Headless component primitives for accessibility and behavior
- **Lucide React**: Modern icon library for consistent visual elements
- **Class Variance Authority**: Type-safe component variant management

### Development Tools
- **ESBuild**: Fast JavaScript bundling for production builds
- **TSX**: TypeScript execution for development server
- **Drizzle ORM**: Type-safe database schema and query builder (PostgreSQL ready)

### File Handling
- **Multer**: Multipart form data processing for image uploads
- **Base64 Encoding**: Image data storage and transmission

### Database Infrastructure
- **Neon Database**: Serverless PostgreSQL for production deployment
- **Drizzle Kit**: Database migration and schema management tools
- **Connection Pooling**: Optimized database connections for scalability

The architecture supports both development with in-memory storage and production deployment with PostgreSQL, providing a clear migration path as the application scales.