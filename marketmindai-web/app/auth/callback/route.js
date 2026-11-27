import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Supabase sends people here after they click the link in a confirmation or password reset email.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  if (code) {
    const supabase = createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return NextResponse.redirect(`${origin}/login`);
  }
  return NextResponse.redirect(`${origin}/dashboard`);
}
