import {
  users,
  locations,
  events,
  signUps,
  gameResults,
  chatMessages,
  type User,
  type UpsertUser,
  type UpdateUserProfile,
  type SignUpData,
  type Location,
  type InsertLocation,
  type Event,
  type InsertEvent,
  type SignUp,
  type InsertSignUp,
  type GameResult,
  type InsertGameResult,
  type ChatMessage,
  type InsertChatMessage,
  type EventWithLocation,
  type SignUpWithUser,
  type ChatMessageWithUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, isNull, gte, sql } from "drizzle-orm";
import bcrypt from "bcrypt";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(userData: SignUpData): Promise<User>;
  updateUserProfile(id: string, profile: UpdateUserProfile): Promise<User>;
  // Legacy for session compatibility
  upsertUser(user: UpsertUser): Promise<User>;

  // Location operations
  getLocations(): Promise<Location[]>;
  createLocation(location: InsertLocation): Promise<Location>;
  updateLocation(id: number, location: Partial<InsertLocation>): Promise<Location>;
  deleteLocation(id: number): Promise<void>;
  getRecommendedLocation(playerCount: number): Promise<Location | null>;
  getRecommendedLocationForEvent(eventId: number): Promise<{ currentLocation: Location | null; recommendedLocation: Location | null; needsChange: boolean; reason: string }>;

  // Event operations
  getUpcomingEvent(): Promise<EventWithLocation | undefined>;
  getEvents(): Promise<EventWithLocation[]>;
  createEvent(event: InsertEvent): Promise<Event>;
  updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event>;
  deleteEvent(id: number): Promise<void>;
  getEventById(id: number): Promise<EventWithLocation | undefined>;

  // Sign-up operations
  getEventSignUps(eventId: number): Promise<SignUpWithUser[]>;
  createSignUp(signUp: InsertSignUp): Promise<SignUp>;
  removeSignUp(eventId: number, userId: string): Promise<void>;
  getUserSignUpForEvent(eventId: number, userId: string): Promise<SignUp | undefined>;

  // Game result operations
  createGameResult(result: InsertGameResult): Promise<GameResult>;
  updateGameResult(eventId: number, result: Partial<InsertGameResult>): Promise<GameResult>;
  getGameResult(eventId: number): Promise<GameResult | undefined>;

  // Analytics
  getTotalPlayersCount(): Promise<number>;
  getCompletedGamesCount(): Promise<number>;
  getAverageAttendanceRate(): Promise<number>;

  // Chat operations
  getEventChatMessages(eventId: number): Promise<ChatMessageWithUser[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
  deleteChatMessage(messageId: number, userId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(userData: SignUpData): Promise<User> {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const [user] = await db
      .insert(users)
      .values({
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
        passwordHash: hashedPassword,
      })
      .returning();
    return user;
  }

  async updateUserProfile(id: string, profile: UpdateUserProfile): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        ...profile,
        updatedAt: new Date(),
      })
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  // Location operations
  async getLocations(): Promise<Location[]> {
    return await db.select().from(locations).orderBy(locations.name);
  }

  async createLocation(location: InsertLocation): Promise<Location> {
    const [newLocation] = await db
      .insert(locations)
      .values(location)
      .returning();
    return newLocation;
  }

  async updateLocation(id: number, location: Partial<InsertLocation>): Promise<Location> {
    const [updatedLocation] = await db
      .update(locations)
      .set(location)
      .where(eq(locations.id, id))
      .returning();
    return updatedLocation;
  }

  async deleteLocation(id: number): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }

  async getRecommendedLocation(playerCount: number): Promise<Location | null> {
    const allLocations = await db.select().from(locations).orderBy(locations.name);
    
    if (allLocations.length === 0) {
      return null;
    }

    // Find locations that can accommodate the players
    const suitableLocations = allLocations.filter(location => {
      const totalCapacity = location.courtsAvailable * location.perCourtCapacity;
      return totalCapacity >= playerCount;
    });

    if (suitableLocations.length === 0) {
      // If no location can accommodate all players, return the one with highest capacity
      return allLocations.reduce((prev, current) => {
        const prevCapacity = prev.courtsAvailable * prev.perCourtCapacity;
        const currentCapacity = current.courtsAvailable * current.perCourtCapacity;
        return currentCapacity > prevCapacity ? current : prev;
      });
    }

    // Among suitable locations, prefer the one that uses courts most efficiently
    // (minimal courts needed while still accommodating everyone)
    return suitableLocations.reduce((best, current) => {
      const courtsNeededBest = Math.ceil(playerCount / best.perCourtCapacity);
      const courtsNeededCurrent = Math.ceil(playerCount / current.perCourtCapacity);
      
      // Prefer location that needs fewer courts, or has more total capacity if tie
      if (courtsNeededCurrent < courtsNeededBest) {
        return current;
      } else if (courtsNeededCurrent === courtsNeededBest) {
        const bestCapacity = best.courtsAvailable * best.perCourtCapacity;
        const currentCapacity = current.courtsAvailable * current.perCourtCapacity;
        return currentCapacity > bestCapacity ? current : best;
      }
      return best;
    });
  }

  async getRecommendedLocationForEvent(eventId: number): Promise<{ currentLocation: Location | null; recommendedLocation: Location | null; needsChange: boolean; reason: string }> {
    const event = await this.getEventById(eventId);
    if (!event) {
      return { currentLocation: null, recommendedLocation: null, needsChange: false, reason: "Event not found" };
    }

    const currentPlayerCount = event.signUps.length;
    const currentLocation = event.location;
    const recommendedLocation = await this.getRecommendedLocation(currentPlayerCount);

    if (!currentLocation || !recommendedLocation) {
      return { 
        currentLocation, 
        recommendedLocation, 
        needsChange: false, 
        reason: "No location data available" 
      };
    }

    // Check if current location can handle the players efficiently
    const currentCapacity = currentLocation.courtsAvailable * currentLocation.perCourtCapacity;
    const currentCourtsNeeded = Math.ceil(currentPlayerCount / currentLocation.perCourtCapacity);
    const recommendedCourtsNeeded = Math.ceil(currentPlayerCount / recommendedLocation.perCourtCapacity);

    let needsChange = false;
    let reason = "Current location is optimal";

    // Recommend change if:
    // 1. Current location is over capacity
    if (currentPlayerCount > currentCapacity) {
      needsChange = true;
      reason = `Current location (${currentLocation.name}) is over capacity (${currentPlayerCount} players > ${currentCapacity} max capacity)`;
    }
    // 2. Recommended location is significantly more efficient (uses fewer courts)
    else if (recommendedLocation.id !== currentLocation.id && recommendedCourtsNeeded < currentCourtsNeeded) {
      needsChange = true;
      reason = `${recommendedLocation.name} would be more efficient (${recommendedCourtsNeeded} courts vs ${currentCourtsNeeded} courts)`;
    }
    // 3. Current location is severely underutilized (using less than 50% of one court)
    else if (currentPlayerCount < currentLocation.perCourtCapacity * 0.5 && recommendedLocation.id !== currentLocation.id) {
      const recommendedCapacity = recommendedLocation.courtsAvailable * recommendedLocation.perCourtCapacity;
      if (recommendedCapacity < currentCapacity) {
        needsChange = true;
        reason = `${recommendedLocation.name} is better sized for ${currentPlayerCount} players`;
      }
    }

    return {
      currentLocation,
      recommendedLocation,
      needsChange,
      reason
    };
  }

  // Event operations
  async getUpcomingEvent(): Promise<EventWithLocation | undefined> {
    const now = new Date();
    const result = await db.query.events.findFirst({
      where: and(eq(events.status, 'active'), gte(events.dateTime, now)),
      with: {
        location: true,
        signUps: {
          where: isNull(signUps.removedAt),
          with: {
            user: true,
          },
        },
        gameResult: true,
      },
      orderBy: events.dateTime,
    });
    return result as EventWithLocation | undefined;
  }

  async getEvents(): Promise<EventWithLocation[]> {
    const result = await db.query.events.findMany({
      with: {
        location: true,
        signUps: {
          where: isNull(signUps.removedAt),
          with: {
            user: true,
          },
        },
        gameResult: true,
      },
      orderBy: desc(events.dateTime),
    });
    return result as EventWithLocation[];
  }

  async createEvent(event: InsertEvent): Promise<Event> {
    const [newEvent] = await db
      .insert(events)
      .values(event)
      .returning();
    return newEvent;
  }

  async updateEvent(id: number, event: Partial<InsertEvent>): Promise<Event> {
    const [updatedEvent] = await db
      .update(events)
      .set({ ...event, updatedAt: new Date() })
      .where(eq(events.id, id))
      .returning();
    return updatedEvent;
  }

  async deleteEvent(id: number): Promise<void> {
    await db.delete(events).where(eq(events.id, id));
  }

  async getEventById(id: number): Promise<EventWithLocation | undefined> {
    const result = await db.query.events.findFirst({
      where: eq(events.id, id),
      with: {
        location: true,
        signUps: {
          where: isNull(signUps.removedAt),
          with: {
            user: true,
          },
        },
        gameResult: true,
      },
    });
    return result as EventWithLocation | undefined;
  }

  // Sign-up operations
  async getEventSignUps(eventId: number): Promise<SignUpWithUser[]> {
    const result = await db.query.signUps.findMany({
      where: and(eq(signUps.eventId, eventId), isNull(signUps.removedAt)),
      with: {
        user: true,
      },
      orderBy: signUps.createdAt,
    });
    return result as SignUpWithUser[];
  }

  async createSignUp(signUp: InsertSignUp): Promise<SignUp> {
    const [newSignUp] = await db
      .insert(signUps)
      .values(signUp)
      .returning();
    return newSignUp;
  }

  async removeSignUp(eventId: number, userId: string): Promise<void> {
    await db
      .update(signUps)
      .set({ removedAt: new Date() })
      .where(
        and(
          eq(signUps.eventId, eventId),
          eq(signUps.userId, userId),
          isNull(signUps.removedAt)
        )
      );
  }

  async getUserSignUpForEvent(eventId: number, userId: string): Promise<SignUp | undefined> {
    const [signUp] = await db
      .select()
      .from(signUps)
      .where(
        and(
          eq(signUps.eventId, eventId),
          eq(signUps.userId, userId),
          isNull(signUps.removedAt)
        )
      );
    return signUp;
  }

  // Game result operations
  async createGameResult(result: InsertGameResult): Promise<GameResult> {
    const [newResult] = await db
      .insert(gameResults)
      .values(result)
      .returning();
    return newResult;
  }

  async updateGameResult(eventId: number, result: Partial<InsertGameResult>): Promise<GameResult> {
    const [updatedResult] = await db
      .update(gameResults)
      .set(result)
      .where(eq(gameResults.eventId, eventId))
      .returning();
    return updatedResult;
  }

  async getGameResult(eventId: number): Promise<GameResult | undefined> {
    const [result] = await db
      .select()
      .from(gameResults)
      .where(eq(gameResults.eventId, eventId));
    return result;
  }

  // Analytics
  async getTotalPlayersCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(users);
    return result[0].count;
  }

  async getCompletedGamesCount(): Promise<number> {
    const result = await db
      .select({ count: sql<number>`count(*)` })
      .from(events)
      .where(eq(events.status, 'completed'));
    return result[0].count;
  }

  async getAverageAttendanceRate(): Promise<number> {
    // This is a simplified calculation - in practice you'd want more sophisticated logic
    const totalSignUps = await db
      .select({ count: sql<number>`count(*)` })
      .from(signUps)
      .where(isNull(signUps.removedAt));
    
    const attendedSignUps = await db
      .select({ count: sql<number>`count(*)` })
      .from(signUps)
      .where(and(isNull(signUps.removedAt), eq(signUps.attended, true)));

    if (totalSignUps[0].count === 0) return 0;
    return Math.round((attendedSignUps[0].count / totalSignUps[0].count) * 100);
  }

  // Chat operations
  async getEventChatMessages(eventId: number): Promise<ChatMessageWithUser[]> {
    const messages = await db
      .select({
        id: chatMessages.id,
        eventId: chatMessages.eventId,
        userId: chatMessages.userId,
        message: chatMessages.message,
        createdAt: chatMessages.createdAt,
        user: {
          id: users.id,
          email: users.email,
          firstName: users.firstName,
          lastName: users.lastName,
          profileImageUrl: users.profileImageUrl,
          isAdmin: users.isAdmin,
          createdAt: users.createdAt,
          updatedAt: users.updatedAt,
          passwordHash: users.passwordHash,
        },
      })
      .from(chatMessages)
      .innerJoin(users, eq(chatMessages.userId, users.id))
      .where(eq(chatMessages.eventId, eventId))
      .orderBy(chatMessages.createdAt);

    return messages;
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [newMessage] = await db
      .insert(chatMessages)
      .values(message)
      .returning();
    return newMessage;
  }

  async deleteChatMessage(messageId: number, userId: string): Promise<void> {
    await db
      .delete(chatMessages)
      .where(and(eq(chatMessages.id, messageId), eq(chatMessages.userId, userId)));
  }
}

export const storage = new DatabaseStorage();
