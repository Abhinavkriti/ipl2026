import { createClient } from '@supabase/supabase-js';

// Vercel handles passing these secure variables
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

export default async function handler(req, res) {
  // In a production environment, you would fetch real API data here:
  // const response = await fetch('https://api.cricapi.com/v1/...');
  // const data = await response.json();
  
  // Example hardcoded logic to update a match winner
  const matchId = 'M1'; 
  const winningTeam = 'CSK'; 

  const { data, error } = await supabase
    .from('matches')
    .update({ actual_winner: winningTeam })
    .eq('id', matchId)
    .is('actual_winner', null); 

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  return res.status(200).json({ message: "Match checked and updated if necessary." });
}