// Netlify scheduled function: calls the housekeeping endpoint every 5 minutes.
import type { Config } from '@netlify/functions';

export default async () => {
  const url = `${process.env.URL}/api/cron`;
  const res = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${process.env.CRON_SECRET}` } });
  console.log('cron', res.status, await res.text());
};

export const config: Config = { schedule: '*/5 * * * *' };
