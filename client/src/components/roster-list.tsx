import { Badge } from "@/components/ui/badge";
import { AlertCircle } from "lucide-react";
import { format } from "date-fns";
import type { EventWithLocation } from "@shared/schema";

interface RosterListProps {
  event: EventWithLocation;
}

export default function RosterList({ event }: RosterListProps) {
  const signUpCount = event.signUps.length;
  const isMinimumMet = signUpCount >= event.minPlayers;

  const getUserInitials = (user: any) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    }
    if (user.email) {
      return user.email.substring(0, 2).toUpperCase();
    }
    return "U";
  };

  const getUserDisplayName = (user: any) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    if (user.firstName) {
      return user.firstName;
    }
    return user.email || "User";
  };

  const getAvatarColor = (index: number) => {
    const colors = [
      "bg-primary-500",
      "bg-blue-500", 
      "bg-green-500",
      "bg-purple-500",
      "bg-yellow-500",
      "bg-red-500",
      "bg-indigo-500",
      "bg-pink-500"
    ];
    return colors[index % colors.length];
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white">
          Current Roster
        </h3>
        <div className="text-sm text-gray-600 dark:text-gray-400">
          <span className="font-semibold">{signUpCount}</span> signed up
        </div>
      </div>

      {signUpCount > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {event.signUps.map((signUp, index) => (
            <div key={signUp.id} className="flex items-center space-x-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className={`w-10 h-10 ${getAvatarColor(index)} rounded-full flex items-center justify-center text-white font-semibold`}>
                {getUserInitials(signUp.user)}
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900 dark:text-white">
                  {getUserDisplayName(signUp.user)}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Signed up {signUp.createdAt ? format(new Date(signUp.createdAt), "MMM d") : "Unknown"}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">No players signed up yet</p>
        </div>
      )}

      {!isMinimumMet && (
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <div className="flex items-center">
            <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-500 mr-2" />
            <p className="text-sm text-yellow-800 dark:text-yellow-300">
              Need <span className="font-semibold">{event.minPlayers - signUpCount} more players</span> to reach minimum. Share the link to get more players!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
