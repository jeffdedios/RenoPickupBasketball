import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Trash2, Send, MessageCircle } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import type { ChatMessageWithUser } from "@shared/schema";

interface EventChatProps {
  eventId: number;
  currentUserId: string;
}

export function EventChat({ eventId, currentUserId }: EventChatProps) {
  const [message, setMessage] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  // First, check if there are any messages to determine initial expanded state
  const { data: initialMessages = [] } = useQuery<ChatMessageWithUser[]>({
    queryKey: ['/api/events', eventId, 'chat', 'initial'],
    enabled: !isExpanded, // Only check when not expanded
    refetchInterval: false,
    staleTime: 0,
  });

  const { data: messages = [], isLoading } = useQuery<ChatMessageWithUser[]>({
    queryKey: ['/api/events', eventId, 'chat'],
    enabled: isExpanded,
    refetchInterval: 5000, // Poll for new messages every 5 seconds
  });

  // Auto-expand if there are messages and not already expanded
  useEffect(() => {
    if (initialMessages.length > 0 && !isExpanded) {
      setIsExpanded(true);
    }
  }, [initialMessages.length, isExpanded]);

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      return apiRequest('POST', '/api/events/' + eventId + '/chat', { message: messageText });
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ['/api/events', eventId, 'chat'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events', eventId, 'chat', 'initial'] });
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: number) => {
      return apiRequest('DELETE', '/api/events/' + eventId + '/chat/' + messageId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events', eventId, 'chat'] });
      queryClient.invalidateQueries({ queryKey: ['/api/events', eventId, 'chat', 'initial'] });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (message.trim()) {
      sendMessageMutation.mutate(message.trim());
    }
  };

  const handleDeleteMessage = (messageId: number) => {
    deleteMessageMutation.mutate(messageId);
  };

  // Use the appropriate message list based on expanded state
  const displayMessages = isExpanded ? messages : initialMessages;

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollElement = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight;
      }
    }
  }, [displayMessages]);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  if (!isExpanded) {
    return (
      <Card className="w-full">
        <CardHeader className="pb-3">
          <Button 
            variant="outline" 
            onClick={() => setIsExpanded(true)}
            className="w-full justify-start"
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Chat with other players
            {initialMessages.length > 0 && (
              <span className="ml-auto text-xs bg-primary text-primary-foreground rounded-full px-2 py-1">
                {initialMessages.length}
              </span>
            )}
          </Button>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            <MessageCircle className="w-5 h-5 mr-2" />
            Event Chat
          </CardTitle>
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => setIsExpanded(false)}
          >
            ✕
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <ScrollArea ref={scrollAreaRef} className="h-64 w-full rounded border">
          <div className="p-4 space-y-3">
            {isLoading ? (
              <div className="text-center text-muted-foreground py-8">
                Loading messages...
              </div>
            ) : displayMessages.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                No messages yet. Start the conversation!
              </div>
            ) : (
              displayMessages.map((msg: ChatMessageWithUser) => (
                <div key={msg.id} className="flex gap-3">
                  <Avatar className="w-8 h-8">
                    <AvatarImage src={msg.user.profileImageUrl || undefined} />
                    <AvatarFallback className="text-xs">
                      {getInitials(msg.user.firstName, msg.user.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium text-sm">
                        {msg.user.firstName} {msg.user.lastName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {msg.createdAt ? formatDistanceToNow(new Date(msg.createdAt), { addSuffix: true }) : ''}
                      </span>
                      {msg.userId === currentUserId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-auto p-1 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDeleteMessage(msg.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      )}
                    </div>
                    <p className="text-sm text-foreground break-words">
                      {msg.message}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
        
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message..."
            className="flex-1"
            disabled={sendMessageMutation.isPending}
          />
          <Button 
            type="submit" 
            disabled={!message.trim() || sendMessageMutation.isPending}
            className="shrink-0"
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}