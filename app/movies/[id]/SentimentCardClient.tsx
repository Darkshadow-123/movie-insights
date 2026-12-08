"use client";

import { useEffect, useState } from 'react';
import { SentimentCard } from '@/app/components';
import { fetchSentimentAction } from '@/app/actions/sentimentAction';
import { SentimentData, FilteredComment } from '@/app/types';

interface SentimentCardClientProps {
  title: string;
  plot: string;
  rating: string;
  comments: FilteredComment[];
  initialSentiment?: SentimentData | null;
  initialIsFallback?: boolean;
  onLoaded?: (sentiment: SentimentData, isFallback: boolean) => void;
}

// Renders SentimentCard immediately with initialSentiment (if cached/computed on SSR)
// or sentiment=null (its built-in loading state), then fetches client-side if
// needed and updates state on the SAME mounted instance so CSS bar transitions work.
export function SentimentCardClient({
  title,
  plot,
  rating,
  comments,
  initialSentiment = null,
  initialIsFallback = false,
  onLoaded,
}: SentimentCardClientProps) {
  const [sentiment, setSentiment] = useState<SentimentData | null>(initialSentiment);
  const [isFallback, setIsFallback] = useState(initialIsFallback);

  useEffect(() => {
    if (initialSentiment) {
      setSentiment(initialSentiment);
      setIsFallback(initialIsFallback);
      return;
    }

    let cancelled = false;

    fetchSentimentAction(title, plot, rating, comments).then((result) => {
      if (cancelled) return;
      setSentiment(result.data);
      setIsFallback(result.isFallback);
      onLoaded?.(result.data, result.isFallback);
    });

    return () => {
      cancelled = true;
    };
  }, [title, plot, rating, comments, initialSentiment, initialIsFallback, onLoaded]);

  return <SentimentCard sentiment={sentiment} isFallback={isFallback} />;
}