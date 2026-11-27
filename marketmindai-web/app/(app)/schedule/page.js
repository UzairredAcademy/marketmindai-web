import ScheduleClient from './ScheduleClient';
import { getContext } from '@/lib/data';

export const metadata = { title: 'Schedule | MarketMindAI' };

export default async function SchedulePage() {
  const { supabase } = await getContext();
  const { data: posts } = await supabase
    .from('posts')
    .select('id,platform,text,status,scheduled_at')
    .order('created_at', { ascending: false });

  return (
    <>
      <div className="head">
        <div>
          <h1>Schedule</h1>
          <p className="lede">Pick a saved draft, choose a date and time, and see your posting plan on the calendar.</p>
        </div>
      </div>
      <ScheduleClient posts={posts || []} />
    </>
  );
}
