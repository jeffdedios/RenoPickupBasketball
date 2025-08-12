import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Users, Clock, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { EventChat } from "@/components/event-chat";
import type { EventWithLocation, User } from "@shared/schema";

interface GameCardProps {
  event: EventWithLocation;
  user: User;
}

export default function GameCard({ event, user }: GameCardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const userSignedUp = event.signUps.some(signUp => signUp.userId === user.id);
  const signUpCount = event.signUps.length;
  const isLocked = new Date() > new Date(event.lockTime);

  const getGameStatus = () => {
    if (signUpCount < event.minPlayers) {
      return { status: "below-minimum", color: "bg-yellow-500", text: "Below Minimum" };
    } else if (signUpCount >= event.minPlayers) {
      return { status: "game-on", color: "bg-green-500", text: "Game On" };
    }
    return { status: "below-minimum", color: "bg-yellow-500", text: "Below Minimum" };
  };

  const gameStatus = getGameStatus();

  const signUpMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/events/${event.id}/signup`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({
        title: "Signed Up!",
        description: "You're signed up! Confirmation sent to your email.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to sign up. Please try again.",
        variant: "destructive",
      });
    },
  });

  const removeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/events/${event.id}/signup`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({
        title: "Removed",
        description: "You've been removed from this game.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: "Failed to remove sign-up. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSignUp = () => {
    if (isLocked && !user.isAdmin) {
      toast({
        title: "Roster Locked",
        description: "The roster is locked for this event.",
        variant: "destructive",
      });
      return;
    }
    signUpMutation.mutate();
  };

  const handleRemove = () => {
    if (isLocked && !user.isAdmin) {
      toast({
        title: "Roster Locked",
        description: "The roster is locked for this event.",
        variant: "destructive",
      });
      return;
    }
    removeMutation.mutate();
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden">
      <div className="bg-gradient-to-r from-primary-500 to-blue-600 p-6 text-white">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">This Saturday's Game</h2>
            <p className="text-white/90 text-lg font-medium">
              {format(new Date(event.dateTime), "MMMM d, yyyy • h:mm a")}
            </p>
          </div>
          <div className="text-right">
            <Badge className={`${gameStatus.color} text-white border-0 animate-pulse`}>
              {gameStatus.text}
            </Badge>
            <p className="text-white/80 text-sm mt-1">
              {signUpCount}/{event.minPlayers} players needed
            </p>
          </div>
        </div>
      </div>
      
      <div className="p-6">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                <MapPin className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">
                  {event.location?.name || "Location TBD"}
                </h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {event.location?.address || "Address TBD"}
                </p>
                {event.location?.mapsUrl && (
                  <a 
                    href={event.location.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-500 hover:text-primary-600 text-sm font-medium flex items-center"
                  >
                    <ExternalLink className="w-3 h-3 mr-1" />
                    View on Map
                  </a>
                )}
              </div>
            </div>
            
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-primary-500" />
              </div>
              <div>
                <h4 className="font-semibold text-gray-900 dark:text-white">Courts Planned</h4>
                <p className="text-gray-600 dark:text-gray-400">
                  {event.plannedCourts} of {event.location?.courtsAvailable || 1} courts • {event.location?.perCourtCapacity || 10} players per court
                </p>
              </div>
            </div>

            {isLocked && (
              <div className="flex items-start space-x-3">
                <div className="w-10 h-10 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center">
                  <Clock className="w-5 h-5 text-red-500" />
                </div>
                <div>
                  <h4 className="font-semibold text-red-900 dark:text-red-300">Roster Locked</h4>
                  <p className="text-red-600 dark:text-red-400 text-sm">
                    No more changes allowed
                  </p>
                </div>
              </div>
            )}
          </div>
          
          <div className="flex flex-col justify-center">
            {!userSignedUp ? (
              <Button
                onClick={handleSignUp}
                disabled={signUpMutation.isPending}
                className="w-full bg-primary-500 hover:bg-primary-600 text-white font-semibold py-4 px-6 rounded-xl transition-all duration-200 transform hover:scale-105 shadow-lg"
              >
                {signUpMutation.isPending ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Signing Up...
                  </div>
                ) : (
                  <>I'm In!</>
                )}
              </Button>
            ) : (
              <Button
                onClick={handleRemove}
                disabled={removeMutation.isPending}
                variant="destructive"
                className="w-full font-semibold py-4 px-6 rounded-xl transition-all duration-200"
              >
                {removeMutation.isPending ? (
                  <div className="flex items-center">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Removing...
                  </div>
                ) : (
                  <>Can't Make It</>
                )}
              </Button>
            )}
            
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-2">
              Roster locks {format(new Date(event.lockTime), "h:mm a")} on game day
            </p>
          </div>
        </div>

        {/* Chat Section - Only show if user is signed up */}
        {userSignedUp && (
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <EventChat eventId={event.id} currentUserId={user.id} />
          </div>
        )}
      </div>
    </div>
  );
}
