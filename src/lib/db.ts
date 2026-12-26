// src/lib/db.ts

import { supabase } from './supabaseClient';
import { TypingSessionReport } from '@/types';

export const saveSessionToDatabase = async (
  report: TypingSessionReport,
  userId?: string
) => {
  console.log('--- [SUPABASE DEBUG START] ---');
  console.log('1. Supabase URL configured:', !!process.env.NEXT_PUBLIC_SUPABASE_URL);
  console.log('2. Supabase Anon Key configured:', !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  console.log('3. Session Report Data:', report);

  try {
    const { data, error: sessionError } = await supabase
      .from('typing_sessions')
      .insert([
        {
          id: report.sessionId,
          user_id: userId || null,
          mode: report.mode,
          category: report.targetCategory || 'syntax',
          wpm: report.wpm,
          raw_wpm: report.rawWpm,
          accuracy: report.accuracy,
          total_time_seconds: report.totalTimeSeconds,
        },
      ])
      .select();

    if (sessionError) {
      console.error('❌ [SUPABASE ERROR] Insert failed:', sessionError.message, sessionError.details, sessionError.hint);
      console.log('--- [SUPABASE DEBUG END] ---');
      return false;
    }

    console.log('✅ [SUPABASE SUCCESS] Row inserted successfully:', data);

    if (report.weakKeyTriples && report.weakKeyTriples.length > 0) {
      const weakKeysPayload = report.weakKeyTriples.map((metric) => ({
        session_id: report.sessionId,
        user_id: userId || null,
        sequence: metric.sequence,
        avg_latency: metric.avgLatency,
        error_rate: metric.errorRate,
      }));

      const { error: weakKeysError } = await supabase
        .from('user_weak_keys')
        .insert(weakKeysPayload);

      if (weakKeysError) {
        console.error('❌ [SUPABASE ERROR] Weak keys insert failed:', weakKeysError.message);
      }
    }

    console.log('--- [SUPABASE DEBUG END] ---');
    return true;
  } catch (err) {
    console.error('❌ [SUPABASE UNEXPECTED ERROR]:', err);
    console.log('--- [SUPABASE DEBUG END] ---');
    return false;
  }
};