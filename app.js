// Initialize Supabase
const supabaseUrl = 'https://cqrbrbrthnyqwnwefvjx.supabase.co'; // <-- CHANGE THIS
const supabaseKey = 'sb_publishable_Ay0W8KQndrvc2BzyjQVy_A_OnCiLybI'; // <-- CHANGE THIS
const supabase = supabase.createClient(supabaseUrl, supabaseKey);

const matchSelect = document.getElementById('matchSelect');
const teamSelect = document.getElementById('teamSelect');
const formStatus = document.getElementById('formStatus');

// 1. Fetch available matches for the dropdown
async function loadMatches() {
  const { data: matches, error } = await supabase
    .from('matches')
    .select('*')
    .order('match_start_time', { ascending: true });

  if (error) {
    console.error("Error fetching matches:", error);
    matchSelect.innerHTML = '<option disabled selected>Error loading matches</option>';
    return;
  }

  matchSelect.innerHTML = '<option value="" disabled selected>Select Match</option>';

  // Only show matches that start more than 30 minutes from now
  const availableMatches = matches.filter(m => {
      const matchTime = new Date(m.match_start_time).getTime();
      const now = new Date().getTime();
      return (matchTime - now) > (30 * 60 * 1000); 
  });

  if (availableMatches.length === 0) {
      matchSelect.innerHTML = '<option disabled selected>No active matches right now</option>';
      return;
  }

  availableMatches.forEach(m => {
    let option = document.createElement('option');
    option.value = m.id;
    option.dataset.teamA = m.team_a;
    option.dataset.teamB = m.team_b;
    const dateStr = new Date(m.match_start_time).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    option.textContent = `${m.team_a} vs ${m.team_b} (${dateStr})`;
    matchSelect.appendChild(option);
  });
}

// 2. Update the "Winner" dropdown based on the selected match
matchSelect.addEventListener('change', (e) => {
  const selectedOption = e.target.options[e.target.selectedIndex];
  teamSelect.innerHTML = '<option value="" disabled selected>Select Winner</option>';
  
  const teams = [selectedOption.dataset.teamA, selectedOption.dataset.teamB];
  teams.forEach(team => {
    let opt = document.createElement('option');
    opt.value = team;
    opt.textContent = team;
    teamSelect.appendChild(opt);
  });
});

// 3. Handle Form Submission
document.getElementById('predictionForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  formStatus.style.color = "var(--accent)";
  formStatus.textContent = "Submitting your prediction...";

  const name = document.getElementById('userName').value;
  const email = document.getElementById('userEmail').value;
  const location = document.getElementById('userLocation').value;
  const matchId = matchSelect.value;
  const predictedWinner = teamSelect.value;

  // Step A: Upsert User (Create if they don't exist)
  let { data: user, error: userFetchError } = await supabase.from('users').select('id').eq('email', email).single();
  
  if (!user) {
    const { data: newUser, error: createError } = await supabase.from('users').insert([{ name, email, location }]).select().single();
    if (createError) {
        formStatus.style.color = "var(--red)";
        return formStatus.textContent = "Error creating user profile.";
    }
    user = newUser;
  }

  // Step B: Submit Prediction
  const { error: predError } = await supabase.from('predictions').insert([{
    user_id: user.id,
    match_id: matchId,
    predicted_winner: predictedWinner
  }]);

  if (predError) {
    formStatus.style.color = "var(--red)";
    if (predError.code === '23505') {
        formStatus.textContent = "You have already made a prediction for this specific match!";
    } else if (predError.message.includes('Predictions are closed')) {
        formStatus.textContent = "Too late! Predictions close exactly 30 minutes before the match starts.";
    } else {
        formStatus.textContent = "An error occurred. Please try again.";
        console.error(predError);
    }
  } else {
    formStatus.style.color = "var(--green)";
    formStatus.textContent = "🎉 Prediction saved successfully!";
    document.getElementById('predictionForm').reset();
    teamSelect.innerHTML = '<option value="" disabled selected>Select Winner</option>';
  }
});

// Start the app
loadMatches();