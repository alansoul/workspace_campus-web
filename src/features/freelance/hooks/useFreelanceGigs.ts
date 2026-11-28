'use client';

import { useState, useEffect, useCallback } from 'react';
import { axiosInstance } from '@/lib/api';
import { CampusGig } from '../types/freelance.types';

export function useFreelanceGigs() {
  const [gigs, setGigs] = useState<CampusGig[]>([]);
  const [isLoadingGigs, setIsLoadingGigs] = useState(true);
  const [gigsError, setGigsError] = useState<string | null>(null);

  const refreshGigs = useCallback(async () => {
    try {
      const res = await axiosInstance.get<CampusGig[]>('/freelance/gigs');
      setGigs(Array.isArray(res.data) ? res.data : []);
      setGigsError(null);
    } catch {
      setGigsError('Live campus gig board unavailable right now.');
    } finally {
      setIsLoadingGigs(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await axiosInstance.get<CampusGig[]>('/freelance/gigs');
        if (!active) return;
        setGigs(Array.isArray(res.data) ? res.data : []);
        setGigsError(null);
      } catch {
        if (!active) return;
        setGigsError('Live campus gig board unavailable right now.');
      } finally {
        if (active) setIsLoadingGigs(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const createGig = useCallback(
    async (input: {
      title: string;
      description: string;
      budget: number;
      category: string;
    }) => {
      const res = await axiosInstance.post<CampusGig>('/freelance/gigs', {
        title: input.title.trim(),
        description: input.description.trim(),
        budget: Math.max(50, Math.round(input.budget)),
        category: input.category,
      });
      if (res.data) {
        setGigs((prev) => [res.data, ...prev]);
      }
      return res.data;
    },
    [],
  );

  return {
    gigs,
    isLoadingGigs,
    gigsError,
    refreshGigs,
    createGig,
  };
}
