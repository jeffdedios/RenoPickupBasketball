import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  Settings, 
  Plus, 
  Users, 
  Calendar, 
  BarChart3, 
  MapPin, 
  Trophy, 
  UserPlus,
  UserMinus,
  Edit,
  Trash2
} from "lucide-react";
import { format } from "date-fns";
import type { EventWithLocation, Location, InsertEvent, InsertLocation, InsertGameResult } from "@shared/schema";

export default function AdminDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isCreateEventDialogOpen, setIsCreateEventDialogOpen] = useState(false);
  const [isCreateLocationDialogOpen, setIsCreateLocationDialogOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<EventWithLocation | null>(null);

  // Queries
  const { data: upcomingEvent } = useQuery<EventWithLocation>({
    queryKey: ["/api/events/upcoming"],
  });

  const { data: events } = useQuery<EventWithLocation[]>({
    queryKey: ["/api/events"],
  });

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const { data: analytics } = useQuery<{
    totalPlayers: number;
    completedGames: number;
    attendanceRate: number;
  }>({
    queryKey: ["/api/analytics"],
  });

  // Handle unauthorized errors
  const handleError = (error: Error) => {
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
      description: error.message || "An error occurred",
      variant: "destructive",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center">
                <Settings className="w-6 h-6 mr-2 text-primary-500" />
                Admin Dashboard
              </h2>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Manage games, players, and locations
              </p>
            </div>
            <CreateEventDialog 
              locations={locations || []}
              open={isCreateEventDialogOpen}
              onOpenChange={setIsCreateEventDialogOpen}
              onError={handleError}
            />
          </div>
        </CardContent>
      </Card>

      {/* Analytics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analytics?.totalPlayers || 0}
                </p>
                <p className="text-gray-600 dark:text-gray-400">Total Players</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <Calendar className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analytics?.completedGames || 0}
                </p>
                <p className="text-gray-600 dark:text-gray-400">Games Played</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-yellow-100 dark:bg-yellow-900 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div className="ml-4">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {analytics?.attendanceRate || 0}%
                </p>
                <p className="text-gray-600 dark:text-gray-400">Avg. Attendance</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="current-game" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="current-game">Current Game</TabsTrigger>
          <TabsTrigger value="all-games">All Games</TabsTrigger>
          <TabsTrigger value="locations">Locations</TabsTrigger>
          <TabsTrigger value="results">Game Results</TabsTrigger>
        </TabsList>

        <TabsContent value="current-game">
          <CurrentGameManagement 
            event={upcomingEvent}
            locations={locations || []}
            onError={handleError}
          />
        </TabsContent>

        <TabsContent value="all-games">
          <AllGamesManagement 
            events={events || []}
            onError={handleError}
          />
        </TabsContent>

        <TabsContent value="locations">
          <LocationsManagement 
            locations={locations || []}
            open={isCreateLocationDialogOpen}
            onOpenChange={setIsCreateLocationDialogOpen}
            onError={handleError}
          />
        </TabsContent>

        <TabsContent value="results">
          <GameResultsManagement 
            events={events || []}
            onError={handleError}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Current Game Management Component
function CurrentGameManagement({ 
  event, 
  locations, 
  onError 
}: { 
  event?: EventWithLocation; 
  locations: Location[];
  onError: (error: Error) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    dateTime: event ? format(new Date(event.dateTime), "yyyy-MM-dd'T'HH:mm") : "",
    locationId: event?.locationId?.toString() || "",
    minPlayers: event?.minPlayers?.toString() || "6",
    plannedCourts: event?.plannedCourts?.toString() || "1",
    lockTime: event ? format(new Date(event.lockTime), "yyyy-MM-dd'T'HH:mm") : "",
    notes: event?.notes || "",
  });

  const updateEventMutation = useMutation({
    mutationFn: async (data: Partial<InsertEvent>) => {
      if (!event) throw new Error("No event to update");
      await apiRequest("PUT", `/api/events/${event.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({
        title: "Success",
        description: "Game updated successfully",
      });
    },
    onError,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateEventMutation.mutate({
      dateTime: new Date(formData.dateTime),
      locationId: parseInt(formData.locationId),
      minPlayers: parseInt(formData.minPlayers),
      plannedCourts: parseInt(formData.plannedCourts),
      lockTime: new Date(formData.lockTime),
      notes: formData.notes || null,
    });
  };

  if (!event) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <p className="text-gray-500 dark:text-gray-400">No upcoming game scheduled</p>
        </CardContent>
      </Card>
    );
  }

  const recommendedCourts = Math.ceil(event.signUps.length / (event.location?.perCourtCapacity || 10));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Edit className="w-5 h-5 mr-2 text-primary-500" />
          Manage Current Game
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid md:grid-cols-2 gap-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="dateTime">Date & Time</Label>
                <Input
                  id="dateTime"
                  type="datetime-local"
                  value={formData.dateTime}
                  onChange={(e) => setFormData(prev => ({ ...prev, dateTime: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="lockTime">Lock Time</Label>
                <Input
                  id="lockTime"
                  type="datetime-local"
                  value={formData.lockTime}
                  onChange={(e) => setFormData(prev => ({ ...prev, lockTime: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="location">Location</Label>
              <Select value={formData.locationId} onValueChange={(value) => setFormData(prev => ({ ...prev, locationId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select location" />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="minPlayers">Min Players</Label>
                <Input
                  id="minPlayers"
                  type="number"
                  value={formData.minPlayers}
                  onChange={(e) => setFormData(prev => ({ ...prev, minPlayers: e.target.value }))}
                  required
                />
              </div>
              <div>
                <Label htmlFor="plannedCourts">Planned Courts</Label>
                <Input
                  id="plannedCourts"
                  type="number"
                  value={formData.plannedCourts}
                  onChange={(e) => setFormData(prev => ({ ...prev, plannedCourts: e.target.value }))}
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Optional game notes..."
              />
            </div>

            <Button 
              type="submit" 
              disabled={updateEventMutation.isPending}
              className="w-full"
            >
              {updateEventMutation.isPending ? "Updating..." : "Update Game"}
            </Button>
          </form>

          <div className="space-y-4">
            <div className="space-y-4">
              <Card className="p-4 bg-gray-50 dark:bg-gray-700">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-3">Court Recommendations</h4>
                <div className="space-y-2 text-sm">
                  <p className="text-gray-600 dark:text-gray-400 flex items-center">
                    <Users className="w-4 h-4 mr-1 text-blue-500" />
                    Current roster: {event.signUps.length} players
                  </p>
                  <p className="text-gray-600 dark:text-gray-400 flex items-center">
                    <BarChart3 className="w-4 h-4 mr-1 text-green-500" />
                    Recommended: {recommendedCourts} courts ({event.location?.perCourtCapacity || 10} players per court)
                  </p>
                  {event.signUps.length < event.minPlayers && (
                    <p className="text-yellow-600 dark:text-yellow-400 flex items-center">
                      <Calendar className="w-4 h-4 mr-1" />
                      Below minimum threshold
                    </p>
                  )}
                </div>
              </Card>

              <DynamicLocationRecommendation event={event} onError={onError} />
            </div>

            <PlayerRosterManagement event={event} onError={onError} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Player Roster Management Component
function PlayerRosterManagement({ 
  event, 
  onError 
}: { 
  event: EventWithLocation;
  onError: (error: Error) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const removePlayerMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/events/${event.id}/signups/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({
        title: "Success",
        description: "Player removed from roster",
      });
    },
    onError,
  });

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

  return (
    <Card className="p-4">
      <h4 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center">
        <Users className="w-4 h-4 mr-1 text-primary-500" />
        Roster Management ({event.signUps.length})
      </h4>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {event.signUps.map((signUp) => (
          <div key={signUp.id} className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border">
            <div className="flex items-center space-x-2">
              <div className="w-6 h-6 bg-primary-500 rounded-full flex items-center justify-center text-white text-xs font-semibold">
                {getUserInitials(signUp.user)}
              </div>
              <span className="text-sm text-gray-900 dark:text-white">
                {getUserDisplayName(signUp.user)}
              </span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => removePlayerMutation.mutate(signUp.userId || "")}
              disabled={removePlayerMutation.isPending}
              className="text-red-600 hover:text-red-700 p-1"
            >
              <UserMinus className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}

// All Games Management Component
function AllGamesManagement({ 
  events, 
  onError 
}: { 
  events: EventWithLocation[];
  onError: (error: Error) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Calendar className="w-5 h-5 mr-2 text-primary-500" />
          All Games
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {events.map((event) => (
            <div key={event.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
              <div className="flex-1">
                <p className="font-semibold text-gray-900 dark:text-white">
                  {format(new Date(event.dateTime), "MMMM d, yyyy • h:mm a")}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {event.location?.name || "No location"} • {event.signUps.length} players
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant={event.status === 'completed' ? 'default' : event.status === 'cancelled' ? 'destructive' : 'secondary'}>
                  {event.status}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Locations Management Component
function LocationsManagement({ 
  locations, 
  open, 
  onOpenChange, 
  onError 
}: { 
  locations: Location[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onError: (error: Error) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);

  const deleteLocationMutation = useMutation({
    mutationFn: async (locationId: number) => {
      await apiRequest("DELETE", `/api/locations/${locationId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({
        title: "Success",
        description: "Location deleted successfully",
      });
    },
    onError,
  });

  const handleDelete = (location: Location) => {
    if (confirm(`Are you sure you want to delete "${location.name}"? This cannot be undone.`)) {
      deleteLocationMutation.mutate(location.id);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center">
            <MapPin className="w-5 h-5 mr-2 text-primary-500" />
            Locations Management
          </div>
          <CreateLocationDialog 
            open={open}
            onOpenChange={onOpenChange}
            onError={onError}
          />
        </CardTitle>
      </CardHeader>
      <CardContent>
        {locations.length === 0 ? (
          <div className="text-center py-8">
            <MapPin className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <p className="text-gray-500 dark:text-gray-400 mb-4">No locations configured yet</p>
            <p className="text-sm text-gray-400">Add your first basketball court location to get started</p>
          </div>
        ) : (
          <div className="space-y-4">
            {locations.map((location) => {
              const maxCapacity = location.courtsAvailable * location.perCourtCapacity;
              return (
                <div key={location.id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {location.name}
                      </p>
                      <Badge variant="secondary" className="text-xs">
                        Max {maxCapacity} players
                      </Badge>
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                      📍 {location.address}
                    </p>
                    <div className="flex items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
                      <span>🏀 {location.courtsAvailable} courts</span>
                      <span>👥 {location.perCourtCapacity} per court</span>
                    </div>
                    {location.notes && (
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 italic">
                        {location.notes}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setEditingLocation(location)}
                      className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDelete(location)}
                      disabled={deleteLocationMutation.isPending}
                      className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
      
      {editingLocation && (
        <EditLocationDialog
          location={editingLocation}
          open={!!editingLocation}
          onOpenChange={() => setEditingLocation(null)}
          onError={onError}
        />
      )}
    </Card>
  );
}

// Game Results Management Component
function GameResultsManagement({ 
  events, 
  onError 
}: { 
  events: EventWithLocation[];
  onError: (error: Error) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedEvent, setSelectedEvent] = useState<EventWithLocation | null>(null);
  const [scoreData, setScoreData] = useState({
    teamAScore: "",
    teamBScore: "",
    notes: "",
  });

  const saveResultMutation = useMutation({
    mutationFn: async (data: InsertGameResult) => {
      if (!selectedEvent) throw new Error("No event selected");
      await apiRequest("POST", `/api/events/${selectedEvent.id}/results`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setSelectedEvent(null);
      setScoreData({ teamAScore: "", teamBScore: "", notes: "" });
      toast({
        title: "Success",
        description: "Game results saved successfully",
      });
    },
    onError,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveResultMutation.mutate({
      teamAScore: parseInt(scoreData.teamAScore),
      teamBScore: parseInt(scoreData.teamBScore),
      notes: scoreData.notes || null,
    });
  };

  const completedEvents = events.filter(event => 
    event.status === 'completed' || 
    (event.status === 'active' && new Date(event.dateTime) < new Date())
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Trophy className="w-5 h-5 mr-2 text-primary-500" />
          Game Results
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Score Entry Form */}
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Enter New Results</h4>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="event">Select Game</Label>
                <Select 
                  value={selectedEvent?.id.toString() || ""} 
                  onValueChange={(value) => {
                    const event = completedEvents.find(e => e.id.toString() === value);
                    setSelectedEvent(event || null);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select a game" />
                  </SelectTrigger>
                  <SelectContent>
                    {completedEvents.map((event) => (
                      <SelectItem key={event.id} value={event.id.toString()}>
                        {format(new Date(event.dateTime), "MMM d, yyyy")} - {event.location?.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedEvent && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="teamAScore">Team A Score</Label>
                      <Input
                        id="teamAScore"
                        type="number"
                        value={scoreData.teamAScore}
                        onChange={(e) => setScoreData(prev => ({ ...prev, teamAScore: e.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="teamBScore">Team B Score</Label>
                      <Input
                        id="teamBScore"
                        type="number"
                        value={scoreData.teamBScore}
                        onChange={(e) => setScoreData(prev => ({ ...prev, teamBScore: e.target.value }))}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes">Game Notes</Label>
                    <Textarea
                      id="notes"
                      value={scoreData.notes}
                      onChange={(e) => setScoreData(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="MVP, highlights, etc..."
                    />
                  </div>

                  <Button 
                    type="submit" 
                    disabled={saveResultMutation.isPending}
                    className="w-full"
                  >
                    {saveResultMutation.isPending ? "Saving..." : "Save Results"}
                  </Button>
                </>
              )}
            </form>
          </div>

          <div>
            <h4 className="font-semibold text-gray-900 dark:text-white mb-4">Recent Results</h4>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {events.filter(event => event.gameResult).map((event) => (
                <div key={event.id} className="p-3 bg-gray-50 dark:bg-gray-700 rounded">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900 dark:text-white">
                      {format(new Date(event.dateTime), "MMM d")}
                    </span>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      {event.gameResult?.teamAScore} - {event.gameResult?.teamBScore}
                    </span>
                  </div>
                  {event.gameResult?.notes && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                      {event.gameResult.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Create Event Dialog Component
function CreateEventDialog({ 
  locations, 
  open, 
  onOpenChange, 
  onError 
}: { 
  locations: Location[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onError: (error: Error) => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    dateTime: "",
    locationId: "",
    minPlayers: "6",
    plannedCourts: "1",
    lockTime: "",
    notes: "",
    expectedPlayers: "12",
  });

  const [recommendedLocation, setRecommendedLocation] = useState<Location | null>(null);

  // Get location recommendation when expected players changes
  const { data: locationRecommendation } = useQuery<Location>({
    queryKey: ["/api/locations/recommend", formData.expectedPlayers],
    queryFn: () => fetch(`/api/locations/recommend?players=${formData.expectedPlayers}`).then(res => res.json()),
    enabled: parseInt(formData.expectedPlayers) > 0,
  });

  // Update recommended location when recommendation changes
  useEffect(() => {
    if (locationRecommendation && !formData.locationId) {
      setRecommendedLocation(locationRecommendation);
      setFormData(prev => ({ 
        ...prev, 
        locationId: locationRecommendation.id.toString(),
        plannedCourts: Math.ceil(parseInt(formData.expectedPlayers) / locationRecommendation.perCourtCapacity).toString()
      }));
    }
  }, [locationRecommendation, formData.locationId, formData.expectedPlayers]);

  const createEventMutation = useMutation({
    mutationFn: async (data: InsertEvent) => {
      await apiRequest("POST", "/api/events", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      onOpenChange(false);
      setFormData({
        dateTime: "",
        locationId: "",
        minPlayers: "6",
        plannedCourts: "1",
        lockTime: "",
        notes: "",
        expectedPlayers: "12",
      });
      toast({
        title: "Success",
        description: "Game created successfully",
      });
    },
    onError,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createEventMutation.mutate({
      dateTime: new Date(formData.dateTime),
      locationId: parseInt(formData.locationId),
      minPlayers: parseInt(formData.minPlayers),
      plannedCourts: parseInt(formData.plannedCourts),
      lockTime: new Date(formData.lockTime),
      notes: formData.notes || null,
      status: 'active',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-primary-500 hover:bg-primary-600">
          <Plus className="w-4 h-4 mr-2" />
          Create New Game
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Game</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="create-dateTime">Date & Time</Label>
              <Input
                id="create-dateTime"
                type="datetime-local"
                value={formData.dateTime}
                onChange={(e) => setFormData(prev => ({ ...prev, dateTime: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="create-lockTime">Lock Time</Label>
              <Input
                id="create-lockTime"
                type="datetime-local"
                value={formData.lockTime}
                onChange={(e) => setFormData(prev => ({ ...prev, lockTime: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="create-expectedPlayers">Expected Players</Label>
            <Input
              id="create-expectedPlayers"
              type="number"
              value={formData.expectedPlayers}
              onChange={(e) => setFormData(prev => ({ ...prev, expectedPlayers: e.target.value, locationId: "" }))}
              placeholder="How many players do you expect?"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              Used to recommend the best location and court count
            </p>
          </div>

          <div>
            <Label htmlFor="create-location">Location</Label>
            {locationRecommendation && (
              <div className="mb-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded-md text-sm">
                <div className="flex items-center text-blue-600 dark:text-blue-400">
                  <MapPin className="w-3 h-3 mr-1" />
                  <span className="font-medium">Recommended: {locationRecommendation.name}</span>
                </div>
                <p className="text-blue-600/80 dark:text-blue-400/80 text-xs mt-1">
                  {locationRecommendation.courtsAvailable} courts available • 
                  {Math.ceil(parseInt(formData.expectedPlayers) / locationRecommendation.perCourtCapacity)} courts needed
                </p>
              </div>
            )}
            <Select value={formData.locationId} onValueChange={(value) => setFormData(prev => ({ ...prev, locationId: value }))}>
              <SelectTrigger>
                <SelectValue placeholder="Select location" />
              </SelectTrigger>
              <SelectContent>
                {locations.map((location) => {
                  const isRecommended = locationRecommendation?.id === location.id;
                  const totalCapacity = location.courtsAvailable * location.perCourtCapacity;
                  return (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      <div className="flex items-center justify-between w-full">
                        <span className={isRecommended ? "font-medium text-blue-600" : ""}>
                          {location.name}
                          {isRecommended && " ⭐"}
                        </span>
                        <span className="text-xs text-gray-500 ml-2">
                          {location.courtsAvailable} courts • max {totalCapacity}
                        </span>
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="create-minPlayers">Min Players</Label>
              <Input
                id="create-minPlayers"
                type="number"
                value={formData.minPlayers}
                onChange={(e) => setFormData(prev => ({ ...prev, minPlayers: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="create-plannedCourts">Planned Courts</Label>
              <Input
                id="create-plannedCourts"
                type="number"
                value={formData.plannedCourts}
                onChange={(e) => setFormData(prev => ({ ...prev, plannedCourts: e.target.value }))}
                required
              />
              {locationRecommendation && (
                <p className="text-xs text-gray-500 mt-1">
                  Recommended: {Math.ceil(parseInt(formData.expectedPlayers) / locationRecommendation.perCourtCapacity)} courts
                </p>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="create-notes">Notes</Label>
            <Textarea
              id="create-notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Optional game notes..."
            />
          </div>

          <Button 
            type="submit" 
            disabled={createEventMutation.isPending}
            className="w-full"
          >
            {createEventMutation.isPending ? "Creating..." : "Create Game"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Create Location Dialog Component
function CreateLocationDialog({ 
  open, 
  onOpenChange, 
  onError 
}: { 
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onError: (error: Error) => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    address: "",
    mapsUrl: "",
    courtsAvailable: "3",
    perCourtCapacity: "10",
    notes: "",
  });

  const createLocationMutation = useMutation({
    mutationFn: async (data: InsertLocation) => {
      await apiRequest("POST", "/api/locations", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      onOpenChange(false);
      setFormData({
        name: "",
        address: "",
        mapsUrl: "",
        courtsAvailable: "3",
        perCourtCapacity: "10",
        notes: "",
      });
      toast({
        title: "Success",
        description: "Location created successfully",
      });
    },
    onError,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createLocationMutation.mutate({
      name: formData.name,
      address: formData.address,
      mapsUrl: formData.mapsUrl || null,
      courtsAvailable: parseInt(formData.courtsAvailable),
      perCourtCapacity: parseInt(formData.perCourtCapacity),
      notes: formData.notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Plus className="w-4 h-4 mr-2" />
          Add Location
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Add New Location</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="create-name">Name</Label>
            <Input
              id="create-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="create-address">Address</Label>
            <Textarea
              id="create-address"
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="create-mapsUrl">Maps URL (optional)</Label>
            <Input
              id="create-mapsUrl"
              type="url"
              value={formData.mapsUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, mapsUrl: e.target.value }))}
              placeholder="https://maps.google.com/..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="create-courtsAvailable">Courts Available</Label>
              <Input
                id="create-courtsAvailable"
                type="number"
                value={formData.courtsAvailable}
                onChange={(e) => setFormData(prev => ({ ...prev, courtsAvailable: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="create-perCourtCapacity">Players per Court</Label>
              <Input
                id="create-perCourtCapacity"
                type="number"
                value={formData.perCourtCapacity}
                onChange={(e) => setFormData(prev => ({ ...prev, perCourtCapacity: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="create-notes">Notes</Label>
            <Textarea
              id="create-notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Parking info, amenities, etc..."
            />
          </div>

          <Button 
            type="submit" 
            disabled={createLocationMutation.isPending}
            className="w-full"
          >
            {createLocationMutation.isPending ? "Creating..." : "Create Location"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Edit Location Dialog Component
function EditLocationDialog({ 
  location,
  open, 
  onOpenChange, 
  onError 
}: { 
  location: Location;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onError: (error: Error) => void;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    name: location.name,
    address: location.address,
    mapsUrl: location.mapsUrl || "",
    courtsAvailable: location.courtsAvailable.toString(),
    perCourtCapacity: location.perCourtCapacity.toString(),
    notes: location.notes || "",
  });

  const updateLocationMutation = useMutation({
    mutationFn: async (data: Partial<InsertLocation>) => {
      await apiRequest("PUT", `/api/locations/${location.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      onOpenChange(false);
      toast({
        title: "Success",
        description: "Location updated successfully",
      });
    },
    onError,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateLocationMutation.mutate({
      name: formData.name,
      address: formData.address,
      mapsUrl: formData.mapsUrl || null,
      courtsAvailable: parseInt(formData.courtsAvailable),
      perCourtCapacity: parseInt(formData.perCourtCapacity),
      notes: formData.notes || null,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Location</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="edit-name">Name</Label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="edit-address">Address</Label>
            <Textarea
              id="edit-address"
              value={formData.address}
              onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
              required
            />
          </div>

          <div>
            <Label htmlFor="edit-mapsUrl">Google Maps URL (optional)</Label>
            <Input
              id="edit-mapsUrl"
              type="url"
              value={formData.mapsUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, mapsUrl: e.target.value }))}
              placeholder="https://maps.google.com/..."
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="edit-courtsAvailable">Courts Available</Label>
              <Input
                id="edit-courtsAvailable"
                type="number"
                min="1"
                value={formData.courtsAvailable}
                onChange={(e) => setFormData(prev => ({ ...prev, courtsAvailable: e.target.value }))}
                required
              />
            </div>
            <div>
              <Label htmlFor="edit-perCourtCapacity">Players per Court</Label>
              <Input
                id="edit-perCourtCapacity"
                type="number"
                min="1"
                value={formData.perCourtCapacity}
                onChange={(e) => setFormData(prev => ({ ...prev, perCourtCapacity: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <Label htmlFor="edit-notes">Notes (optional)</Label>
            <Textarea
              id="edit-notes"
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              placeholder="Parking, access instructions, etc."
            />
          </div>

          <Button 
            type="submit" 
            disabled={updateLocationMutation.isPending}
            className="w-full"
          >
            {updateLocationMutation.isPending ? "Updating..." : "Update Location"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// Dynamic Location Recommendation Component
function DynamicLocationRecommendation({ 
  event, 
  onError 
}: { 
  event: EventWithLocation;
  onError: (error: Error) => void;
}) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: locationRecommendation } = useQuery<{
    currentLocation: Location | null;
    recommendedLocation: Location | null;
    needsChange: boolean;
    reason: string;
  }>({
    queryKey: ["/api/events", event.id, "location-recommendation"],
    queryFn: () => fetch(`/api/events/${event.id}/location-recommendation`).then(res => res.json()),
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const updateEventLocationMutation = useMutation({
    mutationFn: async (locationId: number) => {
      await apiRequest("PUT", `/api/events/${event.id}`, { locationId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      queryClient.invalidateQueries({ queryKey: ["/api/events/upcoming"] });
      toast({
        title: "Success",
        description: "Event location updated successfully",
      });
    },
    onError,
  });

  if (!locationRecommendation || !locationRecommendation.needsChange) {
    return null;
  }

  const handleLocationChange = () => {
    if (locationRecommendation.recommendedLocation) {
      const newCourts = Math.ceil(event.signUps.length / locationRecommendation.recommendedLocation.perCourtCapacity);
      updateEventLocationMutation.mutate(locationRecommendation.recommendedLocation.id);
      
      // Also update planned courts
      queryClient.setQueryData(["/api/events/upcoming"], (old: any) => {
        if (old && old.id === event.id) {
          return { ...old, plannedCourts: newCourts };
        }
        return old;
      });
    }
  };

  return (
    <Card className="p-4 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/20">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center text-orange-600 dark:text-orange-400 mb-2">
            <MapPin className="w-4 h-4 mr-2" />
            <h4 className="font-semibold">Location Recommendation</h4>
          </div>
          <p className="text-sm text-orange-700 dark:text-orange-300 mb-3">
            {locationRecommendation.reason}
          </p>
          {locationRecommendation.recommendedLocation && (
            <div className="text-sm text-orange-600 dark:text-orange-400">
              <p className="font-medium">
                Suggested: {locationRecommendation.recommendedLocation.name}
              </p>
              <p className="text-xs">
                {locationRecommendation.recommendedLocation.courtsAvailable} courts • 
                {Math.ceil(event.signUps.length / locationRecommendation.recommendedLocation.perCourtCapacity)} courts needed
              </p>
            </div>
          )}
        </div>
        <Button
          size="sm"
          onClick={handleLocationChange}
          disabled={updateEventLocationMutation.isPending}
          className="bg-orange-600 hover:bg-orange-700 text-white"
        >
          {updateEventLocationMutation.isPending ? "Updating..." : "Switch Location"}
        </Button>
      </div>
    </Card>
  );
}
