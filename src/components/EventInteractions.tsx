import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Button } from './ui/Button';
import { ThumbsUp, ThumbsDown, UserCheck, Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface EventInteractionsProps {
  eventId: string;
}

export const EventInteractions: React.FC<EventInteractionsProps> = ({ eventId }) => {
  const { t } = useTranslation();
  const [participationStatus, setParticipationStatus] = useState<'attending' | 'interested' | null>(null);
  const [voteType, setVoteType] = useState<'like' | 'dislike' | null>(null);
  const [counts, setCounts] = useState({
    attending: 0,
    interested: 0,
    likes: 0,
    dislikes: 0
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchInteractions();
  }, [eventId]);

  const fetchInteractions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      // Fetch Counts
      const { count: attendingCount } = await supabase.from('event_participations').select('*', { count: 'exact', head: true }).eq('event_id', eventId).eq('status', 'attending');
      const { count: interestedCount } = await supabase.from('event_participations').select('*', { count: 'exact', head: true }).eq('event_id', eventId).eq('status', 'interested');
      const { count: likesCount } = await supabase.from('event_votes').select('*', { count: 'exact', head: true }).eq('event_id', eventId).eq('vote_type', 'like');
      const { count: dislikesCount } = await supabase.from('event_votes').select('*', { count: 'exact', head: true }).eq('event_id', eventId).eq('vote_type', 'dislike');

      setCounts({
        attending: attendingCount || 0,
        interested: interestedCount || 0,
        likes: likesCount || 0,
        dislikes: dislikesCount || 0
      });

      if (user) {
        // Fetch User Status
        const { data: participation } = await supabase.from('event_participations').select('status').eq('event_id', eventId).eq('user_id', user.id).single();
        if (participation) setParticipationStatus(participation.status);

        const { data: vote } = await supabase.from('event_votes').select('vote_type').eq('event_id', eventId).eq('user_id', user.id).single();
        if (vote) setVoteType(vote.vote_type);
      }
    } catch (error) {
      console.error('Error fetching interactions:', error);
    }
  };

  const handleParticipation = async (status: 'attending' | 'interested') => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Please login to interact.');
        return;
      }

      if (participationStatus === status) {
        // Remove
        await supabase.from('event_participations').delete().eq('event_id', eventId).eq('user_id', user.id);
        setParticipationStatus(null);
      } else {
        // Upsert
        await supabase.from('event_participations').upsert({
          event_id: eventId,
          user_id: user.id,
          status: status
        });
        setParticipationStatus(status);
      }
      fetchInteractions(); // Refresh counts
    } catch (error) {
      console.error('Error updating participation:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (type: 'like' | 'dislike') => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        alert('Please login to vote.');
        return;
      }

      if (voteType === type) {
        // Remove
        await supabase.from('event_votes').delete().eq('event_id', eventId).eq('user_id', user.id);
        setVoteType(null);
      } else {
        // Upsert
        await supabase.from('event_votes').upsert({
          event_id: eventId,
          user_id: user.id,
          vote_type: type
        });
        setVoteType(type);
      }
      fetchInteractions(); // Refresh counts
    } catch (error) {
      console.error('Error updating vote:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 py-4 border-t border-b border-gray-100 my-6">
      <div className="flex flex-wrap gap-4">
        {/* Participation Buttons */}
        <Button 
          variant={participationStatus === 'attending' ? 'primary' : 'outline'}
          onClick={() => handleParticipation('attending')}
          disabled={loading}
          className="flex items-center"
        >
          <UserCheck className="h-4 w-4 mr-2" />
          Attending ({counts.attending})
        </Button>
        
        <Button 
          variant={participationStatus === 'interested' ? 'primary' : 'outline'}
          onClick={() => handleParticipation('interested')}
          disabled={loading}
          className="flex items-center"
        >
          <Star className="h-4 w-4 mr-2" />
          Interested ({counts.interested})
        </Button>
      </div>

      <div className="flex gap-4">
        {/* Vote Buttons */}
        <button 
          onClick={() => handleVote('like')}
          className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium transition-colors ${
            voteType === 'like' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
          disabled={loading}
        >
          <ThumbsUp className={`h-4 w-4 ${voteType === 'like' ? 'fill-current' : ''}`} />
          <span>{counts.likes}</span>
        </button>

        <button 
          onClick={() => handleVote('dislike')}
          className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium transition-colors ${
            voteType === 'dislike' ? 'bg-red-100 text-red-700' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
          disabled={loading}
        >
          <ThumbsDown className={`h-4 w-4 ${voteType === 'dislike' ? 'fill-current' : ''}`} />
          <span>{counts.dislikes}</span>
        </button>
      </div>
    </div>
  );
};
