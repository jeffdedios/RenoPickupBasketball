# Overview

This is a weekly basketball league sign-up application built with React and Express. The app allows players to join a Saturday morning basketball league by signing up for weekly games, viewing participant rosters, and tracking game history. It eliminates the chaos of group chat coordination by providing a centralized platform for game organization and player management.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite for build tooling
- **UI Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query (React Query) for server state management and caching
- **Routing**: Wouter for client-side routing
- **Theme Support**: Custom theme provider with light/dark mode support

## Backend Architecture
- **Framework**: Express.js with TypeScript
- **Authentication**: Replit Auth with OpenID Connect integration and session management
- **Database ORM**: Drizzle ORM for type-safe database operations
- **Session Storage**: PostgreSQL-based session store using connect-pg-simple
- **API Design**: RESTful API endpoints with proper error handling and middleware

## Database Design
- **Database**: PostgreSQL with Neon serverless hosting
- **Schema**: Users, locations, events, sign-ups, game results, and sessions tables
- **Relations**: Proper foreign key relationships between users, events, and sign-ups
- **Authentication Storage**: Built-in support for Replit Auth session management

## Authentication & Authorization
- **Authentication**: Replit Auth with OIDC (OpenID Connect) flow
- **Session Management**: Server-side sessions stored in PostgreSQL
- **Authorization**: Role-based access with admin privileges for event management
- **Security**: HTTP-only cookies, CSRF protection, and secure session configuration

## Key Features
- **Event Management**: Create and manage weekly basketball events with location details
- **Sign-up System**: Players can sign up for upcoming games with capacity limits
- **Roster Display**: Real-time participant lists with minimum player requirements
- **Game History**: Track past events and game results
- **Admin Dashboard**: Administrative interface for managing locations, events, and game results
- **Dynamic Location Selection**: Intelligent location recommendations based on actual player sign-ups
- **Location Management**: Complete CRUD operations for basketball court locations
- **Court Optimization**: Automatic court count suggestions based on player capacity
- **Real-time Chat**: In-game messaging system for players signed up for the same event with auto-expansion when messages exist
- **Social Sharing**: Invite friends functionality with multiple sharing options (link copy, WhatsApp, SMS)
- **Smart Chat Interface**: Chat automatically expands when existing messages are detected, improving user experience
- **Responsive Design**: Mobile-first design with adaptive UI components

# External Dependencies

## Database & Infrastructure
- **Neon Database**: PostgreSQL serverless database hosting
- **Replit Auth**: Authentication and user management service
- **Replit Development**: Development environment and deployment platform

## Frontend Libraries
- **Radix UI**: Headless UI components for accessibility and functionality
- **Tailwind CSS**: Utility-first CSS framework for styling
- **TanStack Query**: Server state management and data fetching
- **Wouter**: Lightweight client-side routing
- **React Hook Form**: Form validation and management
- **Date-fns**: Date manipulation and formatting utilities

## Backend Libraries
- **Drizzle ORM**: Type-safe database ORM with PostgreSQL support
- **Express Session**: Session management middleware
- **Connect PG Simple**: PostgreSQL session store adapter
- **OpenID Client**: OIDC authentication client for Replit Auth
- **Passport**: Authentication middleware framework

## Development Tools
- **Vite**: Fast build tool and development server
- **TypeScript**: Type safety and developer experience
- **ESBuild**: Fast JavaScript bundler for production builds
- **PostCSS**: CSS processing with Tailwind CSS integration