import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Calendar, Users, Trophy } from "lucide-react";
import { format } from "date-fns";
import type { EventWithLocation } from "@shared/schema";

export default function GameHistory() {
  const { data: events, isLoading } = useQuery<EventWithLocation[]>({
    queryKey: ["/api/events"],
  });

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-primary-500" />
          Recent Games
        </h3>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex-1">
                  <div className="h-4 bg-gray-200 dark:bg-gray-600 rounded w-1/3 mb-2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-1/2"></div>
                </div>
                <div className="text-right">
                  <div className="h-6 bg-gray-200 dark:bg-gray-600 rounded w-20 mb-1"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-600 rounded w-16"></div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const pastEvents = events?.filter((event: EventWithLocation) => 
    new Date(event.dateTime) < new Date()
  ).slice(0, 5) || [];

  const getEventStatusBadge = (event: EventWithLocation) => {
    if (event.status === 'completed') {
      return { color: "bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200", text: "Completed" };
    } else if (event.status === 'cancelled') {
      return { color: "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200", text: "Cancelled" };
    } else if (event.signUps.length < event.minPlayers) {
      return { color: "bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200", text: "Below Minimum" };
    }
    return { color: "bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200", text: "Unknown" };
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
      <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 flex items-center">
        <Calendar className="w-5 h-5 mr-2 text-primary-500" />
        Recent Games
      </h3>
      
      {pastEvents.length > 0 ? (
        <div className="space-y-4">
          {pastEvents.map((event: EventWithLocation) => {
            const statusBadge = getEventStatusBadge(event);
            
            return (
              <div key={event.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex-1">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {format(new Date(event.dateTime), "MMMM d, yyyy")}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                    {event.location?.name || "Unknown Location"} • 
                    <Users className="w-3 h-3 mx-1" />
                    {event.signUps.length} players
                  </p>
                </div>
                <div className="text-right">
                  <Badge className={`${statusBadge.color} border-0 mb-1`}>
                    {statusBadge.text}
                  </Badge>
                  {event.gameResult && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                      <Trophy className="w-3 h-3 mr-1" />
                      {event.gameResult.teamAScore} - {event.gameResult.teamBScore}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">No games played yet</p>
        </div>
      )}
    </div>
  );
}
