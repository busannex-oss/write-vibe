import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { createPageUrl } from "@/utils";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import OnboardingPrompt from "@/components/dashboard/OnboardingPrompt";
import DashboardStats from "@/components/dashboard/DashboardStats";
import BookShelf from "@/components/dashboard/BookShelf";
import TasksWidget from "@/components/dashboard/TasksWidget";
import WritingProgressWidget from "@/components/dashboard/WritingProgressWidget";
import DashboardExtras from "@/components/dashboard/DashboardExtras";
import ReaderFeedback from "@/components/dashboard/feedback/ReaderFeedback";

export default function Dashboard() {
  const { data: books = [], isLoading } = useQuery({
    queryKey: ['books'],
    queryFn: () => base44.entities.Book.list('-created_date', 10),
    staleTime: 30000
  });

  const { data: user } = useQuery({
    queryKey: ['user'],
    queryFn: () => base44.auth.me(),
    staleTime: 60000
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-white lg:text-4xl">
            Welcome back{user?.full_name ? `, ${user.full_name.split(' ')[0]}` : ''}
          </h1>
          <p className="mt-1 text-sm text-white/50">Your books and what needs doing next.</p>
        </div>
        <Button asChild className="bg-amber-500 text-slate-950 hover:bg-amber-400">
          <Link to={createPageUrl("CreateBook")}><Plus className="mr-2 h-4 w-4" />New Book</Link>
        </Button>
      </header>

      <OnboardingPrompt user={user} />
      <DashboardStats />

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <BookShelf books={books} isLoading={isLoading} />
          <ReaderFeedback />
        </div>
        <div className="space-y-6">
          <TasksWidget user={user} />
          {/* Waits for books so today's word baseline isn't recorded as zero */}
          {!isLoading && <WritingProgressWidget books={books} />}
        </div>
      </div>

      <DashboardExtras user={user} />
    </div>
  );
}