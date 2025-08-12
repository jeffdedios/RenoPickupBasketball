import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./auth";
import {
  insertLocationSchema,
  insertEventSchema,
  insertSignUpSchema,
  insertGameResultSchema,
  updateUserProfileSchema,
  insertChatMessageSchema,
} from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      // Return user without password hash
      const { passwordHash, ...userResponse } = user;
      res.json(userResponse);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  app.put('/api/auth/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.id;
      const profileData = updateUserProfileSchema.parse(req.body);
      const updatedUser = await storage.updateUserProfile(userId, profileData);
      // Return user without password hash
      const { passwordHash, ...userResponse } = updatedUser;
      res.json(userResponse);
    } catch (error) {
      console.error("Error updating user profile:", error);
      if (error instanceof Error && error.name === 'ZodError') {
        res.status(400).json({ message: "Invalid profile data", error: error.message });
      } else {
        res.status(500).json({ message: "Failed to update profile" });
      }
    }
  });

  // Event routes
  app.get('/api/events/upcoming', async (req, res) => {
    try {
      const event = await storage.getUpcomingEvent();
      res.json(event);
    } catch (error) {
      console.error("Error fetching upcoming event:", error);
      res.status(500).json({ message: "Failed to fetch upcoming event" });
    }
  });

  app.get('/api/events', async (req, res) => {
    try {
      const events = await storage.getEvents();
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ message: "Failed to fetch events" });
    }
  });

  app.post('/api/events', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const eventData = insertEventSchema.parse(req.body);
      const event = await storage.createEvent(eventData);
      res.json(event);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ message: "Failed to create event" });
    }
  });

  app.put('/api/events/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      const eventData = insertEventSchema.partial().parse(req.body);
      const event = await storage.updateEvent(id, eventData);
      res.json(event);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ message: "Failed to update event" });
    }
  });

  app.delete('/api/events/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      await storage.deleteEvent(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ message: "Failed to delete event" });
    }
  });

  // Sign-up routes
  app.post('/api/events/:id/signup', isAuthenticated, async (req: any, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.user.id;

      // Check if user already signed up
      const existing = await storage.getUserSignUpForEvent(eventId, userId);
      if (existing) {
        return res.status(400).json({ message: "Already signed up for this event" });
      }

      const signUp = await storage.createSignUp({
        eventId,
        userId,
        source: 'self',
      });

      res.json(signUp);
    } catch (error) {
      console.error("Error creating sign-up:", error);
      res.status(500).json({ message: "Failed to sign up" });
    }
  });

  app.delete('/api/events/:id/signup', isAuthenticated, async (req: any, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.user.id;

      await storage.removeSignUp(eventId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing sign-up:", error);
      res.status(500).json({ message: "Failed to remove sign-up" });
    }
  });

  app.get('/api/events/:id/signups', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const signUps = await storage.getEventSignUps(eventId);
      res.json(signUps);
    } catch (error) {
      console.error("Error fetching sign-ups:", error);
      res.status(500).json({ message: "Failed to fetch sign-ups" });
    }
  });

  // Admin sign-up management
  app.post('/api/events/:id/signups', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const eventId = parseInt(req.params.id);
      const signUpData = insertSignUpSchema.extend({
        userId: z.string(),
      }).parse({
        ...req.body,
        eventId,
        source: 'admin',
      });

      const signUp = await storage.createSignUp(signUpData);
      res.json(signUp);
    } catch (error) {
      console.error("Error creating admin sign-up:", error);
      res.status(500).json({ message: "Failed to create sign-up" });
    }
  });

  app.delete('/api/events/:eventId/signups/:userId', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const eventId = parseInt(req.params.eventId);
      const userId = req.params.userId;

      await storage.removeSignUp(eventId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing admin sign-up:", error);
      res.status(500).json({ message: "Failed to remove sign-up" });
    }
  });

  // Location routes
  app.get('/api/locations', async (req, res) => {
    try {
      const locations = await storage.getLocations();
      res.json(locations);
    } catch (error) {
      console.error("Error fetching locations:", error);
      res.status(500).json({ message: "Failed to fetch locations" });
    }
  });

  app.post('/api/locations', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const locationData = insertLocationSchema.parse(req.body);
      const location = await storage.createLocation(locationData);
      res.json(location);
    } catch (error) {
      console.error("Error creating location:", error);
      res.status(500).json({ message: "Failed to create location" });
    }
  });

  app.get('/api/locations/recommend', async (req, res) => {
    try {
      const playerCount = parseInt(req.query.players as string) || 0;
      const recommendedLocation = await storage.getRecommendedLocation(playerCount);
      res.json(recommendedLocation);
    } catch (error) {
      console.error("Error getting location recommendation:", error);
      res.status(500).json({ message: "Failed to get location recommendation" });
    }
  });

  app.get('/api/events/:id/location-recommendation', async (req, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const recommendation = await storage.getRecommendedLocationForEvent(eventId);
      res.json(recommendation);
    } catch (error) {
      console.error("Error getting event location recommendation:", error);
      res.status(500).json({ message: "Failed to get event location recommendation" });
    }
  });

  app.put('/api/locations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      const locationData = insertLocationSchema.partial().parse(req.body);
      const location = await storage.updateLocation(id, locationData);
      res.json(location);
    } catch (error) {
      console.error("Error updating location:", error);
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  app.delete('/api/locations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      await storage.deleteLocation(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting location:", error);
      res.status(500).json({ message: "Failed to delete location" });
    }
  });

  app.put('/api/locations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      const locationData = insertLocationSchema.partial().parse(req.body);
      const location = await storage.updateLocation(id, locationData);
      res.json(location);
    } catch (error) {
      console.error("Error updating location:", error);
      res.status(500).json({ message: "Failed to update location" });
    }
  });

  app.delete('/api/locations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const id = parseInt(req.params.id);
      await storage.deleteLocation(id);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting location:", error);
      res.status(500).json({ message: "Failed to delete location" });
    }
  });

  // Game result routes
  app.post('/api/events/:id/results', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const eventId = parseInt(req.params.id);
      const resultData = insertGameResultSchema.parse({
        ...req.body,
        eventId,
      });

      const result = await storage.createGameResult(resultData);
      
      // Mark event as completed
      await storage.updateEvent(eventId, { status: 'completed' });

      res.json(result);
    } catch (error) {
      console.error("Error creating game result:", error);
      res.status(500).json({ message: "Failed to create game result" });
    }
  });

  app.put('/api/events/:id/results', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const eventId = parseInt(req.params.id);
      const resultData = insertGameResultSchema.partial().parse(req.body);

      const result = await storage.updateGameResult(eventId, resultData);
      res.json(result);
    } catch (error) {
      console.error("Error updating game result:", error);
      res.status(500).json({ message: "Failed to update game result" });
    }
  });

  // Chat routes
  app.get('/api/events/:id/chat', isAuthenticated, async (req: any, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.user.id;
      
      // Check if user is signed up for this event
      const userSignUp = await storage.getUserSignUpForEvent(eventId, userId);
      if (!userSignUp) {
        return res.status(403).json({ message: "You must be signed up for this event to view the chat" });
      }
      
      const messages = await storage.getEventChatMessages(eventId);
      res.json(messages);
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.status(500).json({ message: "Failed to fetch chat messages" });
    }
  });

  app.post('/api/events/:id/chat', isAuthenticated, async (req: any, res) => {
    try {
      const eventId = parseInt(req.params.id);
      const userId = req.user.id;
      
      // Check if user is signed up for this event
      const userSignUp = await storage.getUserSignUpForEvent(eventId, userId);
      if (!userSignUp) {
        return res.status(403).json({ message: "You must be signed up for this event to send messages" });
      }
      
      const messageData = insertChatMessageSchema.parse({
        eventId,
        userId,
        message: req.body.message,
      });
      
      const message = await storage.createChatMessage(messageData);
      res.json(message);
    } catch (error) {
      console.error("Error creating chat message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  app.delete('/api/events/:eventId/chat/:messageId', isAuthenticated, async (req: any, res) => {
    try {
      const messageId = parseInt(req.params.messageId);
      const userId = req.user.id;
      
      await storage.deleteChatMessage(messageId, userId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting chat message:", error);
      res.status(500).json({ message: "Failed to delete message" });
    }
  });

  // Analytics routes
  app.get('/api/analytics', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.id);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const [totalPlayers, completedGames, attendanceRate] = await Promise.all([
        storage.getTotalPlayersCount(),
        storage.getCompletedGamesCount(),
        storage.getAverageAttendanceRate(),
      ]);

      res.json({
        totalPlayers,
        completedGames,
        attendanceRate,
      });
    } catch (error) {
      console.error("Error fetching analytics:", error);
      res.status(500).json({ message: "Failed to fetch analytics" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
