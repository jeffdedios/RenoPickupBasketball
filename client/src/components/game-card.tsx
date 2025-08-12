import { useState, useEffect, useRef } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Users, Clock, ExternalLink, Share2, Copy, MessageSquare } from "lucide-react";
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
  const [showShareOptions, setShowShareOptions] = useState(false);
  const shareDropdownRef = useRef<HTMLDivElement>(null);
  
  const userSignedUp = event.signUps.some(signUp => signUp.userId === user.id);
  const signUpCount = event.signUps.length;
  const isLocked = new Date() > new Date(event.lockTime);

  // Close share dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (shareDropdownRef.current && !shareDropdownRef.current.contains(event.target as Node)) {
        setShowShareOptions(false);
      }
    };

    if (showShareOptions) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showShareOptions]);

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

  const handleShare = () => {
    setShowShareOptions(!showShareOptions);
  };

  const handleCopyLink = async () => {
    const gameUrl = window.location.origin;
    const shareText = `Join our basketball game on ${format(new Date(event.dateTime), "EEEE, MMMM d 'at' h:mm a")} at ${event.location?.name || "TBD"}! Sign up at: ${gameUrl}`;
    
    try {
      await navigator.clipboard.writeText(shareText);
      toast({
        title: "Link Copied!",
        description: "Share this with your friends to invite them to the game.",
      });
      setShowShareOptions(false);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Please copy the link manually from your browser.",
        variant: "destructive",
      });
    }
  };

  const handleShareWhatsApp = () => {
    const gameUrl = window.location.origin;
    const shareText = `Join our basketball game on ${format(new Date(event.dateTime), "EEEE, MMMM d 'at' h:mm a")} at ${event.location?.name || "TBD"}! Sign up at: ${gameUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(whatsappUrl, '_blank');
    setShowShareOptions(false);
  };

  const handleShareSMS = () => {
    const gameUrl = window.location.origin;
    const shareText = `Join our basketball game on ${format(new Date(event.dateTime), "EEEE, MMMM d 'at' h:mm a")} at ${event.location?.name || "TBD"}! Sign up at: ${gameUrl}`;
    const smsUrl = `sms:?body=${encodeURIComponent(shareText)}`;
    window.open(smsUrl);
    setShowShareOptions(false);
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
              <div className="space-y-3">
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
                
                {/* Share Button - Only show if user is signed up */}
                <div ref={shareDropdownRef} className="relative">
                  <Button
                    onClick={handleShare}
                    variant="outline"
                    className="w-full font-semibold py-3 px-6 rounded-xl transition-all duration-200 border-primary-500 text-primary-500 hover:bg-primary-50 dark:hover:bg-primary-950"
                  >
                    <Share2 className="w-4 h-4 mr-2" />
                    Invite Friends
                  </Button>
                  
                  {/* Share Options Dropdown */}
                  {showShareOptions && (
                    <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg overflow-hidden z-10">
                      <Button
                        onClick={handleCopyLink}
                        variant="ghost"
                        className="w-full justify-start px-4 py-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <Copy className="w-4 h-4 mr-3" />
                        Copy Invite Link
                      </Button>
                      <Button
                        onClick={handleShareWhatsApp}
                        variant="ghost"
                        className="w-full justify-start px-4 py-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <MessageSquare className="w-4 h-4 mr-3" />
                        Share via WhatsApp
                      </Button>
                      <Button
                        onClick={handleShareSMS}
                        variant="ghost"
                        className="w-full justify-start px-4 py-3 text-sm hover:bg-gray-50 dark:hover:bg-gray-700"
                      >
                        <MessageSquare className="w-4 h-4 mr-3" />
                        Share via SMS
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-3">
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
