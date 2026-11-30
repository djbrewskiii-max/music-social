import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { supabase } from './supabase';

/** 
 * Count one active day per signed-in, onboarded member, using UTC dates.
 * Called only from the authorized app shell. This is a beta retention signal,
 * not listening surveillance: no location, device ID, track data or content.
 * Network failures never interrupt sign-in, navigation or regular use.
 */
export function startBetaActivityTracking(): () => void {
  let stopped = false;
  let inFlight = false;
  const markActive = async () => {
    if (stopped || inFlight) return;
    inFlight = true;
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user || stopped) return;
      const activeDay = new Date().toISOString().slice(0, 10);
      const cacheKey = `ovrlee:beta-active:${user.id}:${activeDay}`;
      if (await AsyncStorage.getItem(cacheKey)) return;
      if (stopped) return;
      const { error } = await supabase.from('beta_active_days').insert({ user_id: user.id });
      // A second device may have already recorded this day. Unique constraint
      // rejects duplicates without providing access to any member's records.
      if (!error || error.code === '23505') {
        await AsyncStorage.setItem(cacheKey, '1');
      }
    } catch {
      // Telemetry is strictly non-critical. Retry at the next foreground.
    } finally {
      inFlight = false;
    }
  };

  void markActive();
  const subscription = AppState.addEventListener('change', state => {
    if (state === 'active') void markActive();
  });
  return () => {
    stopped = true;
    subscription.remove();
  };
}
