import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { isMissingColumnError, OPTIONAL_SECTION_KEYS, parseJsonObject } from '../lib/content';

/**
 * Hook: useContent
 * Fetches the single site_content row from Supabase.
 * Falls back to null if Supabase is not configured.
 *
 * Returns: { content, loading, error, updateSection }
 *   content        — the full site_content row (or null)
 *   loading        — true while fetching
 *   error          — fetch error if any
 *   updateSection  — async (key, value) => saves one section to Supabase
 */
export function useContent() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const contentRef = useRef(null);
  const loadingRef = useRef(true);
  const missingColumnsRef = useRef(new Set());

  useEffect(() => {
    contentRef.current = content;
  }, [content]);

  useEffect(() => {
    if (!supabase) {
      loadingRef.current = false;
      setLoading(false);
      return;
    }

    let cancelled = false;
    supabase
      .from('site_content')
      .select('*')
      .eq('id', 1)
      .single()
      .then(({ data, error: fetchError }) => {
        if (cancelled) return;
        if (fetchError) {
          setError(fetchError);
        } else {
          contentRef.current = data;
          setContent(data);
        }
        loadingRef.current = false;
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const writeRow = useCallback(async (patch) => {
    const { data, error: updateError } = await supabase
      .from('site_content')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('id');

    if (updateError) return { data: null, error: updateError };
    // PostgREST answers 204 even when the filter matches nothing (RLS hid
    // the row, or it was never seeded). Treat that as a failed save.
    if (!data || data.length === 0) {
      return {
        data: null,
        error: { message: 'Save did not update a row. Sign in again from /admin and retry.' },
      };
    }
    return { data, error: null };
  }, []);

  /**
   * Park a section on seo._extra when its column is not on the table yet.
   * Other columns are left alone, so a missing ventures/open-source column
   * cannot fail an unrelated save.
   */
  const saveOverflow = useCallback(async (key, value, snapshot) => {
    const baseSeo = parseJsonObject(snapshot?.seo) || {};
    const seo = {
      ...baseSeo,
      _extra: { ...(baseSeo._extra || {}), [key]: value },
    };
    const next = { ...(snapshot || {}), seo, [key]: value };
    contentRef.current = next;
    setContent(next);

    const { error: updateError } = await writeRow({ seo });
    if (updateError) {
      contentRef.current = snapshot;
      setContent(snapshot);
      throw updateError;
    }
  }, [writeRow]);

  /**
   * updateSection — writes a single top-level key in site_content.
   * Optimistically updates local state, and rolls that back if the write fails.
   *
   * @param {string} key   — e.g. 'hero', 'about', 'experience'
   * @param {any}    value — the new value for that key
   */
  const updateSection = useCallback(async (key, value) => {
    if (!supabase) return;
    if (loadingRef.current) {
      throw new Error('Saved content is still loading. Try again in a moment.');
    }
    if (!contentRef.current) {
      throw new Error('No saved content is loaded, so this edit was not written.');
    }

    if (missingColumnsRef.current.has(key)) {
      await saveOverflow(key, value, contentRef.current);
      return;
    }

    const snapshot = contentRef.current;
    const next = { ...snapshot, [key]: value };
    contentRef.current = next;
    setContent(next);

    const { error: updateError } = await writeRow({ [key]: value });

    if (updateError && isMissingColumnError(updateError) && OPTIONAL_SECTION_KEYS.includes(key)) {
      missingColumnsRef.current.add(key);
      contentRef.current = snapshot;
      setContent(snapshot);
      await saveOverflow(key, value, snapshot);
      return;
    }

    if (updateError) {
      contentRef.current = snapshot;
      setContent(snapshot);
      const wrapped = new Error(updateError.message || `Could not save ${key}.`);
      wrapped.cause = updateError;
      throw wrapped;
    }
  }, [saveOverflow, writeRow]);

  return { content, loading, error, updateSection };
}
