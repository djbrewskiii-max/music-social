import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from './supabase';
import { defaultLayout, normalizeLayout, type WorldLayout } from './world-layout';

type Snapshot = { id: string; layout: WorldLayout; error: string | null };

export function useWorldLayout(id: string | null | undefined) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  useFocusEffect(useCallback(() => {
    if (!id) return;
    let active = true;
    void (async () => {
      try {
        const { data, error } = await supabase.from('profiles').select('world_module_order, world_hidden_modules').eq('user_id', id).maybeSingle();
        if (error || !data) throw new Error(error?.message || 'Profile not found');
        if (active) setSnapshot({ id, layout: normalizeLayout(data.world_module_order, data.world_hidden_modules), error: null });
      } catch {
        if (active) setSnapshot({ id, layout: defaultLayout(), error: 'World customization is not available yet.' });
      }
    })();
    return () => { active = false; };
  }, [id]));
  const current = snapshot?.id === id ? snapshot : null;
  const save = async (draft: WorldLayout) => {
    if (!id) throw new Error('Sign in to save your World.');
    const {data: {user}, error: authError} = await supabase.auth.getUser();
    if (authError || !user || user.id !== id) throw new Error('You can only edit your own World.');
    const layout = normalizeLayout(draft.order, draft.hidden);
    const {data, error} = await supabase.from('profiles')
      .update({world_module_order: layout.order, world_hidden_modules: layout.hidden})
      .eq('user_id', id).select('world_module_order, world_hidden_modules').single();
    if (error || !data) throw new Error('Your World could not be saved. Please try again.');
    setSnapshot({id, layout: normalizeLayout(data.world_module_order, data.world_hidden_modules), error: null});
  };
  return {layout: current?.layout ?? defaultLayout(), ready: !!current && !current.error, error: current?.error ?? null, save};
}
