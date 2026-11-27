import LibraryClient from './LibraryClient';
import { getContext } from '@/lib/data';

export const metadata = { title: 'Library | MarketMindAI' };

export default async function LibraryPage() {
  const { supabase } = await getContext();
  const [posts, campaigns] = await Promise.all([
    supabase.from('posts').select('*').order('created_at', { ascending: false }),
    supabase.from('campaigns').select('id,name').order('created_at', { ascending: false }),
  ]);

  return (
    <>
      <div className="head">
        <div>
          <h1>Post library</h1>
          <p className="lede">Every saved post, AI-written or typed by hand. Edit text in place; changes save when you click away.</p>
        </div>
      </div>
      <LibraryClient posts={posts.data || []} campaigns={campaigns.data || []} />
    </>
  );
}
