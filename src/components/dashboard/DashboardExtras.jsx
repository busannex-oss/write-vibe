import React from 'react';
import { Sparkles, TrendingUp, MessageSquare, KeyRound } from 'lucide-react';
import PageSection from '@/components/operations/PageSection';
import PEABriefingPanel from '@/components/dashboard/PEABriefingPanel';
import PEATimeline from '@/components/dashboard/PEATimeline';
import SalesWidget from '@/components/dashboard/SalesWidget';
import TrialConversionFunnel from '@/components/dashboard/TrialConversionFunnel';
import ActivityFeed from '@/components/dashboard/ActivityFeed';
import MessageInboxWidget from '@/components/dashboard/MessageInboxWidget';
import SocialKeysSection from '@/components/dashboard/SocialKeysSection';
import { isFounder } from '@/lib/founder';

// Everything that isn't day-to-day book work stays one click away.
export default function DashboardExtras({ user }) {
  return (
    <div className="space-y-3">
      {isFounder(user) && (
        <PageSection icon={Sparkles} title="Alexandar Sterling's briefing" description="Priorities, decisions and agent timeline">
          <PEABriefingPanel user={user} />
          <PEATimeline user={user} />
        </PageSection>
      )}
      {user?.role === 'admin' && (
        <PageSection icon={TrendingUp} title="Sales & growth" description="Revenue and trial conversion">
          <SalesWidget />
          <TrialConversionFunnel />
        </PageSection>
      )}
      <PageSection icon={MessageSquare} title="Messages & activity" description="Inbox and recent team changes">
        <MessageInboxWidget user={user} />
        <ActivityFeed />
      </PageSection>
      <PageSection icon={KeyRound} title="Social accounts" description="Connection keys for posting">
        <SocialKeysSection user={user} />
      </PageSection>
    </div>
  );
}